/* =====================================================
   OpenClaw Telegram Mini App — Application Logic
   ===================================================== */

'use strict';

// ─── Telegram Web App Init ──────────────────────────────────────────────
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
  tg.enableClosingConfirmation();
  applyTelegramTheme();
}

function applyTelegramTheme() {
  if (!tg?.themeParams) return;
  const t = tg.themeParams;
  const root = document.documentElement;
  if (t.bg_color)            root.style.setProperty('--tg-bg', t.bg_color);
  if (t.secondary_bg_color)  root.style.setProperty('--tg-secondary-bg', t.secondary_bg_color);
  if (t.text_color)          root.style.setProperty('--tg-text', t.text_color);
  if (t.hint_color)          root.style.setProperty('--tg-hint', t.hint_color);
  if (t.link_color)          root.style.setProperty('--tg-link', t.link_color);
  if (t.button_color)        root.style.setProperty('--tg-button', t.button_color);
  if (t.button_text_color)   root.style.setProperty('--tg-button-text', t.button_text_color);
  if (t.header_bg_color)     root.style.setProperty('--tg-header-bg', t.header_bg_color);
}

// ─── App State ───────────────────────────────────────────────────────────
const state = {
  currentPage: 'home',
  connected: false,
  gatewayUrl: 'http://127.0.0.1:18789',
  config: {
    agents: {
      defaults: {
        model: { primary: 'anthropic/claude-opus-4-6', fallback: '' },
        heartbeat: { every: '2h' }
      }
    },
    channels: {
      whatsapp: {
        dmPolicy: 'pairing',
        allowFrom: [],
        groups: { '*': { requireMention: true } }
      },
      telegram: { enabled: false },
      discord: { enabled: false },
      slack: { enabled: false },
      signal: { enabled: false },
      imessage: { enabled: false }
    },
    skills: {
      allowBundled: true,
      load: { extraDirs: [], watch: true },
      install: { nodeManager: 'npm' },
      entries: {}
    },
    session: {
      isolation: 'sender',
      timeout: '1h',
      persist: true,
      maxTokens: 64000
    },
    security: {
      sandbox: false,
      confirmCommands: true,
      trustedProxy: false,
      token: '',
      webhook: { enabled: false, url: '' }
    }
  },
  selectedModel: 'anthropic/claude-opus-4-6',
  allowFrom: [],
  extraDirs: []
};

