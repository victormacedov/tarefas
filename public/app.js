(() => {
  'use strict';

  // A Vercel entrega a página em /index.html quando a raiz não é resolvida
  // automaticamente; normalizamos a barra de endereços de volta para "/".
  if (location.pathname === '/index.html') {
    history.replaceState(null, '', '/' + location.search + location.hash);
  }

  /* ---------------------------------------------------------
     Constantes e utilitários
  --------------------------------------------------------- */
  const THEME_KEY = 'tarefas.theme';
  const CACHE_PREFIX = 'tarefas.cache.';
  const WEATHER_KEY = 'tarefas.weather';
  const WEATHER_TTL = 15 * 60 * 1000;

  const pad = (n) => String(n).padStart(2, '0');

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 12 3 3 0 0 0 7 18Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };

  const WEATHER_ICONS = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    partly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 2v2M2 8h2M3.8 3.8l1.4 1.4M12.2 3.8l-1.4 1.4M3.8 12.2l1.4-1.4"/><path d="M8 18h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.5A2.8 2.8 0 0 0 8 18Z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 12 3 3 0 0 0 7 18Z"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11h10M5 15h14M7 19h10"/></svg>',
    drizzle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8 3 3 0 0 0 7 14Z"/><path d="M9 18v1M13 18v1M17 18v1"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8 3 3 0 0 0 7 14Z"/><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8 3 3 0 0 0 7 14Z"/><path d="M8 19h.01M12 21h.01M16 19h.01"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 8 3 3 0 0 0 7 14Z"/><path d="m13 16-2 4h3l-2 3"/></svg>',
  };

  const EMPTY_STATES = {
    all: ['Nenhuma tarefa ainda.', 'Adicione a primeira acima para começar.'],
    today: ['Nada para hoje.', 'Você não tem tarefas agendadas para hoje.'],
    upcoming: ['Nada à frente.', 'Você não tem tarefas futuras.'],
    done: ['Nada concluído ainda.', 'As tarefas concluídas aparecem aqui.'],
  };

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  const keyOf = (date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  const todayKey = () => keyOf(new Date());

  const addDaysKey = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return keyOf(date);
  };

  const parseKey = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const headerFormat = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const groupFormat = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const timeFormat = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  /* ---------------------------------------------------------
     Elementos e estado
  --------------------------------------------------------- */
  const els = {
    authView: document.getElementById('auth-view'),
    appView: document.getElementById('app-view'),
    authTabs: [...document.querySelectorAll('[data-auth-tab]')],
    loginForm: document.getElementById('login-form'),
    loginUsername: document.getElementById('login-username'),
    loginPassword: document.getElementById('login-password'),
    loginError: document.getElementById('login-error'),
    loginSubmit: document.getElementById('login-submit'),
    registerForm: document.getElementById('register-form'),
    registerName: document.getElementById('register-name'),
    registerUsername: document.getElementById('register-username'),
    registerPassword: document.getElementById('register-password'),
    registerConfirm: document.getElementById('register-confirm'),
    registerError: document.getElementById('register-error'),
    registerSubmit: document.getElementById('register-submit'),
    greeting: document.getElementById('greeting'),
    todayLabel: document.getElementById('today-label'),
    todayTime: document.getElementById('today-time'),
    timeSep: document.getElementById('time-sep'),
    todaySep: document.getElementById('today-sep'),
    weather: document.getElementById('weather'),
    weatherCity: document.getElementById('weather-city'),
    weatherTemp: document.getElementById('weather-temp'),
    weatherIcon: document.getElementById('weather-icon'),
    weatherActivate: document.getElementById('weather-activate'),
    themeBtn: document.getElementById('theme-toggle'),
    settingsBtn: document.getElementById('settings-btn'),
    form: document.getElementById('task-form'),
    title: document.getElementById('task-title'),
    date: document.getElementById('task-date'),
    time: document.getElementById('task-time'),
    addBtn: document.querySelector('.btn-add'),
    filters: document.getElementById('filters'),
    list: document.getElementById('task-list'),
    footer: document.getElementById('app-footer'),
    count: document.getElementById('footer-count'),
    progress: document.getElementById('progress-bar'),
    clearDone: document.getElementById('clear-done'),
    exportBtn: document.getElementById('export-btn'),
    importBtn: document.getElementById('import-btn'),
    importFile: document.getElementById('import-file'),
    toast: document.getElementById('toast'),
    settingsDialog: document.getElementById('settings-dialog'),
    settingsClose: document.getElementById('settings-close'),
    profileForm: document.getElementById('profile-form'),
    profileName: document.getElementById('profile-name'),
    profileUsername: document.getElementById('profile-username'),
    weatherStatus: document.getElementById('weather-status'),
    weatherRetry: document.getElementById('weather-retry'),
    cityForm: document.getElementById('city-form'),
    cityInput: document.getElementById('city-input'),
    resetOpen: document.getElementById('reset-open'),
    resetDialog: document.getElementById('reset-dialog'),
    resetClose: document.getElementById('reset-close'),
    resetForm: document.getElementById('reset-form'),
    resetUsername: document.getElementById('reset-username'),
    resetCurrent: document.getElementById('reset-current'),
    resetNext: document.getElementById('reset-next'),
    resetConfirm: document.getElementById('reset-confirm'),
    resetError: document.getElementById('reset-error'),
    logoutBtn: document.getElementById('logout-btn'),
  };

  const state = {
    user: null,
    tasks: [],
    filter: 'all',
    editingId: null,
    openNotes: new Set(),
    authTab: 'login',
    weather: null,
    weatherDenied: false,
  };

  let toastTimer = null;
  let weatherTimer = null;
  let unauthorizedShown = false;
  const noteTimers = new Map();

  /* ---------------------------------------------------------
     API
  --------------------------------------------------------- */
  class ApiError extends Error {
    constructor(message, status) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
    }
  }

  async function api(path, { method = 'GET', body, silent401 = false } = {}) {
    let response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        credentials: 'same-origin',
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError('Sem conexão com o servidor.', 0);
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (response.status === 401 && !silent401) {
      handleUnauthorized();
      throw new ApiError(data?.error || 'Sessão expirada.', 401);
    }

    if (!response.ok) {
      throw new ApiError(data?.error || 'Não foi possível concluir a ação.', response.status);
    }

    return data;
  }

  function normalizeTask(task) {
    return {
      id: typeof task.id === 'string' && task.id ? task.id : uid(),
      title: typeof task.title === 'string' ? task.title : '',
      date: typeof task.date === 'string' ? task.date : '',
      time: typeof task.time === 'string' ? task.time : '',
      notes: typeof task.notes === 'string' ? task.notes : '',
      done: Boolean(task.done),
      createdAt: Number(task.createdAt) || Date.now(),
    };
  }

  /* ---------------------------------------------------------
     Cache local
  --------------------------------------------------------- */
  function cacheKey() {
    return state.user ? `${CACHE_PREFIX}${state.user.id}` : null;
  }

  function readCache() {
    const key = cacheKey();
    if (!key) return [];
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((task) => task && typeof task.title === 'string')
        .map(normalizeTask);
    } catch {
      return [];
    }
  }

  function writeCache() {
    const key = cacheKey();
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(state.tasks));
    } catch {
      /* armazenamento indisponível */
    }
  }

  /* ---------------------------------------------------------
     Rótulos de data
  --------------------------------------------------------- */
  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function groupLabel(key) {
    if (!key) return 'Sem data';
    if (key === todayKey()) return 'Hoje';
    if (key === addDaysKey(1)) return 'Amanhã';
    if (key === addDaysKey(-1)) return 'Ontem';

    const date = parseKey(key);
    let label = groupFormat.format(date).replace(/\./g, '').replace(/\s+/g, ' ');
    if (date.getFullYear() !== new Date().getFullYear()) {
      label += ` ${date.getFullYear()}`;
    }
    return capitalize(label);
  }

  function chipDate(key) {
    const date = parseKey(key);
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}${sameYear ? '' : `/${date.getFullYear()}`}`;
  }

  function isOverdue(task) {
    if (!task.date) return false;
    const today = todayKey();
    if (task.date < today) return true;
    if (task.date > today) return false;
    if (!task.time) return false;

    const now = new Date();
    return task.time < `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  /* ---------------------------------------------------------
     Filtros e ordenação
  --------------------------------------------------------- */
  function matchesFilter(task) {
    const today = todayKey();
    switch (state.filter) {
      case 'today':
        return task.date === today;
      case 'upcoming':
        return !task.done && Boolean(task.date) && task.date > today;
      case 'done':
        return task.done;
      default:
        return true;
    }
  }

  function sortTasks(a, b) {
    if (a.done !== b.done) return a.done ? 1 : -1;

    const dateA = a.date || '9999-12-31';
    const dateB = b.date || '9999-12-31';
    if (dateA !== dateB) return dateA < dateB ? -1 : 1;

    const timeA = a.time || '99:99';
    const timeB = b.time || '99:99';
    if (timeA !== timeB) return timeA < timeB ? -1 : 1;

    return a.createdAt - b.createdAt;
  }

  function sortDone(a, b) {
    const dateA = a.date || '';
    const dateB = b.date || '';
    if (dateA !== dateB) return dateA < dateB ? 1 : -1;

    const timeA = a.time || '';
    const timeB = b.time || '';
    if (timeA !== timeB) return timeA < timeB ? 1 : -1;

    return b.createdAt - a.createdAt;
  }

  /* ---------------------------------------------------------
     Markup
  --------------------------------------------------------- */
  function cardHTML(task) {
    if (state.editingId === task.id) return editCardHTML(task);

    const overdue = !task.done && isOverdue(task);
    const hasNotes = task.notes.trim().length > 0;
    const notesOpen = state.openNotes.has(task.id);
    const timeText = task.time || (overdue ? 'Atrasada' : '');
    const dateChip = state.filter === 'done' && task.date
      ? `<span class="task-date">${chipDate(task.date)}</span>`
      : '';

    const preview = hasNotes && !notesOpen
      ? `<p class="notes-preview" title="Ver anotações">${escapeHtml(task.notes.trim().split(/\r?\n/)[0])}</p>`
      : '';

    const notes = notesOpen
      ? `<div class="task-notes">
           <textarea data-notes placeholder="Escreva suas anotações..." aria-label="Anotações da tarefa" maxlength="5000">${escapeHtml(task.notes)}</textarea>
         </div>`
      : '';

    return `
      <article class="task${task.done ? ' is-done' : ''}${overdue ? ' is-overdue' : ''}" data-id="${task.id}">
        <button
          class="check"
          type="button"
          role="checkbox"
          aria-checked="${task.done}"
          aria-label="${task.done ? 'Marcar como pendente' : 'Concluir tarefa'}"
          title="${task.done ? 'Reabrir tarefa' : 'Concluir tarefa'}"
        >${ICONS.check}</button>

        <div class="task-main">
          <div class="task-top">
            <span class="task-title" title="Clique para editar">${escapeHtml(task.title)}</span>

            <div class="task-meta">
              ${dateChip}
              ${timeText ? `<span class="task-time${overdue ? ' is-overdue' : ''}">${escapeHtml(timeText)}</span>` : ''}
              <button class="icon-btn edit-btn" type="button" title="Editar tarefa" aria-label="Editar tarefa">${ICONS.pencil}</button>
              <button
                class="icon-btn note-btn${hasNotes ? ' has-notes' : ''}"
                type="button"
                title="${notesOpen ? 'Fechar anotações' : 'Anotações'}"
                aria-label="${notesOpen ? 'Fechar anotações' : 'Abrir anotações'}"
                aria-expanded="${notesOpen}"
              >${ICONS.note}</button>
              <button class="icon-btn delete-btn" type="button" title="Excluir tarefa" aria-label="Excluir tarefa">${ICONS.trash}</button>
            </div>
          </div>

          ${preview}
          ${notes}
        </div>
      </article>
    `;
  }

  function editCardHTML(task) {
    return `
      <article class="task is-editing" data-id="${task.id}">
        <form class="task-edit" data-edit-form novalidate>
          <input
            class="edit-title"
            data-edit-title
            type="text"
            value="${escapeHtml(task.title)}"
            placeholder="Título da tarefa"
            aria-label="Título da tarefa"
            maxlength="160"
          >

          <div class="edit-row">
            <label class="field" title="Data">
              ${ICONS.calendar}
              <span class="sr-only">Data</span>
              <input type="date" data-edit-date value="${escapeHtml(task.date)}" aria-label="Data">
            </label>

            <label class="field" title="Horário">
              ${ICONS.clock}
              <span class="sr-only">Horário</span>
              <input type="time" data-edit-time value="${escapeHtml(task.time)}" aria-label="Horário">
            </label>

            <div class="edit-actions">
              <button class="btn-ghost" type="button" data-edit-cancel>Cancelar</button>
              <button class="btn-save" type="submit">Salvar</button>
            </div>
          </div>
        </form>
      </article>
    `;
  }

  function groupClass(key) {
    if (key === 'done') return 'is-done-group';
    if (!key) return 'is-undated';
    const today = todayKey();
    if (key === today) return 'is-today';
    if (key > today) return 'is-upcoming';
    return 'is-past';
  }

  function groupHTML(title, items, key) {
    return `
      <section class="group">
        <h2 class="group-title ${groupClass(key)}">
          <span class="group-dot" aria-hidden="true"></span>
          ${escapeHtml(title)} <span class="count">${items.length}</span>
        </h2>
        <div class="task-list">${items.map(cardHTML).join('')}</div>
      </section>
    `;
  }

  function emptyHTML() {
    const [title, hint] = EMPTY_STATES[state.filter] || EMPTY_STATES.all;
    const importAction = state.tasks.length === 0
      ? '<button type="button" class="link-btn empty-import" data-import>Importar backup</button>'
      : '';
    return `
      <div class="empty">
        ${ICONS.empty}
        <p>${escapeHtml(title)}</p>
        <small>${escapeHtml(hint)}</small>
        ${importAction}
      </div>
    `;
  }

  /* ---------------------------------------------------------
     Renderização
  --------------------------------------------------------- */
  function render() {
    if (!state.user) return;

    const visible = state.tasks.filter(matchesFilter);

    if (!visible.length) {
      els.list.innerHTML = emptyHTML();
      updateFooter();
      return;
    }

    if (state.filter === 'done') {
      visible.sort(sortDone);
      els.list.innerHTML = `<div class="task-list">${visible.map(cardHTML).join('')}</div>`;
      updateFooter();
      return;
    }

    visible.sort(sortTasks);

    const active = visible.filter((task) => !task.done);
    const done = visible.filter((task) => task.done);

    let html = '';
    if (active.length) {
      const groups = new Map();
      for (const task of active) {
        const key = task.date || '';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(task);
      }
      html += [...groups.entries()]
        .map(([key, items]) => groupHTML(groupLabel(key), items, key))
        .join('');
    }

    if (done.length) {
      html += groupHTML('Concluídas', done, 'done');
    }

    els.list.innerHTML = html;
    updateFooter();
  }

  function updateFooter() {
    const total = state.tasks.length;
    const done = state.tasks.filter((task) => task.done).length;
    const pending = total - done;

    els.footer.hidden = total === 0;
    els.count.textContent = `${pending} pendente${pending === 1 ? '' : 's'} · ${done} concluída${done === 1 ? '' : 's'}`;
    els.progress.style.width = total ? `${(done / total) * 100}%` : '0%';
    els.clearDone.hidden = done === 0;
  }

  function greetingText(now = new Date()) {
    const hour = now.getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  function updateClock() {
    const now = new Date();
    const logged = Boolean(state.user);

    if (logged) {
      els.greeting.textContent = `${greetingText(now)}, ${state.user.name}`;
    }
    els.todayLabel.textContent = capitalize(headerFormat.format(now));

    els.timeSep.hidden = !logged;
    els.todayTime.hidden = !logged;
    if (logged) els.todayTime.textContent = timeFormat.format(now);
  }

  function setFilter(next) {
    state.filter = next;
    state.editingId = null;
    els.filters.querySelectorAll('.filter').forEach((button) => {
      const active = button.dataset.filter === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    render();
  }

  /* ---------------------------------------------------------
     Sessão
  --------------------------------------------------------- */
  function setAuthTab(tab) {
    state.authTab = tab;
    els.authTabs.forEach((button) => {
      const active = button.dataset.authTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    els.loginForm.hidden = tab !== 'login';
    els.registerForm.hidden = tab !== 'register';
    clearAuthError('login');
    clearAuthError('register');

    const target = tab === 'login' ? els.loginUsername : els.registerName;
    requestAnimationFrame(() => target?.focus());
  }

  function showAuthError(kind, message) {
    const element = kind === 'login' ? els.loginError : els.registerError;
    element.textContent = message;
    element.hidden = false;
  }

  function clearAuthError(kind) {
    const element = kind === 'login' ? els.loginError : els.registerError;
    element.textContent = '';
    element.hidden = true;
  }

  function setBusy(button, busy) {
    if (!button) return;
    button.disabled = busy;
  }

  function showAuth() {
    stopWeather();
    state.user = null;
    state.tasks = [];
    state.weather = null;
    state.weatherDenied = false;
    state.editingId = null;
    state.openNotes.clear();
    els.appView.hidden = true;
    els.authView.hidden = false;
    els.weather.hidden = true;
    els.todaySep.hidden = true;
    els.timeSep.hidden = true;
    els.todayTime.hidden = true;
    closeSettings();
    closeReset();
    setAuthTab('login');
  }

  function handleUnauthorized() {
    if (unauthorizedShown) return;
    unauthorizedShown = true;
    const wasLogged = Boolean(state.user);
    showAuth();
    if (wasLogged) showToast('Sua sessão expirou. Entre novamente.', 'OK', hideToast);
    setTimeout(() => {
      unauthorizedShown = false;
    }, 1500);
  }

  async function enterApp(user) {
    state.user = user;
    unauthorizedShown = false;

    els.authView.hidden = true;
    els.appView.hidden = false;
    updateClock();

    const cached = readCache();
    if (cached.length) {
      state.tasks = cached;
      render();
    }

    await loadTasks({ silent: true });
    initWeather();
  }

  async function loadTasks({ silent = false } = {}) {
    try {
      const data = await api('/tasks');
      state.tasks = (data.tasks || []).map(normalizeTask);
      writeCache();
      render();
    } catch (error) {
      if (error.status === 401) return;
      if (!silent) showToast(error.message, 'OK', hideToast);
      render();
    }
  }

  /* ---------------------------------------------------------
     Ações de tarefa
  --------------------------------------------------------- */
  async function addTask(title, date, time) {
    try {
      const data = await api('/tasks', {
        method: 'POST',
        body: { title, date, time, notes: '', done: false, createdAt: Date.now() },
      });
      state.tasks.push(normalizeTask(data.task));
      writeCache();
      render();
      return true;
    } catch (error) {
      if (error.status !== 401) showToast(error.message, 'OK', hideToast);
      return false;
    }
  }

  async function updateTask(id, patch) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;

    const previous = { ...task };
    Object.assign(task, patch);
    writeCache();
    render();

    try {
      const data = await api(`/tasks/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: patch,
      });
      Object.assign(task, normalizeTask(data.task));
      writeCache();
      render();
    } catch (error) {
      Object.assign(task, previous);
      writeCache();
      render();
      if (error.status !== 401) showToast(error.message, 'OK', hideToast);
    }
  }

  function toggleDone(id) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;
    updateTask(id, { done: !task.done });
  }

  function toggleNotes(id) {
    const willOpen = !state.openNotes.has(id);
    if (willOpen) {
      state.openNotes.add(id);
    } else {
      state.openNotes.delete(id);
    }
    render();

    if (willOpen) {
      requestAnimationFrame(() => {
        const textarea = els.list.querySelector(
          `.task[data-id="${id}"] textarea[data-notes]`
        );
        if (textarea) {
          textarea.focus();
          textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }
      });
    }
  }

  async function recreateTask(task) {
    try {
      return await api('/tasks', { method: 'POST', body: task });
    } catch (error) {
      if (error.status === 409) {
        const { id, ...rest } = task;
        return api('/tasks', { method: 'POST', body: rest });
      }
      throw error;
    }
  }

  async function deleteTask(id) {
    const index = state.tasks.findIndex((task) => task.id === id);
    if (index === -1) return;

    const removed = state.tasks[index];
    state.tasks.splice(index, 1);
    state.openNotes.delete(id);
    if (state.editingId === id) state.editingId = null;
    clearTimeout(noteTimers.get(id));
    noteTimers.delete(id);
    writeCache();
    render();

    try {
      await api(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch (error) {
      state.tasks.splice(Math.min(index, state.tasks.length), 0, removed);
      writeCache();
      render();
      if (error.status !== 401) showToast(error.message, 'OK', hideToast);
      return;
    }

    showToast('Tarefa excluída.', 'Desfazer', async () => {
      try {
        const data = await recreateTask(removed);
        state.tasks.push(normalizeTask(data.task));
        writeCache();
        render();
      } catch (error) {
        if (error.status !== 401) showToast('Não foi possível desfazer.', 'OK', hideToast);
      }
      hideToast();
    });
  }

  async function clearDone() {
    const removed = state.tasks.filter((task) => task.done);
    if (!removed.length) return;

    state.tasks = state.tasks.filter((task) => !task.done);
    removed.forEach((task) => {
      state.openNotes.delete(task.id);
      clearTimeout(noteTimers.get(task.id));
      noteTimers.delete(task.id);
    });
    if (state.editingId && removed.some((task) => task.id === state.editingId)) {
      state.editingId = null;
    }
    writeCache();
    render();

    try {
      await Promise.all(
        removed.map((task) =>
          api(`/tasks/${encodeURIComponent(task.id)}`, { method: 'DELETE' })
        )
      );
    } catch (error) {
      await loadTasks({ silent: true });
      if (error.status !== 401) showToast(error.message, 'OK', hideToast);
      return;
    }

    showToast(
      `${removed.length} tarefa${removed.length === 1 ? '' : 's'} removida${removed.length === 1 ? '' : 's'}.`,
      'Desfazer',
      async () => {
        for (const task of removed) {
          try {
            await recreateTask(task);
          } catch {
            /* segue com as demais */
          }
        }
        await loadTasks({ silent: true });
        hideToast();
      }
    );
  }

  function exportTasks() {
    if (!state.tasks.length) return;

    const blob = new Blob([JSON.stringify(state.tasks, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tarefas-${todayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast('Backup exportado.', 'OK', hideToast);
  }

  async function importTasksFromFile(file) {
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error('formato inválido');

      const tasks = parsed
        .filter((task) => task && typeof task.title === 'string' && task.title.trim())
        .map(normalizeTask);

      if (!tasks.length) throw new Error('sem tarefas');

      const result = await api('/tasks/import', { method: 'POST', body: { tasks } });
      await loadTasks({ silent: true });
      setFilter('all');
      showToast(
        `${result.imported} tarefa${result.imported === 1 ? '' : 's'} importada${result.imported === 1 ? '' : 's'}.`,
        'OK',
        hideToast
      );
    } catch (error) {
      if (error.status === 401) return;
      showToast(error.message || 'Não foi possível importar esse arquivo.', 'OK', hideToast);
    }
  }

  function startEditing(id) {
    state.editingId = id;
    state.openNotes.delete(id);
    render();

    requestAnimationFrame(() => {
      const input = els.list.querySelector(
        `.task[data-id="${id}"] [data-edit-title]`
      );
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  function cancelEditing() {
    state.editingId = null;
    render();
  }

  async function saveEditing(id, form) {
    const titleInput = form.querySelector('[data-edit-title]');
    const title = titleInput.value.trim();

    if (!title) {
      titleInput.focus();
      return;
    }

    const date = form.querySelector('[data-edit-date]').value;
    const time = form.querySelector('[data-edit-time]').value;

    state.editingId = null;
    await updateTask(id, { title, date, time });
  }

  /* ---------------------------------------------------------
     Anotações
  --------------------------------------------------------- */
  function queueNotesSave(id, value) {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;

    task.notes = value;
    writeCache();

    const card = els.list.querySelector(`.task[data-id="${id}"]`);
    const noteButton = card?.querySelector('.note-btn');
    if (noteButton) {
      noteButton.classList.toggle('has-notes', value.trim().length > 0);
    }

    clearTimeout(noteTimers.get(id));
    noteTimers.set(
      id,
      setTimeout(() => {
        flushNotes(id);
      }, 600)
    );
  }

  async function flushNotes(id) {
    clearTimeout(noteTimers.get(id));
    noteTimers.delete(id);

    const task = state.tasks.find((item) => item.id === id);
    if (!task) return;

    try {
      await api(`/tasks/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: { notes: task.notes },
      });
    } catch (error) {
      if (error.status !== 401) {
        showToast('Não foi possível salvar as anotações.', 'OK', hideToast);
      }
    }
  }

  /* ---------------------------------------------------------
     Toast
  --------------------------------------------------------- */
  function hideToast() {
    els.toast.classList.remove('is-visible');
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showToast(message, actionLabel, onAction) {
    hideToast();
    els.toast.textContent = '';

    const text = document.createElement('span');
    text.textContent = message;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = actionLabel;
    button.addEventListener('click', onAction);

    els.toast.append(text, button);
    els.toast.classList.add('is-visible');

    toastTimer = setTimeout(() => {
      hideToast();
    }, 6000);
  }

  /* ---------------------------------------------------------
     Tema e paleta
  --------------------------------------------------------- */
  function applyTheme(theme, persist) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === 'dark';
    els.themeBtn.innerHTML = dark ? ICONS.sun : ICONS.moon;
    els.themeBtn.setAttribute(
      'aria-label',
      dark ? 'Ativar tema claro' : 'Ativar tema escuro'
    );
    els.themeBtn.title = dark ? 'Tema claro' : 'Tema escuro';

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        /* armazenamento indisponível */
      }
    }
  }

  /* ---------------------------------------------------------
     Clima
  --------------------------------------------------------- */
  function weatherKind(code, isDay) {
    if (code === 0) return isDay ? 'sun' : 'moon';
    if (code === 1 || code === 2) return isDay ? 'partly' : 'moon';
    if (code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return isDay ? 'partly' : 'moon';
  }

  function readWeather() {
    try {
      const raw = localStorage.getItem(WEATHER_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;
      return data;
    } catch {
      return null;
    }
  }

  function writeWeather(data) {
    try {
      localStorage.setItem(WEATHER_KEY, JSON.stringify(data));
    } catch {
      /* armazenamento indisponível */
    }
  }

  function weatherFresh(data) {
    return Boolean(data && data.updatedAt && Date.now() - data.updatedAt < WEATHER_TTL);
  }

  function renderWeather(data) {
    if (!data || !Number.isFinite(Number(data.temp))) return;

    state.weather = data;
    state.weatherDenied = false;
    els.weather.hidden = false;
    els.todaySep.hidden = false;
    els.weatherCity.textContent = String(data.city || '').replace(
      /,\s*BR-([A-Za-z]{2})$/,
      ', $1'
    );
    els.weatherTemp.textContent = `${Math.round(Number(data.temp))} °C`;
    els.weatherIcon.innerHTML =
      WEATHER_ICONS[weatherKind(Number(data.code), Boolean(data.isDay))] || WEATHER_ICONS.cloud;
    els.weatherActivate.hidden = true;
    updateWeatherControls();
  }

  function updateWeatherControls() {
    if (state.weather) {
      els.weatherStatus.textContent = state.weather.city
        ? `Clima ativo em ${state.weather.city}.`
        : 'Clima ativo.';
      els.weatherRetry.textContent = 'Atualizar localização';
      els.weatherActivate.hidden = true;
      return;
    }

    if (state.weatherDenied) {
      els.weatherStatus.textContent =
        'Permissão de localização negada. Informe uma cidade abaixo.';
      els.weatherRetry.textContent = 'Tentar novamente';
    } else {
      els.weatherStatus.textContent = 'Ative o clima para ver a temperatura.';
      els.weatherRetry.textContent = 'Usar minha localização';
    }
    els.weatherActivate.hidden = false;
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
      url.searchParams.set('latitude', lat);
      url.searchParams.set('longitude', lon);
      url.searchParams.set('localityLanguage', 'pt');
      const response = await fetch(url);
      if (!response.ok) return '';
      const data = await response.json();
      const city = data.city || data.locality || '';
      const region = String(data.principalSubdivisionCode || data.principalSubdivision || '')
        .replace(/^BR-/, '');
      return city ? `${city}${region ? `, ${region}` : ''}` : '';
    } catch {
      return '';
    }
  }

  async function loadWeather(lat, lon, city) {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', lat);
    url.searchParams.set('longitude', lon);
    url.searchParams.set('current', 'temperature_2m,weather_code,is_day');
    url.searchParams.set('temperature_unit', 'celsius');
    url.searchParams.set('timezone', 'auto');

    const response = await fetch(url);
    if (!response.ok) throw new Error('Não foi possível obter o clima.');
    const data = await response.json();
    const current = data.current;
    if (!current) throw new Error('Clima indisponível.');

    const resolvedCity = city || (await reverseGeocode(lat, lon)) || readWeather()?.city || '';
    const weather = {
      lat,
      lon,
      city: resolvedCity,
      temp: current.temperature_2m,
      code: current.weather_code,
      isDay: Boolean(current.is_day),
      updatedAt: Date.now(),
    };

    writeWeather(weather);
    renderWeather(weather);
  }

  function activateWeather({ silent = false } = {}) {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        if (!silent) showToast('Seu navegador não oferece localização.', 'OK', hideToast);
        updateWeatherControls();
        resolve();
        return;
      }

      setBusy(els.weatherRetry, true);
      setBusy(els.weatherActivate, true);

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            await loadWeather(position.coords.latitude, position.coords.longitude, null);
          } catch (error) {
            if (!silent) showToast(error.message, 'OK', hideToast);
          } finally {
            setBusy(els.weatherRetry, false);
            setBusy(els.weatherActivate, false);
            resolve();
          }
        },
        (error) => {
          state.weatherDenied = error.code === 1;
          if (!silent) {
            showToast(
              error.code === 1
                ? 'Permissão de localização negada.'
                : 'Não foi possível obter sua localização.',
              'OK',
              hideToast
            );
          }
          updateWeatherControls();
          setBusy(els.weatherRetry, false);
          setBusy(els.weatherActivate, false);
          resolve();
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
      );
    });
  }

  async function searchCity(name) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', name);
    url.searchParams.set('count', '1');
    url.searchParams.set('language', 'pt');
    url.searchParams.set('format', 'json');

    const response = await fetch(url);
    if (!response.ok) throw new Error('Não foi possível buscar a cidade.');
    const data = await response.json();
    const place = data.results?.[0];
    if (!place) throw new Error('Cidade não encontrada.');

    const label = [place.name, place.admin1].filter(Boolean).join(', ');
    await loadWeather(place.latitude, place.longitude, label);
  }

  async function initWeather() {
    stopWeather();
    const cached = readWeather();

    if (cached && cached.lat != null) {
      renderWeather(cached);
      if (!weatherFresh(cached)) {
        loadWeather(cached.lat, cached.lon, cached.city).catch(() => {});
      }
    } else {
      updateWeatherControls();
      try {
        if (navigator.permissions) {
          const permission = await navigator.permissions.query({ name: 'geolocation' });
          if (permission.state === 'denied') {
            state.weatherDenied = true;
            updateWeatherControls();
          } else if (permission.state === 'granted') {
            await activateWeather({ silent: true });
          }
        }
      } catch {
        /* permissões indisponíveis */
      }
    }

    weatherTimer = setInterval(() => {
      if (document.hidden || !state.user) return;
      const current = readWeather();
      if (current && current.lat != null && !weatherFresh(current)) {
        loadWeather(current.lat, current.lon, current.city).catch(() => {});
      }
    }, 60_000);
  }

  function stopWeather() {
    if (weatherTimer) {
      clearInterval(weatherTimer);
      weatherTimer = null;
    }
  }

  /* ---------------------------------------------------------
     Ajustes
  --------------------------------------------------------- */
  function openSettings() {
    if (!state.user) return;
    els.profileName.value = state.user.name;
    els.profileUsername.textContent = state.user.username;
    updateWeatherControls();
    els.settingsDialog.showModal();
  }

  function closeSettings() {
    if (els.settingsDialog.open) els.settingsDialog.close();
  }

  function openReset() {
    els.resetForm.reset();
    els.resetError.hidden = true;

    const source =
      state.authTab === 'register' ? els.registerUsername.value : els.loginUsername.value;
    els.resetUsername.value = source.trim();

    els.resetDialog.showModal();
    requestAnimationFrame(() => {
      const target = els.resetUsername.value ? els.resetCurrent : els.resetUsername;
      target.focus();
    });
  }

  function closeReset() {
    if (els.resetDialog.open) els.resetDialog.close();
  }

  /* ---------------------------------------------------------
     Eventos
  --------------------------------------------------------- */
  function bindEvents() {
    els.authTabs.forEach((button) => {
      button.addEventListener('click', () => setAuthTab(button.dataset.authTab));
    });

    els.loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAuthError('login');
      setBusy(els.loginSubmit, true);

      try {
        const data = await api('/login', {
          method: 'POST',
          silent401: true,
          body: {
            username: els.loginUsername.value,
            password: els.loginPassword.value,
          },
        });
        els.loginForm.reset();
        await enterApp(data.user);
      } catch (error) {
        showAuthError(
          'login',
          error.status === 401 ? 'Usuário ou senha inválidos.' : error.message
        );
      } finally {
        setBusy(els.loginSubmit, false);
      }
    });

    els.registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearAuthError('register');

      const name = els.registerName.value.trim();
      const username = els.registerUsername.value.trim();
      const password = els.registerPassword.value;
      const confirm = els.registerConfirm.value;

      if (!name) {
        showAuthError('register', 'Informe seu nome.');
        return;
      }
      if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) {
        showAuthError(
          'register',
          'O usuário deve ter de 3 a 32 caracteres, usando letras, números, ponto, hífen ou sublinhado.'
        );
        return;
      }
      if (password.length < 8) {
        showAuthError('register', 'A senha precisa ter pelo menos 8 caracteres.');
        return;
      }
      if (password !== confirm) {
        showAuthError('register', 'As senhas não conferem.');
        return;
      }

      setBusy(els.registerSubmit, true);
      try {
        const data = await api('/register', {
          method: 'POST',
          silent401: true,
          body: { name, username, password },
        });
        els.registerForm.reset();
        await enterApp(data.user);
      } catch (error) {
        showAuthError('register', error.message);
      } finally {
        setBusy(els.registerSubmit, false);
      }
    });

    els.form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const title = els.title.value.trim();
      if (!title) {
        els.title.focus();
        return;
      }

      const date = els.date.value;
      const time = els.time.value;
      state.editingId = null;

      setBusy(els.addBtn, true);
      const added = await addTask(title, date, time);
      setBusy(els.addBtn, false);

      if (!added) return;

      els.form.reset();
      els.date.value = todayKey();
      syncAddButton();
      els.title.focus();

      if (state.filter === 'done') {
        setFilter('all');
      } else {
        render();
      }
    });

    els.title.addEventListener('input', syncAddButton);

    els.filters.addEventListener('click', (event) => {
      const button = event.target.closest('.filter');
      if (!button) return;
      setFilter(button.dataset.filter);
    });

    els.list.addEventListener('click', (event) => {
      if (event.target.closest('[data-import]')) {
        els.importFile.click();
        return;
      }

      const card = event.target.closest('.task');
      if (!card) return;
      const id = card.dataset.id;

      if (event.target.closest('[data-edit-cancel]')) {
        cancelEditing();
        return;
      }

      if (event.target.closest('.edit-btn')) {
        startEditing(id);
        return;
      }

      if (state.editingId) return;

      if (event.target.closest('.check')) {
        toggleDone(id);
        return;
      }

      if (event.target.closest('.delete-btn')) {
        deleteTask(id);
        return;
      }

      if (event.target.closest('.note-btn') || event.target.closest('.notes-preview')) {
        toggleNotes(id);
        return;
      }

      if (event.target.closest('.task-title')) {
        startEditing(id);
      }
    });

    els.list.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-edit-form]');
      if (!form) return;

      event.preventDefault();
      const card = form.closest('.task');
      if (card) saveEditing(card.dataset.id, form);
    });

    els.list.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.editingId) {
        event.preventDefault();
        cancelEditing();
      }
    });

    els.list.addEventListener('input', (event) => {
      const textarea = event.target.closest('textarea[data-notes]');
      if (!textarea) return;

      const card = textarea.closest('.task');
      if (!card) return;
      queueNotesSave(card.dataset.id, textarea.value);
    });

    els.list.addEventListener('focusout', (event) => {
      const textarea = event.target.closest('textarea[data-notes]');
      if (!textarea) return;
      const card = textarea.closest('.task');
      if (card) flushNotes(card.dataset.id);
    });

    els.clearDone.addEventListener('click', clearDone);
    els.exportBtn.addEventListener('click', exportTasks);
    els.importBtn.addEventListener('click', () => els.importFile.click());

    els.importFile.addEventListener('change', () => {
      const file = els.importFile.files[0];
      els.importFile.value = '';
      if (file) importTasksFromFile(file);
    });

    els.themeBtn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark', true);
    });

    els.settingsBtn.addEventListener('click', openSettings);
    els.settingsClose.addEventListener('click', closeSettings);
    els.settingsDialog.addEventListener('click', (event) => {
      if (event.target === els.settingsDialog) closeSettings();
    });

    els.profileForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = els.profileName.value.trim();
      if (!name) {
        els.profileName.focus();
        return;
      }

      try {
        const data = await api('/profile', { method: 'PUT', body: { name } });
        state.user = { ...state.user, ...data.user };
        updateClock();
        showToast('Nome atualizado.', 'OK', hideToast);
      } catch (error) {
        if (error.status !== 401) showToast(error.message, 'OK', hideToast);
      }
    });

    els.resetOpen.addEventListener('click', openReset);
    els.resetClose.addEventListener('click', closeReset);
    els.resetDialog.addEventListener('click', (event) => {
      if (event.target === els.resetDialog) closeReset();
    });

    els.resetForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      els.resetError.hidden = true;

      const username = els.resetUsername.value.trim();
      const current = els.resetCurrent.value;
      const next = els.resetNext.value;
      const confirm = els.resetConfirm.value;

      if (!username || !current) {
        els.resetError.textContent = 'Informe usuário e senha atual.';
        els.resetError.hidden = false;
        return;
      }
      if (next.length < 8) {
        els.resetError.textContent = 'A nova senha precisa ter pelo menos 8 caracteres.';
        els.resetError.hidden = false;
        return;
      }
      if (next !== confirm) {
        els.resetError.textContent = 'As senhas não conferem.';
        els.resetError.hidden = false;
        return;
      }

      const button = els.resetForm.querySelector('button[type="submit"]');
      setBusy(button, true);
      try {
        await api('/password/reset', {
          method: 'POST',
          silent401: true,
          body: { username, current, next },
        });
        closeReset();
        els.loginUsername.value = username;
        els.loginPassword.value = '';
        setAuthTab('login');
        showToast('Senha alterada. Entre com a nova senha.', 'OK', hideToast);
      } catch (error) {
        els.resetError.textContent = error.message;
        els.resetError.hidden = false;
      } finally {
        setBusy(button, false);
      }
    });

    els.cityForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = els.cityInput.value.trim();
      if (!name) {
        els.cityInput.focus();
        return;
      }

      const button = event.submitter;
      setBusy(button, true);
      try {
        await searchCity(name);
        els.cityInput.value = '';
        showToast('Clima atualizado.', 'OK', hideToast);
      } catch (error) {
        showToast(error.message, 'OK', hideToast);
      } finally {
        setBusy(button, false);
      }
    });

    els.weatherRetry.addEventListener('click', () => activateWeather());
    els.weatherActivate.addEventListener('click', () => activateWeather());

    els.logoutBtn.addEventListener('click', async () => {
      try {
        await api('/logout', { method: 'POST', silent401: true });
      } catch {
        /* encerra localmente mesmo assim */
      }
      showAuth();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      updateClock();
      if (!state.user) return;
      const current = readWeather();
      if (current && current.lat != null && !weatherFresh(current)) {
        loadWeather(current.lat, current.lon, current.city).catch(() => {});
      }
    });
  }

  function syncAddButton() {
    els.addBtn.disabled = els.title.value.trim().length === 0;
  }

  /* ---------------------------------------------------------
     Inicialização
  --------------------------------------------------------- */
  async function boot() {
    bindEvents();

    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    applyTheme(theme, false);

    updateClock();
    setInterval(updateClock, 1000);

    try {
      const data = await api('/session', { silent401: true });
      if (data?.authenticated && data.user) {
        await enterApp(data.user);
      } else {
        showAuth();
      }
    } catch (error) {
      showAuth();
      if (error.status && error.status !== 401) {
        showAuthError('login', 'Não foi possível conectar ao servidor.');
      }
    }

    els.date.value = todayKey();
    syncAddButton();
  }

  boot();
})();
