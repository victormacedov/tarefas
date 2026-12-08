import { randomUUID } from 'node:crypto';
import express from 'express';
import cookieParser from 'cookie-parser';
import { getStore, toPublicUser } from './server/db.js';
import {
  clearSessionCookie,
  hashPassword,
  sessionFromRequest,
  setSessionCookie,
  verifyPassword,
} from './server/auth.js';
import {
  LIMITS,
  ValidationError,
  normalizeUsername,
  parseTask,
  validateName,
  validatePassword,
  validateUsername,
} from './server/validation.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const jsonParser = express.json({ limit: '1mb' });

// A Vercel pode entregar o corpo já interpretado. Nesse caso, apenas
// normalizamos; caso contrário, deixamos o express.json() fazer o trabalho.
app.use((req, res, next) => {
  if (req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) {
      try {
        req.body = JSON.parse(req.body.toString('utf8'));
      } catch {
        req.body = {};
      }
    } else if (typeof req.body === 'string') {
      try {
        req.body = JSON.parse(req.body);
      } catch {
        req.body = {};
      }
    }
    return next();
  }
  jsonParser(req, res, next);
});

app.use(cookieParser());

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// Proteção simples contra CSRF: requisições de escrita com Origin precisam
// vir da mesma origem.
app.use((req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next();

  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const expected = `${String(proto).split(',')[0]}://${String(host).split(',')[0]}`;

  if (origin !== expected) {
    return res.status(403).json({ error: 'Origem não permitida.' });
  }
  next();
});

const buckets = new Map();

function hitLimit(key, max, windowMs) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= max;
}

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.reset < now) buckets.delete(key);
  }
}, 60_000);
cleanup.unref?.();

const wrap = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function requireAuth(req, res, next) {
  const session = sessionFromRequest(req);
  if (!session) return res.status(401).json({ error: 'Não autenticado.' });
  req.userId = session.uid;
  next();
}

function maxUsers() {
  return Number(process.env.MAX_USERS) || 50;
}

function signupAllowed() {
  return String(process.env.ALLOW_SIGNUP ?? 'true').toLowerCase() !== 'false';
}

app.get(
  '/api/health',
  wrap(async (req, res) => {
    let storage = 'memory';
    let store;
    try {
      store = getStore();
      storage = store.kind || 'memory';
    } catch {
      return res.status(503).json({ ok: false, storage: 'unconfigured' });
    }

    if (store.isMongo) {
      try {
        await store.countUsers();
      } catch {
        return res.status(503).json({ ok: false, storage, database: 'unreachable' });
      }
    }

    res.json({ ok: true, storage, database: 'ok', commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null });
  })
);

app.post(
  '/api/register',
  wrap(async (req, res) => {
    if (!signupAllowed()) {
      return res.status(403).json({ error: 'O cadastro está fechado no momento.' });
    }
    if (!hitLimit(`register:${req.ip}`, 5, 60 * 60 * 1000)) {
      return res.status(429).json({ error: 'Muitas tentativas. Tente novamente mais tarde.' });
    }

    const name = validateName(req.body?.name);
    const username = normalizeUsername(req.body?.username);
    const password = req.body?.password;

    if (!name) {
      return res.status(400).json({ error: 'Informe seu nome (até 80 caracteres).' });
    }
    if (!validateUsername(username)) {
      return res.status(400).json({
        error: 'O usuário deve ter de 3 a 32 caracteres, usando letras, números, ponto, hífen ou sublinhado.',
      });
    }
    if (!validatePassword(password)) {
      return res.status(400).json({
        error: 'A senha precisa ter pelo menos 8 caracteres.',
      });
    }

    const store = getStore();
    if ((await store.countUsers()) >= maxUsers()) {
      return res.status(403).json({ error: 'O limite de contas deste app foi atingido.' });
    }
    if (await store.findUserByUsername(username)) {
      return res.status(409).json({ error: 'Esse usuário já está em uso.' });
    }

    const passwordHash = await hashPassword(password);
    let user;
    try {
      user = await store.createUser({ name, username, passwordHash });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ error: 'Esse usuário já está em uso.' });
      }
      throw error;
    }

    setSessionCookie(res, String(user._id));
    res.status(201).json({ user: toPublicUser(user) });
  })
);

