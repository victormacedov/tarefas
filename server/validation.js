const MAX_TASKS = Number(process.env.MAX_TASKS_PER_USER) || 1000;

export const LIMITS = {
  name: 80,
  username: 32,
  passwordMin: 8,
  passwordMax: 72,
  title: 160,
  notes: 5000,
  tasks: MAX_TASKS,
};

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}

export function normalizeUsername(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function validateUsername(username) {
  return /^[a-z0-9._-]{3,32}$/.test(username);
}

export function validateName(value) {
  const name = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 1 || name.length > LIMITS.name) return null;
  return name;
}

export function validatePassword(value) {
  if (typeof value !== 'string') return false;
  if (value.length < LIMITS.passwordMin) return false;
  return Buffer.byteLength(value, 'utf8') <= LIMITS.passwordMax;
}

function validDate(value) {
  if (value === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function validTime(value) {
  return value === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

/**
 * Valida e normaliza uma tarefa. Com `partial`, valida apenas os campos
 * presentes (usado no PUT).
 */
export function parseTask(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Dados da tarefa inválidos.');
  }

  const out = {};
  const has = (key) => Object.prototype.hasOwnProperty.call(input, key);

  if (!partial || has('title')) {
    const title = String(input.title ?? '').trim();
    if (!title) throw new ValidationError('Informe o título da tarefa.');
    if (title.length > LIMITS.title) {
      throw new ValidationError(`O título pode ter no máximo ${LIMITS.title} caracteres.`);
    }
    out.title = title;
  }

  if (!partial || has('date')) {
    const date = String(input.date ?? '').trim();
    if (!validDate(date)) throw new ValidationError('Data inválida.');
    out.date = date;
  }

  if (!partial || has('time')) {
    const time = String(input.time ?? '').trim();
    if (!validTime(time)) throw new ValidationError('Horário inválido.');
    out.time = time;
  }

  if (!partial || has('notes')) {
    const notes = String(input.notes ?? '');
    if (notes.length > LIMITS.notes) {
      throw new ValidationError(`As anotações podem ter no máximo ${LIMITS.notes} caracteres.`);
    }
    out.notes = notes;
  }

  if (has('done')) {
    if (typeof input.done !== 'boolean') {
      throw new ValidationError('Situação da tarefa inválida.');
    }
    out.done = input.done;
  } else if (!partial) {
    out.done = false;
  }

  if (has('createdAt')) {
    const createdAt = Number(input.createdAt);
    if (!Number.isFinite(createdAt) || createdAt <= 0) {
      throw new ValidationError('Data de criação inválida.');
    }
    out.createdAt = Math.floor(createdAt);
  } else if (!partial) {
    out.createdAt = Date.now();
  }

  if (has('id') && input.id !== undefined && input.id !== null && input.id !== '') {
    if (!validId(input.id)) throw new ValidationError('Identificador inválido.');
    out.id = input.id;
  }

  if (partial && Object.keys(out).length === 0) {
    throw new ValidationError('Nenhum campo para atualizar.');
  }

  return out;
}