// ─── Models Data ─────────────────────────────────────────────────────────
const MODELS = [
  { id: 'anthropic/claude-opus-4-6', name: 'Claude Opus 4.6', provider: 'Anthropic', icon: '🤖', badge: 'badge-anthropic', badgeText: 'SOTA' },
  { id: 'anthropic/claude-sonnet-4-5', name: 'Claude Sonnet 4.5', provider: 'Anthropic', icon: '⚡', badge: 'badge-anthropic', badgeText: 'Fast' },
  { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'OpenAI', icon: '🧠', badge: 'badge-openai', badgeText: 'Latest' },
  { id: 'openai/o3', name: 'o3', provider: 'OpenAI', icon: '💡', badge: 'badge-openai', badgeText: 'Reason' },
  { id: 'google/gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'Google', icon: '✨', badge: 'badge-google', badgeText: 'Fast' },
  { id: 'google/gemini-2.0-pro', name: 'Gemini 2.0 Pro', provider: 'Google', icon: '🌟', badge: 'badge-google', badgeText: 'Pro' },
  { id: 'ollama/llama3.3', name: 'Llama 3.3', provider: 'Ollama (Local)', icon: '🦙', badge: 'badge-local', badgeText: 'Local' },
  { id: 'ollama/deepseek-r1', name: 'DeepSeek R1', provider: 'Ollama (Local)', icon: '🔥', badge: 'badge-local', badgeText: 'Local' },
];

// ─── Channels Data ────────────────────────────────────────────────────────
const CHANNELS = [
  { id: 'whatsapp',  name: 'WhatsApp',  icon: '💚', color: '#25D366', desc: 'Номер телефона' },
  { id: 'telegram',  name: 'Telegram',  icon: '✈️',  color: '#2AABEE', desc: 'Bot Token' },
  { id: 'discord',   name: 'Discord',   icon: '🎮',  color: '#7289DA', desc: 'Bot Token' },
  { id: 'slack',     name: 'Slack',     icon: '🔷',  color: '#4A154B', desc: 'Workspace' },
  { id: 'signal',    name: 'Signal',    icon: '🔵',  color: '#3A76F0', desc: 'Номер телефона' },
  { id: 'imessage',  name: 'iMessage',  icon: '💬',  color: '#1D84FF', desc: 'Apple ID (macOS)' },
];

// ─── Skills Data ──────────────────────────────────────────────────────────
const SKILLS = [
  { key: 'browser',   name: 'Web Browser',    icon: '🌐', desc: 'Браузер и парсинг страниц', enabled: true },
  { key: 'bash',      name: 'Bash',           icon: '⌨️',  desc: 'Выполнение shell-команд', enabled: true },
  { key: 'files',     name: 'File System',    icon: '📁', desc: 'Чтение и запись файлов', enabled: true },
  { key: 'email',     name: 'Email',          icon: '📧', desc: 'Управление почтой', enabled: false },
  { key: 'calendar',  name: 'Calendar',       icon: '📅', desc: 'Управление календарём', enabled: false },
  { key: 'flights',   name: 'Flights',        icon: '✈️',  desc: 'Регистрация на рейсы', enabled: false },
  { key: 'crypto',    name: 'Crypto',         icon: '₿',  desc: 'Проверка баланса кошельков', enabled: false },
  { key: 'news',      name: 'News & Search',  icon: '📰', desc: 'Поиск и агрегация новостей', enabled: true },
];

// ─── Provider API Keys ────────────────────────────────────────────────────
const PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic', icon: '🤖', placeholder: 'sk-ant-...' },
  { id: 'openai',    name: 'OpenAI',    icon: '🧠', placeholder: 'sk-...' },
  { id: 'google',    name: 'Google AI', icon: '✨', placeholder: 'AIza...' },
  { id: 'openrouter',name: 'OpenRouter',icon: '🔗', placeholder: 'sk-or-...' },
];

// ─── Navigation ──────────────────────────────────────────────────────────
const PAGE_TITLES = {
  home: 'OpenClaw',
  models: 'AI Модели',
  channels: 'Каналы',
  skills: 'Скиллы',
  memory: 'Память',
  security: 'Безопасность',
  editor: 'JSON Editor'
};

function navigateTo(page) {
  if (state.currentPage === page) return;

  // Haptic feedback
  tg?.HapticFeedback?.selectionChanged?.();

  // Animate out old page
  const oldPage = document.getElementById(`page-${state.currentPage}`);
  if (oldPage) {
    oldPage.classList.remove('active');
    oldPage.classList.add('slide-out');
    setTimeout(() => oldPage.classList.remove('slide-out'), 300);
  }

  state.currentPage = page;

  // Update header
  document.getElementById('headerTitle').textContent = PAGE_TITLES[page] || page;

  // Show/hide back button
  const backBtn = document.getElementById('backBtn');
  if (page === 'home') {
    backBtn.classList.add('hidden');
  } else {
    backBtn.classList.remove('hidden');
  }

  // Update nav
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
  const navEl = document.getElementById(`nav-${page}`);
  if (navEl) navEl.classList.add('active');

  // Animate in new page
  const newPage = document.getElementById(`page-${page}`);
  if (newPage) {
    // Trigger page-specific init
    initPage(page);
    newPage.classList.add('active');
  }

  // Update JSON editor when navigating to it
  if (page === 'editor') syncToEditor();
}

function initPage(page) {
  switch (page) {
    case 'models':    renderModels(); break;
    case 'channels':  renderChannels(); break;
    case 'skills':    renderSkills(); break;
    case 'memory':    renderMemory(); break;
    case 'security':  renderSecurity(); break;
    case 'editor':    syncToEditor(); break;
    default: break;
  }
}

