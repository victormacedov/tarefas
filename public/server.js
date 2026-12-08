// Entrypoint do Express para a Vercel.
// Com o preset "Express", a Vercel procura o entrypoint dentro do diretório de
// saída público. Este arquivo apenas reexporta o app real que está na raiz.
export { default } from '../app.js';
