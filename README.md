# Tarefas

Aplicativo de tarefas de página única, em português: título, data, horário, anotações, filtros, conclusão, exclusão com desfazer e backup em JSON. Cada pessoa tem sua própria conta e lista, com saudação personalizada, relógio ao vivo, clima local e cores que indicam o estado das tarefas.

## Stack

- **Frontend:** HTML, CSS e JavaScript puro em `public/`
- **API:** Express em `app.js` (entry na raiz) usando os módulos de `server/`, publicado como uma única função serverless na Vercel
- **Banco:** MongoDB Atlas (plano gratuito M0)
- **Hospedagem:** Vercel (plano Hobby)

## Rodando localmente

Requisitos: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Abra <http://localhost:3000>.

Sem `MONGODB_URI`, o app usa um armazenamento local em `.data/dev-store.json`, que persiste entre reinícios. Esse modo é apenas para desenvolvimento: em produção o servidor se recusa a iniciar sem MongoDB.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e ajuste:

| Variável | Obrigatória em produção | Descrição |
| --- | --- | --- |
| `MONGODB_URI` | sim | String de conexão do MongoDB Atlas |
| `MONGODB_DB` | não | Nome do banco (padrão `tarefas`) |
| `AUTH_SECRET` | sim | Segredo que assina o cookie de sessão (mínimo 16 caracteres) |
| `ALLOW_SIGNUP` | não | `false` fecha o cadastro (padrão `true`) |
| `MAX_USERS` | não | Limite de contas (padrão `50`) |
| `MAX_TASKS_PER_USER` | não | Limite de tarefas por conta (padrão `1000`) |
| `PORT` | não | Porta do servidor local (padrão `3000`) |

Para gerar um segredo forte:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

> O `AUTH_SECRET` precisa ser o mesmo entre implantações. Se você trocá-lo, todas as sessões serão encerradas.

## MongoDB Atlas (gratuito)

> Esta configuração é feita **uma única vez por você, dono do app**. Quem cria conta no site não vê nada disso: basta informar nome, usuário e senha. O Atlas é o banco único do servidor, e cada conta fica isolada automaticamente.

1. Crie uma conta em <https://www.mongodb.com/cloud/atlas> e um cluster **M0** (free).
2. Em **Database Access**, crie um usuário com senha.
3. Em **Network Access**, libere o acesso. Para a Vercel, use `0.0.0.0/0`, porque os IPs das funções serverless variam.
4. Em **Connect → Drivers**, copie a string `mongodb+srv://...` e troque a senha.
5. No `.env.local`:

```env
MONGODB_URI=mongodb+srv://usuario:senha@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=tarefas
```

As coleções e índices são criados automaticamente no primeiro acesso.

## Migrar as tarefas do backup

O arquivo `tarefas-backup.json` (não versionado) contém as tarefas recuperadas da versão anterior.

**Pela interface:** entre na conta e use **Importar** no rodapé.

**Pelo script:** crie a conta no app primeiro e depois rode:

```bash
npm run seed -- seuusuario
```

O script exige `MONGODB_URI` no `.env.local` e atribui as tarefas ao usuário informado, sem duplicar as que já existem.

## Deploy na Vercel

1. Envie o projeto para um repositório no GitHub.
2. Em <https://vercel.com/new>, importe o repositório.
3. Framework: **Other**. Não há build; o `vercel.json` já aponta `outputDirectory` para `public`.
4. Em **Environment Variables**, cadastre `MONGODB_URI`, `MONGODB_DB` e `AUTH_SECRET` (e, se quiser, `ALLOW_SIGNUP`, `MAX_USERS`, `MAX_TASKS_PER_USER`).
5. Faça o deploy e abra `/api/health`: deve responder `{"ok":true,"storage":"mongodb","database":"ok"}`.

O cookie de sessão usa `Secure` automaticamente na Vercel. O acesso é feito por HTTPS.

## Segurança e limites

- Senhas com bcrypt; nunca são devolvidas pela API.
- A senha pode ser recriada na tela de entrada, confirmando o usuário e a senha atual.
- Sessão em cookie `HttpOnly`, `SameSite=Lax`, validade de 30 dias.
- Cadastro aberto pode ser fechado com `ALLOW_SIGNUP=false`.
- Limite de contas e de tarefas por conta configurável.
- Tentativas de login e cadastro têm limite por IP (em memória, por instância).
- Requisições de escrita com `Origin` precisam vir da mesma origem.
- Tarefas de uma conta nunca aparecem para outra: todas as consultas filtram pelo dono.

## Clima e privacidade

O navegador pede a localização apenas quando você ativa o clima (ou quando a permissão já foi concedida). As coordenadas vão direto do navegador para a Open-Meteo; não passam pela nossa API. O nome da cidade vem da BigDataCloud. O resultado fica em cache local por 15 minutos. Também é possível informar uma cidade manualmente nos ajustes.

## Estrutura

```
app.js                aplicação Express (rotas da API)
public/               frontend (index.html, styles.css, app.js)
public/server.js       entrypoint que a Vercel detecta (reexporta app.js)server/auth.js        sessão e senhas
server/db.js          MongoDB e armazenamento local de desenvolvimento
server/validation.js  validação e limites
server/dev.js         servidor local
scripts/seed.js       migração do backup
```

## Scripts

| Comando | Função |
| --- | --- |
| `npm run dev` | Servidor local com recarga automática |
| `npm start` | Servidor local sem recarga |
| `npm run seed -- usuario` | Migra `tarefas-backup.json` para o Atlas |