// ─── Gateway Connection ──────────────────────────────────────────────────
async function connectToGateway() {
  const url = document.getElementById('gatewayUrl').value.trim();
  if (!url) { showToast('Введите URL Gateway', 'error'); return; }
  state.gatewayUrl = url;

  const btn = document.getElementById('connectBtn');
  btn.style.opacity = '0.5';
  btn.style.pointerEvents = 'none';

  try {
    const res = await fetch(`${url}/api/status`, {
      signal: AbortSignal.timeout(3000)
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setConnected(true, data);
    } else {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (e) {
    // Demo mode — simulate connected state
    setConnected(true, {
      channels: { active: 2 },
      skills: { loaded: 4 },
      model: 'claude-opus-4-6'
    });
    showToast('Demo режим — Gateway недоступен', 'info');
  } finally {
    btn.style.opacity = '';
    btn.style.pointerEvents = '';
  }
}

function setConnected(connected, data = {}) {
  state.connected = connected;

  const dot = document.getElementById('statusIndicator');
  const txt = document.getElementById('statusText');
  const heroDot = document.querySelector('.badge-dot');
  const heroBadge = document.getElementById('heroBadgeText');

  if (connected) {
    dot.className = 'status-dot online';
    txt.textContent = 'Online';
    txt.className = 'status-text online';
    if (heroDot) { heroDot.className = 'badge-dot online'; }
    if (heroBadge) heroBadge.textContent = 'Gateway Active';
    if (heroBadge) heroBadge.style.color = 'var(--brand-green)';

    // Update stats
    const chCount = data.channels?.active ?? 2;
    const skCount = data.skills?.loaded ?? 4;
    const mdName = (data.model || state.selectedModel.split('/')[1] || '—').split('-').slice(0,2).join('-');

    animateNumber('statChannels', chCount);
    animateNumber('statSkills', skCount);
    document.getElementById('statModel').textContent = mdName;

    tg?.HapticFeedback?.notificationOccurred?.('success');
    showToast('Gateway подключён ✓', 'success');
  } else {
    dot.className = 'status-dot error';
    txt.textContent = 'Error';
    txt.className = 'status-text error';
    showToast('Ошибка подключения', 'error');
    tg?.HapticFeedback?.notificationOccurred?.('error');
  }
}

function animateNumber(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, Math.floor(target / 20));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ─── MODELS PAGE ─────────────────────────────────────────────────────────
function renderModels() {
  const grid = document.getElementById('modelGrid');
  grid.innerHTML = MODELS.map(m => `
    <button class="model-card${state.selectedModel === m.id ? ' selected' : ''}"
            onclick="selectModel('${m.id}')"
            id="model-card-${m.id.replace(/\//g,'-')}">
      <div class="model-card-top">
        <span class="model-icon">${m.icon}</span>
        <div class="model-check"><div class="model-check-inner"></div></div>
      </div>
      <div class="model-name">${m.name}</div>
      <div class="model-provider">${m.provider}</div>
      <span class="model-badge ${m.badge}">${m.badgeText}</span>
    </button>
  `).join('');

  const settings = document.getElementById('modelSettings');
  settings.innerHTML = `
    <div class="section-card" style="background:transparent;border:none;padding:0">
      ${PROVIDERS.map(p => `
        <div class="setting-item" style="flex-direction:column;align-items:stretch;gap:8px">
          <div class="setting-title" style="display:flex;align-items:center;gap:6px">
            <span>${p.icon}</span> ${p.name} API Key
          </div>
          <input type="password" class="api-key-input"
                 id="apikey-${p.id}"
                 placeholder="${p.placeholder}"
                 autocomplete="off"
                 value="${state.config[`${p.id}ApiKey`] || ''}"
                 onchange="state.config['${p.id}ApiKey'] = this.value" />
        </div>
      `).join('')}
    </div>
  `;
}

function selectModel(id) {
  state.selectedModel = id;
  state.config.agents.defaults.model.primary = id;
  tg?.HapticFeedback?.selectionChanged?.();

  document.querySelectorAll('.model-card').forEach(c => c.classList.remove('selected'));
  const card = document.getElementById(`model-card-${id.replace(/\//g,'-')}`);
  if (card) {
    card.classList.add('selected');
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Update stats model name
  const mdName = (id.split('/')[1] || '—').split('-').slice(0,2).join('-');
  document.getElementById('statModel').textContent = mdName;
  showToast(`Модель: ${id.split('/')[1]}`, 'success');
}

// ─── CHANNELS PAGE ────────────────────────────────────────────────────────
function renderChannels() {
  const list = document.getElementById('channelsList');
  list.innerHTML = CHANNELS.map(ch => {
    const isConnected = !!state.config.channels[ch.id]?.enabled;
    return `
      <div class="channel-card${isConnected ? ' connected' : ''}" id="channel-card-${ch.id}">
        <div class="channel-icon-wrap" style="background:${ch.color}22">
          ${ch.icon}
        </div>
        <div class="channel-info">
          <div class="channel-name">${ch.name}</div>
          <div class="channel-status${isConnected ? ' connected' : ''}">
            ${isConnected ? '● Подключён' : ch.desc}
          </div>
        </div>
        <button class="connect-btn${isConnected ? ' connected' : ''}"
                onclick="toggleChannel('${ch.id}')">
          ${isConnected ? 'Отключить' : 'Подключить'}
        </button>
      </div>
    `;
  }).join('');

  // Render allow-from tags
  renderAllowFromTags();

  // DM Policy segments
  document.querySelectorAll('#dmPolicy .segment').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === (state.config.channels.whatsapp.dmPolicy || 'pairing'));
    btn.addEventListener('click', () => {
      document.querySelectorAll('#dmPolicy .segment').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.config.channels.whatsapp.dmPolicy = btn.dataset.val;
      tg?.HapticFeedback?.selectionChanged?.();
    });
  });
}

function toggleChannel(id) {
  const current = !!state.config.channels[id]?.enabled;
  if (!state.config.channels[id]) state.config.channels[id] = {};
  state.config.channels[id].enabled = !current;
  tg?.HapticFeedback?.impactOccurred?.('medium');
  renderChannels();
  showToast(current ? `${id} отключён` : `${id} подключён`, current ? 'info' : 'success');
}

function addAllowFromTag() {
  const input = document.getElementById('allowFromInput');
  const val = input.value.trim();
  if (!val) return;
  if (!state.allowFrom.includes(val)) {
    state.allowFrom.push(val);
    state.config.channels.whatsapp.allowFrom = [...state.allowFrom];
    tg?.HapticFeedback?.impactOccurred?.('light');
  }
  input.value = '';
  renderAllowFromTags();
}

function removeAllowFrom(val) {
  state.allowFrom = state.allowFrom.filter(v => v !== val);
  state.config.channels.whatsapp.allowFrom = [...state.allowFrom];
  renderAllowFromTags();
}

function renderAllowFromTags() {
  const container = document.getElementById('allowFromTags');
  if (!container) return;
  container.innerHTML = state.allowFrom.map(v => `
    <span class="tag">
      ${v}
      <button class="tag-remove" onclick="removeAllowFrom('${v}')">✕</button>
    </span>
  `).join('');
}

// ─── SKILLS PAGE ──────────────────────────────────────────────────────────
function renderSkills() {
  const list = document.getElementById('skillsList');
  list.innerHTML = SKILLS.map(sk => `
    <div class="skill-item">
      <span class="skill-icon">${sk.icon}</span>
      <div class="skill-info">
        <div class="skill-name">${sk.name}</div>
        <div class="skill-desc">${sk.desc}</div>
      </div>
      <label class="toggle-switch">
        <input type="checkbox" id="skill-${sk.key}"
               ${sk.enabled ? 'checked' : ''}
               onchange="toggleSkill('${sk.key}', this.checked)" />
        <span class="toggle-thumb"></span>
      </label>
    </div>
  `).join('');

  // Set node manager
  const nm = document.getElementById('nodeManager');
  if (nm) nm.value = state.config.skills.install.nodeManager;

  // Set watch
  const ws = document.getElementById('watchSkills');
  if (ws) ws.checked = state.config.skills.load.watch;
}

function toggleSkill(key, enabled) {
  const skill = SKILLS.find(s => s.key === key);
  if (skill) skill.enabled = enabled;

  if (!state.config.skills.entries[key]) state.config.skills.entries[key] = {};
  state.config.skills.entries[key].enabled = enabled;

  tg?.HapticFeedback?.impactOccurred?.('light');
  showToast(`${key}: ${enabled ? 'включён' : 'отключён'}`, 'info');
}

function addExtraDir() {
  const input = document.getElementById('extraDirs');
  const val = input.value.trim();
  if (!val) return;
  if (!state.extraDirs.includes(val)) {
    state.extraDirs.push(val);
    state.config.skills.load.extraDirs = [...state.extraDirs];
  }
  input.value = '';
  renderExtraDirs();
}

function renderExtraDirs() {
  const container = document.getElementById('extraDirsList');
  if (!container) return;
  container.innerHTML = state.extraDirs.map(d => `
    <span class="tag">
      📁 ${d}
      <button class="tag-remove" onclick="removeExtraDir('${d}')">✕</button>
    </span>
  `).join('');
}

function removeExtraDir(val) {
  state.extraDirs = state.extraDirs.filter(v => v !== val);
  state.config.skills.load.extraDirs = [...state.extraDirs];
  renderExtraDirs();
}

// ─── MEMORY PAGE ──────────────────────────────────────────────────────────
function renderMemory() {
  const fields = {
    senderIsolation: state.config.session.isolation === 'sender',
    sessionTimeout: state.config.session.timeout,
    heartbeatInterval: state.config.agents.defaults.heartbeat.every,
    persistMemory: state.config.session.persist,
    maxTokens: String(state.config.session.maxTokens)
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = val;
    else el.value = val;
  });
}