app.post(
  '/api/login',
  wrap(async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const password = req.body?.password;

    if (!hitLimit(`login:${req.ip}:${username}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    }
    if (!username || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Informe usuário e senha.' });
    }

    const user = await getStore().findUserByUsername(username);
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!valid) {
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' });
    }

    setSessionCookie(res, String(user._id));
    res.json({ user: toPublicUser(user) });
  })
);

app.post('/api/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get(
  '/api/session',
  wrap(async (req, res) => {
    const session = sessionFromRequest(req);
    if (!session) return res.json({ authenticated: false });

    const user = await getStore().findUserById(session.uid);
    if (!user) {
      clearSessionCookie(res);
      return res.json({ authenticated: false });
    }
    res.json({ authenticated: true, user: toPublicUser(user) });
  })
);

app.put(
  '/api/profile',
  requireAuth,
  wrap(async (req, res) => {
    const patch = {};

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'name')) {
      const name = validateName(req.body.name);
      if (!name) return res.status(400).json({ error: 'Nome inválido.' });
      patch.name = name;
    }

    if (!Object.keys(patch).length) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar.' });
    }

    const user = await getStore().updateUser(req.userId, patch);
    if (!user) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Conta não encontrada.' });
    }
    res.json({ user: toPublicUser(user) });
  })
);

app.post(
  '/api/password/reset',
  wrap(async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    const current = req.body?.current;
    const next = req.body?.next;

    if (!hitLimit(`reset:${req.ip}:${username}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    }
    if (!username || typeof current !== 'string' || !current) {
      return res.status(400).json({ error: 'Informe usuário e senha atual.' });
    }
    if (!validatePassword(next)) {
      return res.status(400).json({ error: 'A nova senha precisa ter pelo menos 8 caracteres.' });
    }

    const store = getStore();
    const user = await store.findUserByUsername(username);
    const valid = user ? await verifyPassword(current, user.passwordHash) : false;
    if (!valid) {
      return res.status(401).json({ error: 'Usuário ou senha atual inválidos.' });
    }

    await store.updateUser(String(user._id), { passwordHash: await hashPassword(next) });
    res.json({ ok: true });
  })
);

app.get(
  '/api/tasks',
  requireAuth,
  wrap(async (req, res) => {
    res.json({ tasks: await getStore().listTasks(req.userId) });
  })
);

app.post(
  '/api/tasks',
  requireAuth,
  wrap(async (req, res) => {
    const store = getStore();
    if ((await store.countTasks(req.userId)) >= LIMITS.tasks) {
      return res.status(403).json({
        error: `Você atingiu o limite de ${LIMITS.tasks} tarefas.`,
      });
    }

    const task = parseTask(req.body);
    const id = task.id || randomUUID();
    try {
      const created = await store.createTask(req.userId, { ...task, id });
      res.status(201).json({ task: created });
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ error: 'Essa tarefa já existe.' });
      }
      throw error;
    }
  })
);

app.put(
  '/api/tasks/:id',
  requireAuth,
  wrap(async (req, res) => {
    const patch = parseTask(req.body, { partial: true });
    const updated = await getStore().updateTask(req.userId, req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Tarefa não encontrada.' });
    res.json({ task: updated });
  })
);

app.delete(
  '/api/tasks/:id',
  requireAuth,
  wrap(async (req, res) => {
    const removed = await getStore().deleteTask(req.userId, req.params.id);
    if (!removed) return res.status(404).json({ error: 'Tarefa não encontrada.' });
    res.json({ ok: true });
  })
);

app.post(
  '/api/tasks/import',
  requireAuth,
  wrap(async (req, res) => {
    const items = req.body?.tasks;
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ error: 'Nenhuma tarefa para importar.' });
    }
    if (items.length > 1000) {
      return res.status(400).json({ error: 'Importe no máximo 1.000 tarefas por vez.' });
    }

    const store = getStore();
    if ((await store.countTasks(req.userId)) >= LIMITS.tasks) {
      return res.status(403).json({ error: 'Limite de tarefas atingido.' });
    }

    const tasks = items.map((item) => {
      const task = parseTask(item);
      return { ...task, id: task.id || randomUUID() };
    });

    const result = await store.bulkUpsert(req.userId, tasks);
    res.json(result);
  })
);

app.get('/', (req, res) => {
  res.redirect(302, '/index.html');
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ValidationError) {
    return res.status(400).json({ error: error.message });
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido.' });
  }
  console.error('[api]', error);
  res.status(500).json({ error: 'Erro interno. Tente novamente.' });
});

export default app;
