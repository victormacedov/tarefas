# Tarefas

**Organize seu dia, uma tarefa por vez.**

Um aplicativo de lista de tarefas simples e agradável, todo em português. Cada pessoa tem sua própria conta e lista, com prazos, anotações, filtros, clima e tema claro/escuro.

<p align="center">
  <a href="https://tarefas-seven-tau.vercel.app/">
    <img src="https://img.shields.io/badge/Abrir%20o%20app-online-2ea44f?style=for-the-badge&logo=vercel&logoColor=white" alt="Abrir o app">
  </a>
</p>

<p align="center">
  <img src="docs/screenshots/app-light.jpeg" alt="Tela principal do Tarefas no tema claro, com tarefas agrupadas por dia" width="760">
</p>

## Sobre o projeto

O Tarefas foi feito para ser direto ao ponto: abrir, anotar o que precisa ser feito e seguir o dia. Sem menus escondidos nem configurações complicadas.

As tarefas são organizadas automaticamente por dia — atrasadas, hoje, amanhã e próximas datas — e o app ainda mostra uma saudação personalizada, relógio ao vivo, clima da sua região e o progresso do dia.

## Funcionalidades

- ✅ **Conclua tarefas** com um clique e acompanhe o progresso do dia
- 📅 **Organize por data e horário**, com destaque para o que está atrasado
- 📝 **Anote detalhes** em cada tarefa, com salvamento automático
- 🔎 **Filtre** entre todas, de hoje, próximas e concluídas
- 🌙 **Escolha o tema** claro ou escuro
- ☁️ **Veja o clima** da sua localização ou de uma cidade escolhida por você
- 📱 **Use no celular** ou no computador, com layout adaptado para os dois
- 💾 **Exporte e importe** sua lista em JSON quando quiser

## Capturas de tela

| Tema escuro | Mobile | Entrada |
|:---:|:---:|:---:|
| <img src="docs/screenshots/app-dark.jpeg" alt="Tela principal no tema escuro" width="360"> | <img src="docs/screenshots/mobile.jpeg" alt="Layout mobile com a lista de tarefas" width="180"> | <img src="docs/screenshots/login.jpeg" alt="Tela de entrada com abas Entrar e Criar conta" width="300"> |

## Como usar

1. Acesse o [app publicado](https://tarefas-seven-tau.vercel.app/).
2. Crie sua conta com nome, usuário e senha.
3. Adicione uma tarefa com título, data e horário.
4. Marque o que já fez e acompanhe o restante do dia.

## Rodando localmente

Se quiser rodar o projeto na sua máquina:

```bash
npm install
npm run dev
```

Depois abra <http://localhost:3000>. É necessário ter o Node.js 20 ou superior.

## Tecnologias

Interface em HTML, CSS e JavaScript puro; servidor em Node.js com Express; dados no MongoDB; hospedagem na Vercel. A previsão do tempo usa Open-Meteo e BigDataCloud.

---

Feito por [Victor Macêdo](https://github.com/victormacedov).