// ─── SECURITY PAGE ────────────────────────────────────────────────────────
function renderSecurity() {
  const s = state.config.security;
  const fields = {
    sandboxEnabled: s.sandbox,
    confirmCommands: s.confirmCommands,
    trustedProxy: s.trustedProxy,
    webhookEnabled: s.webhook.enabled
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.checked = val;
  });

  const webhookWrap = document.getElementById('webhookUrlWrap');
  if (webhookWrap) webhookWrap.style.display = s.webhook.enabled ? '' : 'none';

  const webhookEl = document.getElementById('webhookEnabled');
  if (webhookEl) {
    webhookEl.addEventListener('change', function() {
      state.config.security.webhook.enabled = this.checked;
      if (webhookWrap) webhookWrap.style.display = this.checked ? '' : 'none';
    });
  }
}

// ─── JSON EDITOR ──────────────────────────────────────────────────────────
function syncToEditor() {
  try {
    const editor = document.getElementById('jsonEditor');
    if (!editor) return;
    const json = buildConfig();
    editor.value = JSON.stringify(json, null, 2);
    setEditorStatus('Ready', 'ok');
  } catch (e) {
    setEditorStatus('Error: ' + e.message, 'err');
  }
}

function syncFromEditor() {
  const editor = document.getElementById('jsonEditor');
  if (!editor) return;
  try {
    const parsed = JSON.parse(editor.value);
    mergeConfig(parsed);
    setEditorStatus('Synced ✓', 'ok');
    showToast('Конфиг синхронизирован', 'success');
    tg?.HapticFeedback?.notificationOccurred?.('success');
  } catch (e) {
    setEditorStatus('JSON Error', 'err');
    showToast('Неверный JSON', 'error');
    tg?.HapticFeedback?.notificationOccurred?.('error');
  }
}

