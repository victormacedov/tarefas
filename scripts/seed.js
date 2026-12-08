import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStore } from '../server/db.js';
import { parseTask } from '../server/validation.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const username = (process.argv[2] || process.env.SEED_USERNAME || '').toLowerCase();

if (!username) {
  console.error('Uso: npm run seed -- <usuario>');
  process.exit(1);
}

if (!process.env.MONGODB_URI) {
  console.error('Defina MONGODB_URI no .env.local para migrar as tarefas para o Atlas.');
  process.exit(1);
}

const store = getStore();
if (!store.isMongo) {
  console.error('O armazenamento configurado não é o MongoDB Atlas.');
  process.exit(1);
}

const user = await store.findUserByUsername(username);
if (!user) {
  console.error(`Usuário "${username}" não encontrado. Crie a conta no app primeiro.`);
  process.exit(1);
}

const file = path.join(root, 'tarefas-backup.json');
const items = JSON.parse(await readFile(file, 'utf8'));
if (!Array.isArray(items) || !items.length) {
  console.error('tarefas-backup.json está vazio ou em formato inválido.');
  process.exit(1);
}

const tasks = items.map((item) => {
  const task = parseTask(item);
  return { ...task, id: task.id || randomUUID() };
});

const result = await store.bulkUpsert(String(user._id), tasks);
console.log(`${result.imported} tarefa(s) migrada(s) para @${user.username}.`);
process.exit(0);
