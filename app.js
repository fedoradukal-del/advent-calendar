/* =========================================================
   WINTER VELVET ADVENT HOUSE (14 WINDOWS · 3D SHUTTERS)
   ========================================================= */
(() => {
  const Data = window.AdventData;
  const Storage = window.AdventStorage;
  const Fx = window.AdventEffects;
  const Tg = window.AdventTelegram;
   const EDITOR_IDS = [7797668859]; // замените на свой числовой Telegram ID

function getTgUserId() {
const tg = window.Telegram && window.Telegram.WebApp;
const user = tg && tg.initDataUnsafe ? tg.initDataUnsafe.user : null;
return user && user.id ? Number(user.id) : null;
}

function isEditorUser() {
const tgId = getTgUserId();
if (tgId === null) return false;
return EDITOR_IDS.includes(tgId);
}

function applyAccessRules() {
const canEdit = isEditorUser();
const editBtn =
document.getElementById('editModeBtn') ||
document.querySelector('[data-mode="edit"]');
   if (editBtn) {
  editBtn.classList.toggle('hidden', !canEdit);
  editBtn.style.display = canEdit ? '' : 'none';
}

if (!canEdit && window.location.hash === '#edit') {
  window.location.hash = '';
}
if (!canEdit && state.mode === 'edit') {
  state.mode = 'open';
}

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const state = {
    mode: 'open',
    settings: Data.createDefaultSettings(),
    days: {},
    tgConfig: Data.createDefaultTgConfig(),
    tgLog: [],
    activeDay: null,
    activePhotoIdx: 0,
    revealSpoilerOn: false,
    editDraft: null,
    spoilerControllers: []
  };

  let revealShimmerCtrl = null;
  let timerInterval = null;
  let delayedTgTimer = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(text) {
    const stack = $('#toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function bowSvg(dayNum) {
    const gl = `wbl-${dayNum}`;
    const gr = `wbr-${dayNum}`;
    return `
      <svg class="win-bow" viewBox="0 0 220 150" aria-hidden="true">
        <defs>
          <linearGradient id="${gl}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(255,244,230,0.92)" />
            <stop offset="52%" stop-color="#e5b880" />
            <stop offset="100%" stop-color="#7c4f2b" />
          </linearGradient>
          <linearGradient id="${gr}" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="rgba(255,244,230,0.92)" />
            <stop offset="52%" stop-color="#e5b880" />
            <stop offset="100%" stop-color="#7c4f2b" />
          </linearGradient>
        </defs>
        <path d="M106 72 C90 100 72 120 50 138 L70 131 L78 144 C92 122 102 102 110 76 Z" fill="url(#${gl})" />
        <path d="M114 72 C130 100 148 120 170 138 L150 131 L142 144 C128 122 118 102 110 76 Z" fill="url(#${gr})" />
        <path d="M104 68 C70 14 14 18 20 58 C24 94 70 92 104 76 Z" fill="url(#${gl})" />
        <path d="M116 68 C150 14 206 18 200 58 C196 94 150 92 116 76 Z" fill="url(#${gr})" />
      </svg>
    `;
  }

  function getDayDate(dayNum) {
    return Data.addDays(Data.parseDateISO(state.settings.startDate), dayNum - 1);
  }
  function getDayUnlockTime(dayNum) {
    const d = getDayDate(dayNum);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  function isDayUnlocked(dayNum) {
    if (state.settings.demoUnlockAll) return true;
    return Date.now() >= getDayUnlockTime(dayNum);
  }

  function ensureDayObj(dayNum) {
    if (!state.days[dayNum]) {
      state.days[dayNum] = {
        day: dayNum,
        title: '',
        note: '',
        hint: '',
        accent: 'wine',
        sticker: '✨',
        spoilerDefault: true,
        opened: false,
        openedAt: null,
        sentToTg: false,
        photos: []
      };
    }
    return state.days[dayNum];
  }

  function getDayStatus(dayNum) {
    const d = state.days[dayNum];
    const hasPhoto = !!(d && d.photos && d.photos.length > 0);
    const unlocked = isDayUnlocked(dayNum);
    if (d && d.opened && hasPhoto) return 'opened';
    if (!unlocked) return 'locked';
    if (!hasPhoto) return 'empty';
    return 'ready';
  }

  function cancelDelayedTgSend() {
    if (delayedTgTimer) {
      clearTimeout(delayedTgTimer);
      delayedTgTimer = null;
    }
  }

  function setSendFlow(kind, text = '') {
    const card = $('#send-flow-card');
    const txt = $('#send-flow-text');
    const fill = $('#send-flow-fill');
    if (kind === 'hidden') {
      card.classList.add('hidden');
      card.classList.remove('done');
      fill.style.transition = 'none';
      fill.style.width = '0%';
      return;
    }
    card.classList.remove('hidden');
    txt.textContent = text;
    if (kind === 'waiting') {
      card.classList.remove('done');
      fill.style.transition = 'none';
      fill.style.width = '0%';
      void fill.offsetWidth;
      fill.style.transition = 'width 1.6s linear';
      fill.style.width = '88%';
    } else if (kind === 'sending') {
      card.classList.remove('done');
      fill.style.transition = 'width 0.35s ease';
      fill.style.width = '96%';
    } else if (kind === 'done') {
      card.classList.add('done');
      fill.style.width = '100%';
    }
  }

  /* ---------------------------------------------------------
     STORAGE
     --------------------------------------------------------- */
  async function loadAll() {
    const [settings, days, tgConfig, tgLog] = await Promise.all([
      Storage.get('settings', null),
      Storage.get('days', null),
      Storage.get('tgConfig', null),
      Storage.get('tgLog', null)
    ]);

    state.settings = {
      ...Data.createDefaultSettings(),
      ...(settings || {}),
      title: settings?.title || 'Новогодний адвент',
      theme: 'velvet',
      totalDays: 14
    };
    if (window.location.hash === '#edit') {
  state.mode = isEditorUser() ? 'edit' : 'open';
} applyAccessRules();
    state.days = days && Object.keys(days).length ? days : Data.createDemoDays();
    state.tgConfig = { ...Data.createDefaultTgConfig(), ...(tgConfig || {}) };
    state.tgLog = Array.isArray(tgLog) ? tgLog : [];

    if (!days) {
      // Rich wine shutters for a cohesive Velvet Mansion look by default
      Object.values(state.days).forEach((d) => {
        d.note = '';
        d.accent = 'wine';
      });
      await Promise.all([
        Storage.set('settings', state.settings),
        Storage.set('days', state.days),
        Storage.set('tgConfig', state.tgConfig),
        Storage.set('tgLog', state.tgLog)
      ]);
    }
  }

  const saveSettings = () => Storage.set('settings', state.settings);
  const saveDays = () => Storage.set('days', state.days);
  const saveTgConfig = () => Storage.set('tgConfig', state.tgConfig);
  const saveTgLog = () => Storage.set('tgLog', state.tgLog);

  /* ---------------------------------------------------------
     CHROME & COMPACT TIMER ("Следующее окошко через 4 ч 58 мин")
     --------------------------------------------------------- */
  function applyChrome() {
    document.body.classList.toggle('sound-muted', !state.settings.sound);
    Fx.setSoundEnabled(state.settings.sound !== false);
    Fx.setSnowEnabled(state.settings.snow !== false);

    $('#hero-title').textContent = state.settings.title || 'Новогодний адвент';
    $('#brand-title').textContent = state.settings.title || 'Наш Адвент';
    document.title = state.settings.title || 'Новогодний адвент';

    $('#demo-unlock-dot').classList.toggle('on', !!state.settings.demoUnlockAll);
    $('#toggle-demo-unlock').classList.toggle('active', !!state.settings.demoUnlockAll);
    $('#btn-reset-opened').classList.toggle('hidden', state.mode !== 'edit');

    const badge = $('#tg-badge-count');
    badge.textContent = state.tgLog.length > 0 ? String(state.tgLog.length) : '';
    badge.classList.toggle('zero', state.tgLog.length === 0);

    $('.mode-switch').dataset.active = state.mode;
    $$('.mode-btn').forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function updateCountdown() {
    const now = Date.now();
    const mode = state.settings.timerTarget || 'next';
    let label = 'Следующее окошко через';
    let target = null;

    if (mode === 'newyear') {
      const y = new Date().getFullYear() + 1;
      label = `До ${y} года`;
      target = new Date(y, 0, 1, 0, 0, 0, 0).getTime();
    } else {
      for (let i = 1; i <= 14; i++) {
        const ts = getDayUnlockTime(i);
        if (ts > now) {
          target = ts;
          break;
        }
      }
      if (!target) {
        const y = new Date().getFullYear() + 1;
        label = `До ${y} года`;
        target = new Date(y, 0, 1, 0, 0, 0, 0).getTime();
      }
    }

    const sec = Math.floor(Math.max(0, target - now) / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;

    $('#countdown-label').textContent = label;
    $('#countdown-compact').textContent = d > 0
      ? `${d} д ${h} ч ${String(m).padStart(2, '0')} мин`
      : `${h} ч ${String(m).padStart(2, '0')} мин ${String(s).padStart(2, '0')} с`;
  }

  /* ---------------------------------------------------------
     RENDER THE 14 HOUSE WINDOWS (Attic: 13–14, Main: 1–12)
     --------------------------------------------------------- */
  function createWindowElement(i) {
    const dayObj = ensureDayObj(i);
    const status = getDayStatus(i);
    const hasPhoto = dayObj.photos.length > 0;
    const accent = dayObj.accent || 'wine';

    const btn = document.createElement('button');
    btn.type = 'button';
    const classes = ['adv-window'];
    if (state.mode === 'edit') {
      classes.push(hasPhoto ? 'edit-filled opened' : 'empty');
    } else {
      classes.push(status);
    }
    btn.className = classes.join(' ');
    btn.dataset.day = String(i);
    btn.dataset.accent = accent;
    btn.style.setProperty('--i', String(i));
    btn.setAttribute('aria-label', `Окошко ${i}`);

    const tgBadge = dayObj.sentToTg
      ? `<span class="win-tg-dot" title="В Telegram">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m22 2-7 20-4-9-9-4Z"/></svg>
        </span>`
      : '';

    const photoHtml = hasPhoto
      ? `<img class="win-photo" src="${dayObj.photos[0]}" alt="" loading="lazy" />`
      : '';

    if (state.mode === 'edit') {
      btn.innerHTML = `
        <div class="win-frame">
          ${photoHtml}
          ${!hasPhoto ? `<div class="win-plus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></div>` : ''}
        </div>
        <span class="win-num">${i}</span>
        ${tgBadge}
        <div class="win-sill"></div>
      `;
    } else if (status === 'opened') {
      btn.innerHTML = `
        <div class="win-frame">${photoHtml}</div>
        <div class="shutter-pair">
          <div class="shutter left"></div>
          <div class="shutter right"></div>
        </div>
        <span class="win-num">${i}</span>
        ${tgBadge}
        <div class="win-sill"></div>
      `;
    } else if (status === 'ready') {
      btn.innerHTML = `
        <div class="win-frame">
          ${photoHtml}
          <div class="win-inner-glow"></div>
        </div>
        <div class="shutter-pair">
          <div class="shutter left"></div>
          <div class="shutter right"></div>
        </div>
        ${bowSvg(i)}
        <span class="win-num">${i}</span>
        <span class="win-spark"></span>
        <div class="win-sill"></div>
      `;
    } else if (status === 'locked') {
      btn.innerHTML = `
        <div class="win-frame"></div>
        <div class="shutter-pair">
          <div class="shutter left"></div>
          <div class="shutter right"></div>
        </div>
        ${bowSvg(i)}
        <span class="win-num">${i}</span>
        <span class="win-lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
        <div class="win-sill"></div>
      `;
    } else {
      btn.innerHTML = `
        <div class="win-frame">
          <div class="win-plus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></div>
        </div>
        <span class="win-num">${i}</span>
        <div class="win-sill"></div>
      `;
    }

    btn.addEventListener('click', () => onWindowClick(i, btn));

    // Drag & drop directly onto any window in Edit mode
    btn.addEventListener('dragover', (e) => {
      if (state.mode !== 'edit') return;
      e.preventDefault();
      btn.classList.add('drag-over');
    });
    btn.addEventListener('dragleave', () => btn.classList.remove('drag-over'));
    btn.addEventListener('drop', async (e) => {
      if (state.mode !== 'edit') return;
      e.preventDefault();
      btn.classList.remove('drag-over');
      const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      await addFilesToDay(i, files);
      renderHouse();
      toast(`Фото добавлено в окошко ${i}`);
    });

    return btn;
  }

  function renderHouse() {
    const attic = $('#windows-attic');
    const main = $('#windows-grid');
    attic.innerHTML = '';
    main.innerHTML = '';

    // Top attic floor: Days 13 & 14
    attic.appendChild(createWindowElement(13));
    attic.appendChild(createWindowElement(14));

    // Main 3 rows × 4 windows: Days 1–12
    for (let i = 1; i <= 12; i++) {
      main.appendChild(createWindowElement(i));
    }
  }

  async function addFilesToDay(dayNum, files) {
    const dayObj = ensureDayObj(dayNum);
    for (const file of files) {
      dayObj.photos.push(await Storage.readAndCompressImage(file));
    }
    await saveDays();
  }

  /* ---------------------------------------------------------
     OPENING A HOUSE WINDOW (3D SHUTTERS -> PHOTO -> TG SPOILER)
     --------------------------------------------------------- */
  async function onWindowClick(dayNum, el) {
    if (state.mode === 'edit') {
      openEditModal(dayNum);
      return;
    }

    const status = getDayStatus(dayNum);
    if (status === 'locked') {
      Fx.playLocked();
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
      toast(Data.formatRemainingShort(getDayUnlockTime(dayNum) - Date.now()));
      return;
    }
    if (status === 'empty') {
      setMode('edit');
      openEditModal(dayNum);
      return;
    }
    if (status === 'opened') {
      openPhotoModal(dayNum);
      return;
    }

    // READY: animate bow untying & 3D shutters swinging open RIGHT ON THE HOUSE!
    if (el.classList.contains('opening')) return;
    el.classList.add('opening');

    const r = el.getBoundingClientRect();
    Fx.playUnwrap();
    setTimeout(() => {
      Fx.burst(r.left + r.width / 2, r.top + r.height / 2);
    }, 200);

    const dayObj = ensureDayObj(dayNum);
    dayObj.opened = true;
    dayObj.openedAt = new Date().toISOString();
    await saveDays();

    // After shutters open & photo lights up inside the window, lift photo into clean full view
    setTimeout(() => {
      renderHouse();
      openPhotoModal(dayNum, true);
    }, 760);
  }

  function openPhotoModal(dayNum, triggerDelayedTg = false) {
    const dayObj = ensureDayObj(dayNum);
    if (!dayObj.photos.length) return;

    cancelDelayedTgSend();
    state.activeDay = dayNum;
    state.activePhotoIdx = 0;
    state.revealSpoilerOn = false;

    $('#unwrap-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    $('#reveal-badge').textContent = String(dayNum);
    const noteEl = $('#reveal-note');
    if (dayObj.note?.trim()) {
      noteEl.textContent = dayObj.note.trim();
      noteEl.classList.remove('hidden');
    } else {
      noteEl.classList.add('hidden');
    }

    renderRevealPhoto();
    updateRevealTgBtn(dayObj);
    updateUnwrapNavArrows();

    if (triggerDelayedTg && state.tgConfig.autoSend && dayObj.spoilerDefault !== false && !dayObj.sentToTg) {
      setSendFlow('waiting', 'Открыто на сайте ✓ · отправляю под спойлер в Telegram…');
      delayedTgTimer = setTimeout(async () => {
        delayedTgTimer = null;
        if (state.activeDay !== dayNum) return;
        setSendFlow('sending', 'Отправка под спойлер…');
        await sendDayToTelegram(dayNum);
      }, 1650);
    } else if (dayObj.sentToTg) {
      setSendFlow('done', 'Отправлено в Telegram под спойлер ✓');
    } else {
      setSendFlow('hidden');
    }
  }

  function closePhotoModal() {
    cancelDelayedTgSend();
    setSendFlow('hidden');
    $('#unwrap-modal').classList.add('hidden');
    document.body.style.overflow = '';
    if (revealShimmerCtrl) {
      revealShimmerCtrl.stop();
      revealShimmerCtrl = null;
    }
    state.activeDay = null;
    renderHouse();
  }

  function renderRevealPhoto() {
    const dayObj = ensureDayObj(state.activeDay);
    const photos = dayObj.photos || [];
    state.activePhotoIdx = Math.max(0, Math.min(state.activePhotoIdx, photos.length - 1));
    $('#reveal-img').src = photos[state.activePhotoIdx] || '';

    const multi = photos.length > 1;
    $('#reveal-photo-counter').classList.toggle('hidden', !multi);
    $('#reveal-photo-prev').classList.toggle('hidden', !multi);
    $('#reveal-photo-next').classList.toggle('hidden', !multi);
    if (multi) $('#reveal-photo-counter').textContent = `${state.activePhotoIdx + 1} / ${photos.length}`;
    applyRevealSpoiler();
  }

  function applyRevealSpoiler() {
    $('#polaroid-media').classList.toggle('is-spoiler', state.revealSpoilerOn);
    const canvas = $('#reveal-spoiler-canvas');
    canvas.classList.toggle('hidden', !state.revealSpoilerOn);
    if (state.revealSpoilerOn) {
      if (!revealShimmerCtrl) revealShimmerCtrl = Fx.attachSpoilerShimmer(canvas);
      requestAnimationFrame(() => revealShimmerCtrl.resize());
    }
  }

  function updateRevealTgBtn(dayObj) {
    $('#reveal-send-tg-text').textContent = dayObj.sentToTg ? 'Отправить ещё раз' : 'В Telegram';
  }

  function getOpenedDays() {
    const arr = [];
    for (let i = 1; i <= 14; i++) {
      if (getDayStatus(i) === 'opened') arr.push(i);
    }
    return arr;
  }

  function updateUnwrapNavArrows() {
    const list = getOpenedDays();
    const idx = list.indexOf(state.activeDay);
    $('#unwrap-prev').disabled = idx <= 0;
    $('#unwrap-next').disabled = idx < 0 || idx >= list.length - 1;
  }

  function navigateUnwrap(delta) {
    const list = getOpenedDays();
    const next = list[list.indexOf(state.activeDay) + delta];
    if (next) openPhotoModal(next, false);
  }

  /* ---------------------------------------------------------
     EDITOR MODAL (GIRLFRIEND MODE)
     --------------------------------------------------------- */
  function openEditModal(dayNum) {
    const orig = ensureDayObj(dayNum);
    state.activeDay = dayNum;
    state.editDraft = { ...orig, photos: [...(orig.photos || [])] };
    $('#edit-date-label').textContent = Data.formatDayLong(getDayDate(dayNum));
    $('#edit-heading').textContent = `Окошко ${dayNum}`;
    $('#edit-note').value = state.editDraft.note || '';
    $('#edit-spoiler-default').checked = state.editDraft.spoilerDefault !== false;
    $$('#edit-palette .swatch').forEach((s) => s.classList.toggle('active', s.dataset.accent === (state.editDraft.accent || 'wine')));
    renderEditThumbs();
    $('#edit-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeEditModal() {
    $('#edit-modal').classList.add('hidden');
    document.body.style.overflow = '';
    state.editDraft = null;
  }

  function renderEditThumbs() {
    const grid = $('#edit-thumbs');
    grid.innerHTML = '';
    (state.editDraft?.photos || []).forEach((src, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'thumb-item';
      wrap.innerHTML = `<img src="${src}" alt="" /><button type="button" class="thumb-remove">×</button>`;
      wrap.querySelector('.thumb-remove').addEventListener('click', () => {
        state.editDraft.photos.splice(i, 1);
        renderEditThumbs();
      });
      grid.appendChild(wrap);
    });
  }

  async function saveEditDraft() {
    if (!state.editDraft) return;
    const dayNum = state.editDraft.day;
    const existing = ensureDayObj(dayNum);
    existing.note = $('#edit-note').value.trim();
    existing.spoilerDefault = $('#edit-spoiler-default').checked;
    existing.accent = state.editDraft.accent;
    existing.photos = state.editDraft.photos;
    await saveDays();
    closeEditModal();
    renderHouse();
    toast(`Окошко ${dayNum} сохранено`);
  }

  /* ---------------------------------------------------------
     TELEGRAM SPOILER SEND & CHAT PREVIEW
     --------------------------------------------------------- */
  async function sendDayToTelegram(dayNum) {
    const dayObj = ensureDayObj(dayNum);
    if (!dayObj.photos?.length) return;
    const spoiler = dayObj.spoilerDefault !== false;
    const caption = dayObj.note?.trim() ? `День ${dayNum}\n\n${dayObj.note.trim()}` : `День ${dayNum}`;

    try {
      let mode = 'sim';
      if (state.tgConfig.liveEnabled && state.tgConfig.token && state.tgConfig.chatId) {
        await Tg.sendLiveToTelegram({ ...dayObj, title: `День ${dayNum}` }, {
          ...state.tgConfig,
          captionTemplate: dayObj.note?.trim() ? 'День {day}\n\n{note}' : 'День {day}'
        });
        mode = 'live';
      }

      const now = new Date();
      state.tgLog.push({
        id: `msg-${Date.now()}-${dayNum}`,
        day: dayNum,
        caption,
        photo: dayObj.photos[0],
        photoCount: dayObj.photos.length,
        spoiler,
        mode,
        time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      });
      dayObj.sentToTg = true;
      await Promise.all([saveDays(), saveTgLog()]);

      Fx.playSendTg();
      applyChrome();
      if (state.activeDay === dayNum) {
        updateRevealTgBtn(dayObj);
        setSendFlow('done', mode === 'live'
          ? 'Отправлено в Telegram под спойлер ✓'
          : 'Отправлено в чат бота под спойлер ✓');
      }
      renderHouse();
      renderTgMessages();
      toast(`День ${dayNum} → ${mode === 'live' ? 'Telegram' : 'превью бота'} ✓`);
    } catch (err) {
      setSendFlow('hidden');
      toast(`Telegram: ${err.message}`);
    }
  }

  function clearSpoilerControllers() {
    state.spoilerControllers.forEach((c) => c.stop());
    state.spoilerControllers = [];
  }

  function renderTgMessages() {
    clearSpoilerControllers();
    const box = $('#tg-messages');
    box.innerHTML = '';
    if (!state.tgLog.length) {
      box.innerHTML = `<div class="tg-empty">Пока пусто. Открой любое окошко — фото прилетит сюда под спойлером.</div>`;
      return;
    }
    state.tgLog.forEach((msg) => {
      const el = document.createElement('div');
      el.className = 'tg-msg';
      el.innerHTML = `
        <div class="tg-msg-media ${msg.spoiler ? 'spoilered' : ''}">
          <img src="${msg.photo}" alt="" />
          ${msg.spoiler ? `<canvas class="tg-spoiler-overlay"></canvas><span class="tg-spoiler-badge">Спойлер</span>` : ''}
        </div>
        <div class="tg-msg-caption">${escapeHtml(msg.caption).replace(/\n/g, '<br>')}</div>
        <div class="tg-msg-meta"><span>${msg.mode === 'live' ? 'Telegram API ✓' : 'Превью'}</span><span>${msg.time || ''}</span></div>
      `;
      if (msg.spoiler) {
        const media = el.querySelector('.tg-msg-media');
        const canvas = el.querySelector('.tg-spoiler-overlay');
        const badge = el.querySelector('.tg-spoiler-badge');
        state.spoilerControllers.push(Fx.attachSpoilerShimmer(canvas));
        media.addEventListener('click', () => {
          const hide = media.classList.toggle('spoilered');
          canvas.classList.toggle('hidden', !hide);
          badge.classList.toggle('hidden', !hide);
        });
      }
      box.appendChild(el);
    });
    box.scrollTop = box.scrollHeight;
  }

  function openTgModal() {
    $('#tg-live-enabled').checked = !!state.tgConfig.liveEnabled;
    $('#tg-auto-send').checked = state.tgConfig.autoSend !== false;
    $('#tg-token').value = state.tgConfig.token || '';
    $('#tg-chat-id').value = state.tgConfig.chatId || '';
    $('#tg-bot-sub').textContent = state.tgConfig.liveEnabled ? 'реальный Bot API · has_spoiler=true' : 'симуляция · has_spoiler=true';
    $('#tg-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderTgMessages();
  }

  function closeTgModal() {
    $('#tg-modal').classList.add('hidden');
    document.body.style.overflow = '';
    clearSpoilerControllers();
  }

  function openSettingsModal() {
    $('#set-title').value = state.settings.title || 'Новогодний адвент';
    $('#set-start-date').value = state.settings.startDate;
    $('#set-snow').checked = state.settings.snow !== false;
    $('#settings-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeSettingsModal() {
    $('#settings-modal').classList.add('hidden');
    document.body.style.overflow = '';
  }

  function setMode(mode) {
    state.mode = mode;
    applyChrome();
    renderHouse();
  }

  function bindEvents() {
    $('#brand-reset').addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $$('.mode-btn').forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));

    $('#toggle-sound').addEventListener('click', async () => {
      state.settings.sound = !state.settings.sound;
      applyChrome();
      await saveSettings();
    });

    $('#toggle-demo-unlock').addEventListener('click', async () => {
      state.settings.demoUnlockAll = !state.settings.demoUnlockAll;
      applyChrome();
      renderHouse();
      await saveSettings();
    });

    $('#btn-reset-opened').addEventListener('click', async () => {
      Object.values(state.days).forEach((d) => { d.opened = false; d.openedAt = null; });
      await saveDays();
      renderHouse();
      toast('Все ставни закрыты');
    });

    $('#cycle-timer-target').addEventListener('click', async () => {
      state.settings.timerTarget = state.settings.timerTarget === 'newyear' ? 'next' : 'newyear';
      await saveSettings();
      updateCountdown();
    });

    $('#unwrap-close').addEventListener('click', closePhotoModal);
    $('#unwrap-prev').addEventListener('click', () => navigateUnwrap(-1));
    $('#unwrap-next').addEventListener('click', () => navigateUnwrap(1));
    $('#reveal-photo-prev').addEventListener('click', () => { state.activePhotoIdx--; renderRevealPhoto(); });
    $('#reveal-photo-next').addEventListener('click', () => { state.activePhotoIdx++; renderRevealPhoto(); });
    $('#reveal-toggle-spoiler').addEventListener('click', () => { state.revealSpoilerOn = !state.revealSpoilerOn; applyRevealSpoiler(); });
    $('#reveal-spoiler-canvas').addEventListener('click', () => { state.revealSpoilerOn = false; applyRevealSpoiler(); });
    $('#reveal-send-tg').addEventListener('click', () => {
      if (!state.activeDay) return;
      cancelDelayedTgSend();
      setSendFlow('sending', 'Отправка под спойлер…');
      sendDayToTelegram(state.activeDay);
    });
    $('#reveal-open-tg-chat').addEventListener('click', () => {
      closePhotoModal();
      openTgModal();
    });
    $('#reveal-download').addEventListener('click', () => {
      const src = ensureDayObj(state.activeDay).photos[state.activePhotoIdx];
      if (!src) return;
      const a = document.createElement('a');
      a.href = src;
      a.download = `day-${state.activeDay}.${src.startsWith('data:image/svg+xml') ? 'svg' : 'jpg'}`;
      a.click();
    });

    // Edit Modal
    $('#edit-close').addEventListener('click', closeEditModal);
    $('#edit-save').addEventListener('click', saveEditDraft);
    const dropzone = $('#edit-dropzone');
    const fileInput = $('#edit-file-input');
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      for (const f of Array.from(e.dataTransfer?.files || []).filter((x) => x.type.startsWith('image/'))) {
        state.editDraft.photos.push(await Storage.readAndCompressImage(f));
      }
      renderEditThumbs();
    });
    fileInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []).filter((x) => x.type.startsWith('image/'));
      e.target.value = '';
      for (const f of files) state.editDraft.photos.push(await Storage.readAndCompressImage(f));
      renderEditThumbs();
    });
    $$('#edit-palette .swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        state.editDraft.accent = sw.dataset.accent;
        $$('#edit-palette .swatch').forEach((x) => x.classList.toggle('active', x === sw));
      });
    });
    $('#edit-clear-day').addEventListener('click', async () => {
      if (!state.editDraft) return;
      delete state.days[state.editDraft.day];
      await saveDays();
      closeEditModal();
      renderHouse();
      toast('Очищено');
    });
    $('#edit-preview-as-him').addEventListener('click', async () => {
      if (!state.editDraft) return;
      const num = state.editDraft.day;
      await saveEditDraft();
      if (!ensureDayObj(num).photos.length) { toast('Добавь фото'); return; }
      setMode('open');
      openPhotoModal(num, false);
    });

    // Telegram Modal
    $('#open-tg-modal').addEventListener('click', openTgModal);
    $('#tg-close').addEventListener('click', closeTgModal);
    $('#tg-clear-log').addEventListener('click', async () => {
      state.tgLog = [];
      await saveTgLog();
      applyChrome();
      renderTgMessages();
    });
    $('#tg-save-config').addEventListener('click', async () => {
      state.tgConfig.liveEnabled = $('#tg-live-enabled').checked;
      state.tgConfig.autoSend = $('#tg-auto-send').checked;
      state.tgConfig.token = $('#tg-token').value.trim();
      state.tgConfig.chatId = $('#tg-chat-id').value.trim();
      await saveTgConfig();
      applyChrome();
      $('#tg-bot-sub').textContent = state.tgConfig.liveEnabled ? 'реальный Bot API · has_spoiler=true' : 'симуляция · has_spoiler=true';
      toast('Сохранено');
    });

    // Settings Modal
    $('#open-settings-modal').addEventListener('click', openSettingsModal);
    $('#settings-close').addEventListener('click', closeSettingsModal);
    $('#preset-live').addEventListener('click', () => { $('#set-start-date').value = Data.formatDateISO(Data.addDays(new Date(), -4)); });
    $('#preset-ny').addEventListener('click', () => { $('#set-start-date').value = `${new Date().getFullYear()}-12-18`; });
    $('#settings-save').addEventListener('click', async () => {
      state.settings.title = $('#set-title').value.trim() || 'Новогодний адвент';
      state.settings.startDate = $('#set-start-date').value || state.settings.startDate;
      state.settings.snow = $('#set-snow').checked;
      await saveSettings();
      applyChrome();
      renderHouse();
      updateCountdown();
      closeSettingsModal();
    });
    $('#settings-reset-demo').addEventListener('click', async () => {
      state.settings = { ...Data.createDefaultSettings(), title: 'Новогодний адвент' };
      state.days = Data.createDemoDays();
      Object.values(state.days).forEach((d) => { d.note = ''; d.accent = 'wine'; });
      state.tgLog = [];
      await Promise.all([saveSettings(), saveDays(), saveTgLog()]);
      applyChrome();
      renderHouse();
      updateCountdown();
      closeSettingsModal();
      toast('Сброшено');
    });

    ['unwrap-modal', 'edit-modal', 'tg-modal', 'settings-modal'].forEach((id) => {
      const el = $('#' + id);
      el.addEventListener('click', (e) => {
        if (e.target !== el) return;
        if (id === 'unwrap-modal') closePhotoModal();
        if (id === 'edit-modal') closeEditModal();
        if (id === 'tg-modal') closeTgModal();
        if (id === 'settings-modal') closeSettingsModal();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#unwrap-modal').classList.contains('hidden')) closePhotoModal();
        else if (!$('#edit-modal').classList.contains('hidden')) closeEditModal();
        else if (!$('#tg-modal').classList.contains('hidden')) closeTgModal();
        else if (!$('#settings-modal').classList.contains('hidden')) closeSettingsModal();
      } else if (!$('#unwrap-modal').classList.contains('hidden')) {
        if (e.key === 'ArrowLeft') navigateUnwrap(-1);
        if (e.key === 'ArrowRight') navigateUnwrap(1);
      }
    });
  }

  async function init() {
    await loadAll();
    Fx.initAmbient($('#ambient-canvas'));
    Fx.initFx($('#fx-canvas'));
    bindEvents();
    applyChrome();
    renderHouse();
    updateCountdown();
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(updateCountdown, 1000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