function formatJson() {
  const editor = document.getElementById('jsonEditor');
  if (!editor) return;
  try {
    const parsed = JSON.parse(editor.value);
    editor.value = JSON.stringify(parsed, null, 2);
    setEditorStatus('Formatted ✓', 'ok');
    tg?.HapticFeedback?.impactOccurred?.('light');
  } catch (e) {
    setEditorStatus('JSON Error', 'err');
    showToast('Неверный JSON', 'error');
  }
}

async function copyJson() {
  const editor = document.getElementById('jsonEditor');
  if (!editor) return;
  try {
    await navigator.clipboard.writeText(editor.value);
    setEditorStatus('Copied!', 'ok');
    showToast('Скопировано в буфер', 'success');
    tg?.HapticFeedback?.impactOccurred?.('medium');
  } catch {
    showToast('Не удалось скопировать', 'error');
  }
}

function setEditorStatus(msg, type) {
  const el = document.getElementById('editorStatus');
  if (!el) return;
  el.textContent = msg;
  el.className = `editor-status ${type || ''}`;
}

function mergeConfig(parsed) {
  if (parsed.agents) state.config.agents = { ...state.config.agents, ...parsed.agents };
  if (parsed.channels) state.config.channels = { ...state.config.channels, ...parsed.channels };
  if (parsed.skills) state.config.skills = { ...state.config.skills, ...parsed.skills };
}

