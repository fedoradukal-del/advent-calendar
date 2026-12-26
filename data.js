/* =========================================================
   DATA, DEMO ARTWORK & RUSSIAN DATE HELPERS
   ========================================================= */
window.AdventData = (() => {
  const MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];
  const MONTHS_SHORT = [
    'янв', 'фев', 'мар', 'апр', 'мая', 'июн',
    'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'
  ];

  function pluralRu(n, one, few, many) {
    const abs = Math.abs(Math.floor(n)) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateISO(str) {
    if (!str) return new Date();
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  }

  function addDays(date, days) {
    const d = new Date(date.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function formatDayLong(date) {
    return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;
  }

  function formatDayShort(date) {
    return MONTHS_SHORT[date.getMonth()];
  }

  function formatRemainingShort(ms) {
    if (ms <= 0) return 'Уже доступно';
    const totalSec = Math.floor(ms / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    if (d > 0) return `Через ${d} ${pluralRu(d, 'день', 'дня', 'дней')} ${h} ч`;
    if (h > 0) return `Через ${h} ч ${m} мин`;
    return `Через ${Math.max(1, m)} мин`;
  }

  /* Aesthetic SVG scene generator so demo cards look rich even offline */
  function makeArtDataUri({ bg1, bg2, glow, accent, label, sub, motif }) {
    const motifs = {
      coffee: `
        <circle cx="400" cy="490" r="150" fill="rgba(255,220,185,0.12)"/>
        <rect x="305" y="420" width="190" height="175" rx="34" fill="#f7ece0" opacity="0.95"/>
        <path d="M495 452h34c34 0 34 90 0 90h-34" fill="none" stroke="#f7ece0" stroke-width="22" stroke-linecap="round"/>
        <ellipse cx="400" cy="422" rx="95" ry="22" fill="#4f2c1f"/>
        <ellipse cx="400" cy="422" rx="76" ry="15" fill="#7c4732"/>
        <path d="M370 368c-16-30 16-42 0-72M406 364c-16-32 16-44 0-78M440 374c-14-24 14-36 0-60" stroke="#ffe8cf" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.65"/>
        <ellipse cx="400" cy="612" rx="145" ry="22" fill="rgba(0,0,0,0.22)"/>`,
      moon: `
        <circle cx="400" cy="360" r="150" fill="${glow}" opacity="0.32"/>
        <circle cx="400" cy="360" r="98" fill="#fcecd7"/>
        <circle cx="438" cy="336" r="88" fill="${bg1}"/>
        <path d="M0 640 Q210 530 410 610 T800 580 L800 1000 L0 1000 Z" fill="rgba(16,12,26,0.55)"/>
        <path d="M0 710 Q280 620 530 680 T800 660 L800 1000 L0 1000 Z" fill="rgba(10,7,18,0.78)"/>`,
      lights: `
        <path d="M0 240 Q220 350 420 265 T800 280" fill="none" stroke="rgba(255,240,210,0.5)" stroke-width="4"/>
        <path d="M0 370 Q240 490 500 390 T800 410" fill="none" stroke="rgba(255,240,210,0.4)" stroke-width="3.5"/>
        ${[90, 210, 330, 460, 580, 700].map((x, i) => `
          <circle cx="${x}" cy="${i % 2 === 0 ? 295 : 265}" r="42" fill="${glow}" opacity="0.32"/>
          <circle cx="${x}" cy="${i % 2 === 0 ? 295 : 265}" r="14" fill="#fff4df"/>
        `).join('')}
        ${[130, 290, 470, 650].map((x, i) => `
          <circle cx="${x}" cy="${i % 2 === 0 ? 430 : 405}" r="50" fill="${accent}" opacity="0.28"/>
          <circle cx="${x}" cy="${i % 2 === 0 ? 430 : 405}" r="16" fill="#ffebd6"/>
        `).join('')}`,
      letter: `
        <rect x="190" y="320" width="420" height="290" rx="26" fill="#f7ece1" opacity="0.96"/>
        <path d="M196 332 L400 488 L604 332" fill="none" stroke="#d9b9a3" stroke-width="7" stroke-linejoin="round"/>
        <circle cx="400" cy="482" r="46" fill="${accent}"/>
        <path d="M400 502 C382 487 372 477 372 465 C372 456 379 450 387 450 C393 450 398 454 400 458 C402 454 407 450 413 450 C421 450 428 456 428 465 C428 477 418 487 400 502Z" fill="#fceee4"/>`,
      champagne: `
        <g transform="translate(305 320) rotate(-14)">
          <path d="M20 0 H100 L90 155 Q60 190 30 155 Z" fill="rgba(255,244,225,0.22)" stroke="#f9e6cb" stroke-width="5"/>
          <path d="M28 70 H92 L87 148 Q60 176 33 148 Z" fill="${glow}" opacity="0.82"/>
          <line x1="60" y1="180" x2="60" y2="290" stroke="#f9e6cb" stroke-width="7"/>
          <ellipse cx="60" cy="292" rx="38" ry="10" fill="#f9e6cb"/>
        </g>
        <g transform="translate(390 305) rotate(14)">
          <path d="M20 0 H100 L90 155 Q60 190 30 155 Z" fill="rgba(255,244,225,0.22)" stroke="#f9e6cb" stroke-width="5"/>
          <path d="M28 65 H92 L87 148 Q60 176 33 148 Z" fill="${accent}" opacity="0.78"/>
          <line x1="60" y1="180" x2="60" y2="290" stroke="#f9e6cb" stroke-width="7"/>
          <ellipse cx="60" cy="292" rx="38" ry="10" fill="#f9e6cb"/>
        </g>
        <circle cx="402" cy="250" r="10" fill="#fff5df"/>
        <circle cx="378" cy="222" r="7" fill="#fff5df" opacity="0.8"/>
        <circle cx="428" cy="212" r="8" fill="#fff5df" opacity="0.85"/>`,
      snow: `
        <path d="M0 640 L190 420 L355 590 L520 380 L800 660 L800 1000 L0 1000 Z" fill="rgba(24,36,52,0.58)"/>
        <path d="M160 660 L260 470 L360 660 Z" fill="rgba(255,245,235,0.12)"/>
        <path d="M460 720 L570 480 L680 720 Z" fill="rgba(255,245,235,0.16)"/>
        <rect x="330" y="610" width="140" height="90" rx="8" fill="#2a1d28"/>
        <path d="M306 620 L400 545 L494 620 Z" fill="#f4eae2"/>
        <rect x="380" y="638" width="40" height="36" rx="5" fill="#ffd28a"/>
        <circle cx="400" cy="656" r="56" fill="#ffd28a" opacity="0.22"/>`,
      heart: `
        <circle cx="400" cy="440" r="170" fill="${glow}" opacity="0.26"/>
        <path d="M400 568 C295 492 225 430 225 352 C225 292 272 248 328 248 C363 248 389 266 400 288 C411 266 437 248 472 248 C528 248 575 292 575 352 C575 430 505 492 400 568Z" fill="${accent}" opacity="0.9"/>
        <path d="M400 536 C320 476 266 424 266 362 C266 318 300 286 340 286 C368 286 389 302 400 322" fill="none" stroke="rgba(255,245,238,0.45)" stroke-width="10" stroke-linecap="round"/>`,
      cinema: `
        <rect x="170" y="340" width="460" height="240" rx="24" fill="#f5e6d3" transform="rotate(-5 400 460)"/>
        <rect x="195" y="365" width="410" height="190" rx="16" fill="none" stroke="#b97b62" stroke-width="4" stroke-dasharray="10 8" transform="rotate(-5 400 460)"/>
        <circle cx="176" cy="460" r="24" fill="${bg1}" transform="rotate(-5 400 460)"/>
        <circle cx="624" cy="460" r="24" fill="${bg1}" transform="rotate(-5 400 460)"/>
        <text x="400" y="452" text-anchor="middle" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#3a1e24" transform="rotate(-5 400 460)">КИНО НА ДВОИХ</text>
        <text x="400" y="496" text-anchor="middle" font-family="sans-serif" font-size="22" letter-spacing="6" fill="#7c4743" transform="rotate(-5 400 460)">РЯД 7 · МЕСТА 8–9</text>`
    };

    const stars = Array.from({ length: 28 }, (_, i) => {
      const x = ((i * 197) % 760) + 20;
      const y = ((i * 131) % 520) + 25;
      const r = (i % 3) + 1.4;
      const op = 0.25 + ((i * 17) % 55) / 100;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff7ec" opacity="${op.toFixed(2)}"/>`;
    }).join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <radialGradient id="rg" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stop-color="${glow}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${bg1}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="1000" fill="url(#g)"/>
      <rect width="800" height="1000" fill="url(#rg)"/>
      ${stars}
      ${motifs[motif] || motifs.heart}
      <text x="400" y="838" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="42" fill="#fbf2e9" opacity="0.96">${label}</text>
      <text x="400" y="886" text-anchor="middle" font-family="sans-serif" font-size="22" letter-spacing="4" fill="#f7dfd0" opacity="0.72">${sub}</text>
    </svg>`;

    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function createDefaultSettings() {
    const start = addDays(new Date(), -4);
    return {
      title: 'Наш Адвент',
      couple: 'Аня & Макс',
      subtitle: '14 дней тёплых кадров и сюрпризов. Она добавляет фото с телефона, он открывает с любого устройства — и каждый день в момент открытия улетает под спойлер в Telegram.',
      totalDays: 14,
      startDate: formatDateISO(start),
      theme: 'velvet',
      snow: true,
      sound: true,
      demoUnlockAll: false,
      timerTarget: 'next'
    };
  }

  function createDefaultTgConfig() {
    return {
      liveEnabled: false,
      autoSend: true,
      token: '',
      chatId: '',
      captionTemplate: 'День {day} · {title}\n\n{note}'
    };
  }

  function createDemoDays() {
    const presets = [
      {
        day: 1,
        title: 'Утренний кофе в постель',
        note: 'Помнишь, как ты впервые сделал мне латте с корицей, когда за окном ещё было темно? С этого утра начался наш декабрь.',
        hint: 'Пахнет корицей и сонной улыбкой',
        accent: 'gold',
        sticker: '☕',
        opened: true,
        sentToTg: true,
        art: { bg1: '#2e1d20', bg2: '#5c332d', glow: '#f3b778', accent: '#d99a62', label: 'Тёплое утро', sub: 'ДЕМО-КАДР · ДЕНЬ 1', motif: 'coffee' }
      },
      {
        day: 2,
        title: 'Прогулка под гирляндами',
        note: 'Мы заблудились в маленьких переулках и нашли самую красивую арку с тёплыми огоньками. Держу ту секунду в сердце.',
        hint: 'Тысяча тёплых огоньков над головой',
        accent: 'rose',
        sticker: '✨',
        opened: true,
        sentToTg: true,
        art: { bg1: '#1d162c', bg2: '#4d2740', glow: '#f8be86', accent: '#e3879c', label: 'Огни декабря', sub: 'ДЕМО-КАДР · ДЕНЬ 2', motif: 'lights' }
      },
      {
        day: 3,
        title: 'Билеты на вечернее кино',
        note: 'Наш любимый последний ряд, огромный попкорн и спор, кто уснёт раньше. Выиграла, конечно, я.',
        hint: 'Два места рядом в темноте',
        accent: 'wine',
        sticker: '🎬',
        opened: false,
        sentToTg: false,
        art: { bg1: '#2c1322', bg2: '#592338', glow: '#e8958f', accent: '#b8506c', label: 'Сеанс в 21:40', sub: 'ДЕМО-КАДР · ДЕНЬ 3', motif: 'cinema' }
      },
      {
        day: 4,
        title: 'Записка на холодильнике',
        note: 'Спрятала здесь три вещи, за которые я обожаю тебя сильнее всего: твой смех, спокойствие рядом с тобой и то, как ты всегда греешь мне руки.',
        hint: 'Запечатано маленьким сердцем',
        accent: 'rose',
        sticker: '💌',
        opened: false,
        sentToTg: false,
        art: { bg1: '#351b2b', bg2: '#6b3648', glow: '#f5b6bc', accent: '#c95e74', label: 'Письмо для тебя', sub: 'ДЕМО-КАДР · ДЕНЬ 4', motif: 'letter' }
      },
      {
        day: 5,
        title: 'Луна над крышами',
        note: 'В тот вечер мы полчаса сидели на балконе в пледе, смотрели на тонкий месяц и строили планы на следующий год.',
        hint: 'Высоко-высоко над городом',
        accent: 'ice',
        sticker: '🌙',
        opened: false,
        sentToTg: false,
        art: { bg1: '#10182b', bg2: '#25395b', glow: '#b8d7f5', accent: '#79a8d1', label: 'Ночной разговор', sub: 'ДЕМО-КАДР · ДЕНЬ 5', motif: 'moon' }
      },
      {
        day: 6,
        title: 'Домик в заснеженном лесу',
        note: 'Маленькая мечта на наши каникулы: уехать туда, где трещит камин, скрипит снег под ногами и нет никаких будильников.',
        hint: 'Там, где снег до самых окон',
        accent: 'pine',
        sticker: '❄️',
        opened: false,
        sentToTg: false,
        art: { bg1: '#14292a', bg2: '#2b4f4a', glow: '#a9e2cf', accent: '#68a692', label: 'Наша мечта', sub: 'ДЕМО-КАДР · ДЕНЬ 6', motif: 'snow' }
      },
      {
        day: 7,
        title: 'За нас двоих',
        note: 'Сегодня особенный день: открывай этот конверт вечером, потому что я приготовила маленький тост и один сюрприз вживую.',
        hint: 'Пузырьки шампанского и искры',
        accent: 'gold',
        sticker: '🥂',
        opened: false,
        sentToTg: false,
        art: { bg1: '#231926', bg2: '#563e2c', glow: '#f5ce8d', accent: '#dfb172', label: 'Тост за нас', sub: 'ДЕМО-КАДР · ДЕНЬ 7', motif: 'champagne' }
      },
      {
        day: 8,
        title: 'Самое главное признание',
        note: 'Спасибо, что делаешь даже обычную среду похожей на праздник. Люблю тебя до луны и обратно.',
        hint: 'Здесь спрятано кое-что очень нежное',
        accent: 'wine',
        sticker: '❤️',
        opened: false,
        sentToTg: false,
        art: { bg1: '#291220', bg2: '#632844', glow: '#f59cb4', accent: '#d96c8c', label: 'Ты — мой дом', sub: 'ДЕМО-КАДР · ДЕНЬ 8', motif: 'heart' }
      },
      {
        day: 9,
        title: 'Вечер свечей и музыки',
        note: 'Добавь сюда своё фото или оставь это послание: включим наш плейлист и никуда не будем спешить.',
        hint: 'Немного джаза и тёплого воска',
        accent: 'gold',
        sticker: '🕯️',
        opened: false,
        sentToTg: false,
        art: { bg1: '#2b1e1b', bg2: '#5a3a2f', glow: '#f8cb8a', accent: '#d99e64', label: 'Только мы', sub: 'ДЕМО-КАДР · ДЕНЬ 9', motif: 'lights' }
      }
    ];

    const map = {};
    for (const p of presets) {
      if (p.day > 7) continue;
      map[p.day] = {
        day: p.day,
        title: p.title,
        note: p.note,
        hint: p.hint,
        accent: p.accent,
        sticker: p.sticker,
        spoilerDefault: true,
        opened: p.opened,
        openedAt: p.opened ? new Date().toISOString() : null,
        sentToTg: p.sentToTg,
        photos: [makeArtDataUri(p.art)]
      };
    }
    return map;
  }

  return {
    pluralRu,
    formatDateISO,
    parseDateISO,
    addDays,
    formatDayLong,
    formatDayShort,
    formatRemainingShort,
    createDefaultSettings,
    createDefaultTgConfig,
    createDemoDays
  };
})();
