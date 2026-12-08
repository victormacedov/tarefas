import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient, ObjectId } from 'mongodb';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEV_STORE_FILE = path.join(ROOT, '.data', 'dev-store.json');

function toPublicTask(doc) {
  return {
    id: doc.id,
    title: doc.title,
    date: doc.date,
    time: doc.time,
    notes: doc.notes,
    done: Boolean(doc.done),
    createdAt: Number(doc.createdAt) || 0,
  };
}

export function toPublicUser(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    username: doc.username,
  };
}

class MemoryStore {
  constructor() {
    this.isMongo = false;
    this.kind = 'memory';
    this.users = [];
    this.tasks = [];
  }

  async countUsers() {
    return this.users.length;
  }

  async findUserByUsername(username) {
    return this.users.find((user) => user.username === username) || null;
  }

  async findUserById(id) {
    return this.users.find((user) => user._id === String(id)) || null;
  }

  async createUser({ name, username, passwordHash }) {
    if (this.users.some((user) => user.username === username)) {
      const error = new Error('Usuário já existe.');
      error.code = 11000;
      throw error;
    }
    const user = {
      _id: randomUUID(),
      name,
      username,
      passwordHash,
      createdAt: Date.now(),
    };
    this.users.push(user);
    this.touch();
    return user;
  }

  async updateUser(id, fields) {
    const user = await this.findUserById(id);
    if (!user) return null;
    Object.assign(user, fields);
    this.touch();
    return user;
  }

  async listTasks(userId) {
    return this.tasks
      .filter((task) => task.userId === userId)
      .sort((a, b) => {
        if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        if (a.time !== b.time) return a.time < b.time ? -1 : 1;
        return a.createdAt - b.createdAt;
      })
      .map(toPublicTask);
  }

  async countTasks(userId) {
    return this.tasks.filter((task) => task.userId === userId).length;
  }

  async createTask(userId, task) {
    if (this.tasks.some((item) => item.userId === userId && item.id === task.id)) {
      const error = new Error('Tarefa já existe.');
      error.code = 11000;
      throw error;
    }
    const doc = { ...task, userId, updatedAt: Date.now() };
    this.tasks.push(doc);
    this.touch();
    return toPublicTask(doc);
  }

  async updateTask(userId, id, patch) {
    const task = this.tasks.find((item) => item.userId === userId && item.id === id);
    if (!task) return null;
    Object.assign(task, patch, { updatedAt: Date.now() });
    this.touch();
    return toPublicTask(task);
  }

  async deleteTask(userId, id) {
    const index = this.tasks.findIndex((item) => item.userId === userId && item.id === id);
    if (index === -1) return false;
    this.tasks.splice(index, 1);
    this.touch();
    return true;
  }

  async bulkUpsert(userId, tasks) {
    for (const task of tasks) {
      const index = this.tasks.findIndex(
        (item) => item.userId === userId && item.id === task.id
      );
      if (index === -1) {
        this.tasks.push({ ...task, userId, updatedAt: Date.now() });
      } else {
        Object.assign(this.tasks[index], task, { updatedAt: Date.now() });
      }
    }
    this.touch();
    return { imported: tasks.length };
  }

  touch() {}
}

class FileStore extends MemoryStore {
  constructor(file) {
    super();
    this.kind = 'file';
    this.file = file;
    this.load();
  }

  load() {
    try {
      const raw = readFileSync(this.file, 'utf8');
      const data = JSON.parse(raw);
      if (Array.isArray(data.users)) this.users = data.users;
      if (Array.isArray(data.tasks)) this.tasks = data.tasks;
    } catch {
      /* o arquivo ainda não existe */
    }
  }

  touch() {
    try {
      mkdirSync(path.dirname(this.file), { recursive: true });
      writeFileSync(this.file, JSON.stringify({ users: this.users, tasks: this.tasks }));
    } catch (error) {
      console.warn('[tarefas] não foi possível gravar o armazenamento local:', error.message);
    }
  }
}

