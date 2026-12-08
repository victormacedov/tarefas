import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from '../app.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

app.use(express.static(publicDir, { index: 'index.html', extensions: ['html'] }));

// Fallback para a página única (sem interferir nas rotas /api).
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/') || !req.accepts('html')) {
    return next();
  }
  res.sendFile(path.join(publicDir, 'index.html'));
});

const port = Number(process.env.PORT) || 3000;
const storage = process.env.MONGODB_URI ? 'MongoDB' : 'arquivo local (desenvolvimento)';

app.listen(port, () => {
  console.log(`Tarefas em http://localhost:${port} — armazenamento: ${storage}`);
});