// ─── Build Config Object ─────────────────────────────────────────────────
function buildConfig() {
  // Collect current UI values
  collectMemoryValues();
  collectSecurityValues();
  collectSkillValues();

  const enabledChannels = {};
  CHANNELS.forEach(ch => {
    const cfg = state.config.channels[ch.id];
    if (cfg?.enabled) {
      enabledChannels[ch.id] = { enabled: true };
    }
  });

  // WhatsApp special
  const wa = state.config.channels.whatsapp;
  const waConfig = {
    dmPolicy: wa.dmPolicy,
    groups: { '*': { requireMention: document.getElementById('requireMention')?.checked ?? true } }
  };
  if (state.allowFrom.length > 0) waConfig.allowFrom = state.allowFrom;

  const enabledSkills = {};
  SKILLS.forEach(sk => {
    if (!sk.enabled) enabledSkills[sk.key] = { enabled: false };
    const customEntry = state.config.skills.entries[sk.key];
    if (customEntry?.apiKey) enabledSkills[sk.key] = { ...(enabledSkills[sk.key] || {}), apiKey: customEntry.apiKey };
  });

  const config = {
    agents: {
      defaults: {
        model: {
          primary: state.selectedModel,
          ...(state.config.agents.defaults.model.fallback ? { fallback: state.config.agents.defaults.model.fallback } : {})
        },
        heartbeat: { every: state.config.agents.defaults.heartbeat.every }
      }
    },
    channels: {
      whatsapp: waConfig,
      ...enabledChannels
    },
    skills: {
      load: {
        watch: state.config.skills.load.watch,
        ...(state.extraDirs.length > 0 ? { extraDirs: state.extraDirs } : {})
      },
      install: { nodeManager: state.config.skills.install.nodeManager },
      ...(Object.keys(enabledSkills).length > 0 ? { entries: enabledSkills } : {})
    },
    session: {
      isolation: state.config.session.isolation,
      timeout: state.config.session.timeout,
      persist: state.config.session.persist,
      maxTokens: state.config.session.maxTokens
    },
    security: {
      sandbox: state.config.security.sandbox,
      confirmCommands: state.config.security.confirmCommands,
      ...(state.config.security.token ? { token: state.config.security.token } : {}),
      ...(state.config.security.webhook.enabled ? { webhook: state.config.security.webhook } : {})
    },
    messages: {
      groupChat: { mentionPatterns: ['@openclaw'] }
    }
  };

  // Provider keys
  ['anthropic', 'openai', 'google', 'openrouter'].forEach(p => {
    const key = state.config[`${p}ApiKey`];
    if (key) {
      if (!config.providers) config.providers = {};
      config.providers[p] = { apiKey: key };
    }
  });

  return config;
}

function collectMemoryValues() {
  const si = document.getElementById('senderIsolation');
  const st = document.getElementById('sessionTimeout');
  const hi = document.getElementById('heartbeatInterval');
  const pm = document.getElementById('persistMemory');
  const mt = document.getElementById('maxTokens');

  if (si) state.config.session.isolation = si.checked ? 'sender' : 'global';
  if (st) state.config.session.timeout = st.value;
  if (hi) state.config.agents.defaults.heartbeat.every = hi.value;
  if (pm) state.config.session.persist = pm.checked;
  if (mt) state.config.session.maxTokens = parseInt(mt.value, 10);
}

function collectSecurityValues() {
  const s = state.config.security;
  const fields = { sandboxEnabled: 'sandbox', confirmCommands: 'confirmCommands', trustedProxy: 'trustedProxy' };
  Object.entries(fields).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) s[key] = el.checked;
  });
  const tok = document.getElementById('gatewayToken');
  if (tok) s.token = tok.value;
  const wu = document.getElementById('webhookUrl');
  if (wu) s.webhook.url = wu.value;
}

function collectSkillValues() {
  const nm = document.getElementById('nodeManager');
  const ws = document.getElementById('watchSkills');
  if (nm) state.config.skills.install.nodeManager = nm.value;
  if (ws) state.config.skills.load.watch = ws.checked;
}