class MongoStore {
  constructor(uri, dbName) {
    this.isMongo = true;
    this.kind = 'mongodb';
    this.uri = uri;
    this.dbName = dbName;
    this.dbPromise = null;
  }

  async db() {
    if (!this.dbPromise) {
      this.dbPromise = (async () => {
        const client = new MongoClient(this.uri, {
          maxPoolSize: 5,
          serverSelectionTimeoutMS: 8000,
        });
        await client.connect();
        const db = client.db(this.dbName);
        await Promise.all([
          db.collection('users').createIndex({ username: 1 }, { unique: true }),
          db.collection('tasks').createIndex({ userId: 1, date: 1, time: 1 }),
          db.collection('tasks').createIndex({ userId: 1, id: 1 }, { unique: true }),
        ]);
        return db;
      })().catch((error) => {
        this.dbPromise = null;
        throw error;
      });
    }
    return this.dbPromise;
  }

  async users() {
    return (await this.db()).collection('users');
  }

  async tasksCollection() {
    return (await this.db()).collection('tasks');
  }

  async countUsers() {
    return (await this.users()).countDocuments({});
  }

  async findUserByUsername(username) {
    return (await this.users()).findOne({ username });
  }

  async findUserById(id) {
    if (!ObjectId.isValid(id)) return null;
    return (await this.users()).findOne({ _id: new ObjectId(id) });
  }

  async createUser({ name, username, passwordHash }) {
    const doc = {
      name,
      username,
      passwordHash,
      createdAt: Date.now(),
    };
    const result = await (await this.users()).insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updateUser(id, fields) {
    if (!ObjectId.isValid(id)) return null;
    return (await this.users()).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: fields },
      { returnDocument: 'after' }
    );
  }

  async listTasks(userId) {
    const docs = await (await this.tasksCollection())
      .find({ userId })
      .sort({ done: 1, date: 1, time: 1, createdAt: 1 })
      .toArray();
    return docs.map(toPublicTask);
  }

  async countTasks(userId) {
    return (await this.tasksCollection()).countDocuments({ userId });
  }

  async createTask(userId, task) {
    const doc = { ...task, userId, updatedAt: Date.now() };
    await (await this.tasksCollection()).insertOne(doc);
    return toPublicTask(doc);
  }

  async updateTask(userId, id, patch) {
    const doc = await (await this.tasksCollection()).findOneAndUpdate(
      { userId, id },
      { $set: { ...patch, updatedAt: Date.now() } },
      { returnDocument: 'after' }
    );
    return doc ? toPublicTask(doc) : null;
  }

  async deleteTask(userId, id) {
    const result = await (await this.tasksCollection()).deleteOne({ userId, id });
    return result.deletedCount > 0;
  }

  async bulkUpsert(userId, tasks) {
    if (!tasks.length) return { imported: 0 };
    const now = Date.now();
    const operations = tasks.map((task) => ({
      updateOne: {
        filter: { userId, id: task.id },
        update: { $set: { ...task, userId, updatedAt: now } },
        upsert: true,
      },
    }));
    await (await this.tasksCollection()).bulkWrite(operations, { ordered: false });
    return { imported: tasks.length };
  }
}

let store = null;

export function getStore() {
  if (store) return store;

  const uri = process.env.MONGODB_URI;
  if (uri) {
    store = new MongoStore(uri, process.env.MONGODB_DB || 'tarefas');
    return store;
  }

  if (isProductionRuntime()) {
    throw new Error('MONGODB_URI não configurado.');
  }

  const file = process.env.DEV_STORE_FILE || DEV_STORE_FILE;
  console.warn(
    `[tarefas] MONGODB_URI ausente: usando armazenamento local em ${file} (apenas desenvolvimento).`
  );
  store = new FileStore(file);
  return store;
}

function isProductionRuntime() {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}
