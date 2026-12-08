import { createHmac, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';

export const SESSION_COOKIE = 'tarefas_session';
const SESSION_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const DEV_SECRET = 'dev-secret-tarefas-nao-use-em-producao';

export function isProduction() {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}

function getSecret() {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return value;
  if (isProduction()) {
    throw new Error('AUTH_SECRET não configurado (mínimo de 16 caracteres).');
  }
  return DEV_SECRET;
}

export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function sign(value) {
  return createHmac('sha256', getSecret()).update(value).digest();
}

export function createSessionToken(userId) {
  const payload = Buffer.from(
    JSON.stringify({ uid: String(userId), exp: Date.now() + SESSION_MAX_AGE }),
    'utf8'
  ).toString('base64url');
  const signature = sign(payload).toString('base64url');
  return `${payload}.${signature}`;
}

export function readSessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  let given;
  try {
    given = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }

  const expected = sign(payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || typeof data.uid !== 'string' || !data.uid) return null;
    if (!Number.isFinite(data.exp) || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function setSessionCookie(res, userId) {
  res.cookie(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    maxAge: SESSION_MAX_AGE,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
  });
}

export function sessionFromRequest(req) {
  return readSessionToken(req.cookies?.[SESSION_COOKIE]);
}