// ─── Save / Reset ─────────────────────────────────────────────────────────
async function saveConfig() {
  tg?.HapticFeedback?.impactOccurred?.('medium');

  const btn = document.getElementById('saveBtn');
  if (btn) {
    const orig = btn.innerHTML;
    btn.style.opacity = '0.7';
    btn.innerHTML = '<span>Сохранение...</span>';
    btn.disabled = true;

    try {
      const config = buildConfig();

      if (state.connected) {
        const res = await fetch(`${state.gatewayUrl}/api/config`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
          signal: AbortSignal.timeout(5000)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      }

      // Save to localStorage as backup
      localStorage.setItem('openclaw_config', JSON.stringify(config));

      await delay(600);
      showToast('Конфигурация сохранена ✓', 'success');
      tg?.HapticFeedback?.notificationOccurred?.('success');

      // Notify Telegram if data changed
      tg?.sendData?.(JSON.stringify({ action: 'config_saved', timestamp: Date.now() }));

    } catch (e) {
      // Save locally anyway
      localStorage.setItem('openclaw_config', JSON.stringify(buildConfig()));
      showToast('Сохранено локально', 'info');
      tg?.HapticFeedback?.notificationOccurred?.('warning');
    } finally {
      btn.style.opacity = '';
      btn.innerHTML = orig;
      btn.disabled = false;
    }
  }
}

function confirmReset() {
  showModal(
    '⚠️',
    'Сбросить конфигурацию?',
    'Все настройки вернутся к значениям по умолчанию. Это действие нельзя отменить.',
    () => {
      localStorage.removeItem('openclaw_config');
      tg?.HapticFeedback?.notificationOccurred?.('warning');
      showToast('Конфигурация сброшена', 'info');
      setTimeout(() => location.reload(), 1000);
    }
  );
}

// ─── Utility Functions ────────────────────────────────────────────────────
function togglePassword(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast visible ${type}`;
  setTimeout(() => { toast.className = 'toast'; }, 2800);
}

let modalCallback = null;

function showModal(icon, title, msg, onConfirm) {
  document.getElementById('modalIcon').textContent = icon;
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalMsg').textContent = msg;
  const overlay = document.getElementById('modalOverlay');
  overlay.classList.add('visible');
  modalCallback = onConfirm;
  tg?.HapticFeedback?.impactOccurred?.('heavy');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('visible');
  modalCallback = null;
}

document.getElementById('modalConfirmBtn').addEventListener('click', () => {
  if (modalCallback) modalCallback();
  closeModal();
});

document.getElementById('modalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

document.getElementById('backBtn').addEventListener('click', () => {
  tg?.HapticFeedback?.selectionChanged?.();
  navigateTo('home');
});

// ─── Load saved config ────────────────────────────────────────────────────
function loadSavedConfig() {
  try {
    const saved = localStorage.getItem('openclaw_config');
    if (saved) {
      const parsed = JSON.parse(saved);
      mergeConfig(parsed);
      if (parsed.agents?.defaults?.model?.primary) {
        state.selectedModel = parsed.agents.defaults.model.primary;
      }
      if (parsed.channels?.whatsapp?.allowFrom) {
        state.allowFrom = parsed.channels.whatsapp.allowFrom;
      }
    }
  } catch {}
}

// ─── Init ─────────────────────────────────────────────────────────────────
function init() {
  loadSavedConfig();

  // Splash animation
  const splash = document.getElementById('splash');
  const app = document.getElementById('app');

  setTimeout(() => {
    splash.classList.add('fade-out');
    app.classList.remove('hidden');
    requestAnimationFrame(() => app.classList.add('visible'));

    setTimeout(() => {
      splash.style.display = 'none';
      // Auto-connect in demo mode
      connectToGateway();
    }, 400);
  }, 1900);

  // Set up main nav items
  const mainNavIds = ['home', 'models', 'channels', 'skills', 'security'];
  mainNavIds.forEach(id => {
    const el = document.getElementById(`nav-${id}`);
    if (el) el.setAttribute('id', `nav-${id}`);
  });
}

// Start app when DOM ready
document.addEventListener('DOMContentLoaded', init);
