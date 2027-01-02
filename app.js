/* Blink: the island and its pages. */
  const root = document.documentElement;
  const stage = document.getElementById('stage');
  const pill = document.getElementById('pill');
  let pillRectCache = null;
  const getPillRect = () => pillRectCache || (pillRectCache = pill.getBoundingClientRect());
  const dropPillRect = () => { pillRectCache = null; };
  // المساحة الحقيقية للجزيرة (ولو بتكبر دلوقتي: مساحتها وهي مفتوحة)
  const appPillRect = () => {
    const r = pill.getBoundingClientRect();
    if (current !== 'ctrl') return r;
    const k = (r.width / pill.offsetWidth) || 1;
    const w = Math.max(r.width, 600 * k), h = Math.max(r.height, 240 * k), x = r.left + r.width / 2 - w / 2;
    return { left: x, right: x + w, top: r.top, bottom: r.top + h };
  };
  pill.addEventListener('transitionend', dropPillRect);
  pill.addEventListener('animationend', dropPillRect);
  window.addEventListener('resize', dropPillRect);
  const sidet = document.getElementById('sidet');
  const setwin = document.getElementById('setwin');
  const pnav = document.getElementById('pnav');
  const eyeEls = [...document.querySelectorAll('#v-eyes > .eyes .eye')];
  const views = { idle: 'v-eyes', happy: 'v-happy', hello: 'v-hello', music: 'v-music', charge: 'v-charge', notif: 'v-notif', info: 'v-info', ctrl: 'v-ctrl' };
  const INTERRUPT = ['hello', 'happy', 'music', 'charge', 'notif', 'info'];
  const HELLO_EVERY = 120000;
  const IDLE_H = 34;
  const APP_VERSION = '1.5';

  /* ---------- الحالة ---------- */
  const SET = { pos: 'pinned', timer: 'ring', color: 'glass', open: 'hover', match: true, preset: 0, lang: 'ar', tone: 1, size: '1', h12: true };
  const DEVICE = { air: false, focus: false, wifi: false, bt: false, btAvailable: false, bright: 0.7, volume: 0.5 };
  let current = 'idle', hovering = false, settingsOpen = false, collapsedLock = false, maxed = false;
  let timeoutId = null, timerInt = null, lyricInt = null, progInt = null, pageTimer = null, busyTimer = null;
  let curTab = 'gen', page = 1, lyricsOn = false, lastWheel = 0, AC = null;
  let song = null, playing = false, progSec = 0, durSec = 200, sessionActive = false, uiDrag = 0;
  let winPrev = null;
  const win = { l: 0, t: 0, w: 480, h: 420 };

  /* ---------- اللغات ---------- */
  const DICT = {
    ar: {
      home: 'الرئيسية', music: 'الموسيقى',
      title: 'الإعدادات', gen: 'عام', colors: 'الألوان', notif: 'الإشعارات', lang: 'اللغة',
      size: 'الحجم', pos: 'مكان ديناميك آيلاند', pinnedTop: 'ملتصق', floating: 'منفصل',
      timerStyle: 'شكل المؤقت الجانبي', ring: 'دايرة', count: 'عداد',
      match: 'مطابقة لون الخلفية', on: 'تشغيل', off: 'إيقاف', gradients: 'تدرجات جاهزة',
      chooseTone: 'اختار نغمة الإشعار', tone1: 'جرس', tone2: 'نبضة', tone3: 'زهرة', tone4: 'موجة', tone5: 'قطرة', tone6: 'صدى', chooseLang: 'اختار اللغة',
      note: 'الصوت والإضاءة والواي فاي والبلوتوث والموسيقى الحقيقية بتتربط بتطبيق الكمبيوتر. الصفحة دي للشكل والحركة بس.',
      bright: 'الإضاءة', volume: 'الصوت',
      air: 'الطيارة', wifi: 'Wi-Fi', bt: 'بلوتوث', focus: 'التركيز', timer: 'المؤقت', alarm: 'المنبه', battery: 'الشحن', gear: 'الإعدادات',
      airOn: 'مفعّل', airOff: 'متوقف', wifiOn: 'تشغيل', wifiOff: 'متوقف', btOn: 'متصل', btOff: 'متوقف', btNone: 'مفيش أجهزة',
      focusOn: 'هادئ', focusOff: 'متوقف', unavail: 'مش متاح',
      play: 'تشغيل', nowPlaying: 'يشتغل دلوقتي', noMusic: 'مفيش موسيقى شغالة', noMusicHint: 'لما تشتغل موسيقى على الكمبيوتر هتظهر هنا',
      charging: 'جاري الشحن', timeUp: 'الوقت خلص', timerDone: 'المؤقت',
      alarmTitle: 'المنبه', alarmSub: 'الساعة 7:00 صباحاً',
      btErrTitle: 'بلوتوث', btErrSub: 'مفيش أجهزة بلوتوث متاحة',
      wifiErrSub: 'مش متاح من الصفحة دي', maximize: 'تكبير', restore: 'تصغير', close: 'إغلاق'
    },
    en: {
      home: 'Home', music: 'Music',
      title: 'Settings', gen: 'General', colors: 'Colors', notif: 'Notifications', lang: 'Language',
      size: 'Size', pos: 'Island position', pinnedTop: 'Pinned to top', floating: 'Floating on screen',
      timerStyle: 'Side timer style', ring: 'Ring', count: 'Counter',
      match: 'Match background color', on: 'On', off: 'Off', gradients: 'Gradient presets',
      chooseTone: 'Choose notification tone', tone1: 'Chime', tone2: 'Pulse', tone3: 'Bloom', tone4: 'Wave', tone5: 'Drop', tone6: 'Echo', chooseLang: 'Choose language',
      note: 'Real music, volume, brightness, Wi-Fi and Bluetooth connect to the desktop app. This page is for the look and motion only.',
      bright: 'Brightness', volume: 'Volume',
      air: 'Airplane', wifi: 'Wi-Fi', bt: 'Bluetooth', focus: 'Focus', timer: 'Timer', alarm: 'Alarm', battery: 'Charging', gear: 'Settings',
      airOn: 'On', airOff: 'Off', wifiOn: 'On', wifiOff: 'Off', btOn: 'Connected', btOff: 'Off', btNone: 'No devices',
      focusOn: 'Quiet', focusOff: 'Off', unavail: 'Not available',
      play: 'Play', nowPlaying: 'Now playing', noMusic: 'No music playing', noMusicHint: 'When music plays on your computer, it will appear here',
      charging: 'Charging', timeUp: 'Time is up', timerDone: 'Timer',
      alarmTitle: 'Alarm', alarmSub: '7:00 AM',
      btErrTitle: 'Bluetooth', btErrSub: 'No Bluetooth devices found',
      wifiErrSub: 'Not available from this page', maximize: 'Maximize', restore: 'Restore', close: 'Close'
    }
  };
  const T = (k) => DICT[SET.lang][k] || k;

  const SONGS = [
    { t: { ar: 'موسيقاك أقرب إليك', en: 'Closer to you' }, a: { ar: 'اسم الفنان', en: 'Artist name' }, c: '#ff9f0a', c2: '#ff375f',
      lyr: { ar: ['سطر من كلمات الأغنية', 'وده السطر اللي بعده'], en: ['First lyric line', 'The line after it'] } }
  ];

  /* ---------- الأيقونات (SVG، مش إيموجي) ---------- */
  const S = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const SF = (p) => `<svg viewBox="0 0 24 24" fill="#fff">${p}</svg>`;
  const ICONS = {
    plane: SF('<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>'),
    wifi:  S('<path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1" fill="#fff"/>'),
    bt:    S('<path d="M7 7l10 10-5 5V2l5 5L7 17"/>'),
    moon:  S('<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>'),
    timer: S('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>'),
    alarm: S('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21h4"/>'),
    batt:  S('<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><rect x="4" y="9" width="8" height="6" fill="#fff" stroke="none"/>'),
    gear:  S('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>'),
    music: S('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    home:  S('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    sun:   S('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    spk:   '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#111"/><path d="M16 8.5a5 5 0 0 1 0 7" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    play:  SF('<path d="M7 5l12 7-12 7z"/>'),
    pause: SF('<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>'),
    next:  SF('<path d="M6 5l10 7-10 7z"/><path d="M18 5h2v14h-2z"/>'),
    prev:  SF('<path d="M18 5L8 12l10 7z"/><path d="M4 5h2v14H4z"/>'),
    lyric: S('<path d="M4 5h16v11H9l-5 4z"/>'),
    chevL: S('<path d="M15 6l-6 6 6 6"/>'),
    chevR: S('<path d="M9 6l6 6-6 6"/>'),
    close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
    max:   S('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
    min:   S('<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>'),
    sliders: S('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>'),
    palette: S('<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3" fill="#fff"/><circle cx="12" cy="7.5" r="1.3" fill="#fff"/><circle cx="16" cy="10" r="1.3" fill="#fff"/>'),
    bellTab: S('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21h4"/>'),
    globe: S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>')
  };
  const put = (el, svg) => { el.innerHTML = svg; };

  /* ---------- الألوان: مطابقة الخلفية (تدرج) أو تدرجات جاهزة ---------- */
  const BLOBS = [
    { x: 0.14, y: 0.20, c: [255,106,136] },
    { x: 0.70, y: 0.55, c: [123,97,255] },
    { x: 0.20, y: 0.70, c: [0,198,255] }
  ];
  // عينات من صورة الخلفية نفسها (لو المتصفح سمح بالقراءة) وإلا قيم احتياطية من الصورة
  const BG_FALLBACK = [[22, 52, 150], [70, 78, 165], [170, 118, 140]];
  let bgPix = null, bgW = 0, bgH = 0;
  (function loadBg() {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        bgW = c.width = 128; bgH = c.height = Math.round(128 * img.height / img.width);
        const cx = c.getContext('2d');
        cx.drawImage(img, 0, 0, bgW, bgH);
        bgPix = cx.getImageData(0, 0, bgW, bgH).data;
        applyColors();
      } catch (e) { bgPix = null; }
    };
    img.src = 'background.jpg';
  })();
  function sampleBg(x, y) {
    const W = window.innerWidth, H = window.innerHeight;
    if (!bgPix) {
      const t = Math.max(0, Math.min(1, x / W));
      const seg = t < 0.5 ? [BG_FALLBACK[0], BG_FALLBACK[1], t * 2] : [BG_FALLBACK[1], BG_FALLBACK[2], (t - 0.5) * 2];
      return seg[0].map((v, i) => v + (seg[1][i] - v) * seg[2]);
    }
    // تغطية (cover): تحويل نقطة الشاشة لنقطة في الصورة
    const s = Math.max(W / bgW, H / bgH);
    const ox = (bgW * s - W) / 2, oy = (bgH * s - H) / 2;
    const ix = Math.max(0, Math.min(bgW - 1, Math.round((x + ox) / s)));
    const iy = Math.max(0, Math.min(bgH - 1, Math.round((y + oy) / s)));
    const k = (iy * bgW + ix) * 4;
    return [bgPix[k], bgPix[k + 1], bgPix[k + 2]];
  }
  function bgAt(x, y) {
    const W = window.innerWidth, H = window.innerHeight, m = Math.min(W, H);
    let r = 11, g = 11, b = 16, wsum = 0.6;
    for (const bl of BLOBS) {
      const d = Math.hypot(x - bl.x * W, y - bl.y * H) / (0.45 * m);
      const w = Math.max(0, 1 - d) ** 2;
      r += bl.c[0] * w; g += bl.c[1] * w; b += bl.c[2] * w; wsum += w;
    }
    return [r / wsum, g / wsum, b / wsum];
  }
  const rgba = (c, a) => `rgba(${Math.min(255, c[0]) | 0}, ${Math.min(255, c[1]) | 0}, ${Math.min(255, c[2]) | 0}, ${a})`;
  const hexRGB = (h) => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  const GLASS_A = 0.26;   // شفافية أعلى: الخلفية بتبان من ورا
  const PRESET_A = 0.34;

  const GRADIENTS = [
    { name: { ar: 'أحمر → أبيض', en: 'Red → White' }, a: '#ff2a2a', b: '#ffffff' },
    { name: { ar: 'أخضر → أسود', en: 'Green → Black' }, a: '#1fbf6a', b: '#05070a' },
    { name: { ar: 'أزرق → بنفسجي', en: 'Blue → Violet' }, a: '#0a84ff', b: '#7b61ff' },
    { name: { ar: 'برتقالي → أحمر', en: 'Orange → Red' }, a: '#ff9f0a', b: '#ff375f' },
    { name: { ar: 'أسود → رمادي', en: 'Black → Grey' }, a: '#000000', b: '#4a4a55' },
    { name: { ar: 'تيل → أزرق', en: 'Teal → Blue' }, a: '#11998e', b: '#0072ff' }
  ];
  const WALL = { colors: null, image: '' };
  function pillPaint() {
    const m = SET.color;
    if (m === 'black') return { bg: 'rgba(8,8,10,.92)', L: [8, 8, 10], R: [8, 8, 10] };
    if (m === 'white') return { bg: 'rgba(246,246,248,.94)', L: [246, 246, 248], R: [246, 246, 248] };
    if (m === 'wall') {
      const cx = window.innerWidth / 2;
      const c = WALL.colors || [sampleBg(cx - 250, 40), sampleBg(cx, 40), sampleBg(cx + 250, 40)];
      return { bg: `linear-gradient(90deg, ${rgba(c[0], .8)}, ${rgba(c[1], .8)}, ${rgba(c[2], .8)})`, L: c[0], R: c[2] };
    }
    return { bg: 'rgba(14,16,26,.22)', L: [14, 16, 26], R: [14, 16, 26] };
  }
  function applyColors() {
    const p = pillPaint();
    root.style.setProperty('--pillbg', p.bg);
    root.style.setProperty('--grad', p.bg);
    root.style.setProperty('--edgeL', rgba(p.L, .85));
    root.style.setProperty('--edgeR', rgba(p.R, .85));
    root.classList.toggle('lightpill', SET.color === 'white');
  }
  function fitScreen() { root.style.setProperty('--fit', Math.min(1, (window.innerWidth - 24) / 640).toFixed(3)); }
  window.addEventListener('resize', () => { fitScreen(); applyColors(); if (settingsOpen) clampWin(); });
  fitScreen();

  /* ---------- الترجمة ---------- */
  Object.assign(ICONS, {
    cal:   S('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    tasks: S('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>'),
    ring:  S('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 9 9"/>')
  });
  Object.assign(ICONS, {
    clip: S('<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>')
  });
  function applyLangStatic() {
    document.documentElement.lang = SET.lang;
    document.documentElement.dir = SET.lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('set-title').textContent = T('title');
    put(document.getElementById('setx'), ICONS.close);
  put(document.getElementById('setmin'), ICONS.dash);
    document.getElementById('setx').title = T('close');
    put(document.getElementById('setmax'), maxed ? ICONS.min : ICONS.max);
    document.getElementById('setmax').title = maxed ? T('restore') : T('maximize');
    document.getElementById('none-txt').textContent = T('noMusicHint');
    put(document.getElementById('none-ico'), ICONS.music);
    put(document.getElementById('arrL'), ICONS.chevL);
    put(document.getElementById('arrR'), ICONS.chevR);
    put(document.getElementById('ni-home'), ICONS.home);
    put(document.getElementById('ni-music'), ICONS.music);
    put(document.getElementById('ni-alarm'), ICONS.alarm);
    put(document.getElementById('ni-timer'), ICONS.timer);
    put(document.getElementById('ni-batt'), ICONS.batt);
    put(document.getElementById('ni-gear'), ICONS.gear);
    const navTitles = { 'ni-home': 'home', 'ni-music': 'music', 'ni-alarm': 'alarm', 'ni-timer': 'timer', 'ni-batt': 'battery', 'ni-gear': 'gear' };
    for (const id in navTitles) document.getElementById(id).title = T(navTitles[id]);
    updateHome();
    updateMusicPage();
    updateClock();
    updateSliders();
  }

  /* ---------- الصفحة الرئيسية (مرجع مركز التحكم) ---------- */
  const TILE_DEFS = [
    { k: 'air',   ico: 'plane', color: '#ff9f0a', dev: 'air' },
    { k: 'wifi',  ico: 'wifi',  color: '#0a84ff', wifi: true, wide: true },
    { k: 'bt',    ico: 'bt',    color: '#0a84ff', bt: true },
    { k: 'focus', ico: 'moon',  color: '#bf5af2', dev: 'focus' },
    { k: 'music', ico: 'music', color: '#ff9f0a', music: true }
  ];
  const tileEls = {};
  function buildTiles() {
    const grid = document.getElementById('tgrid');
    grid.style.gridTemplateColumns = '1fr 1.7fr 1fr';
    for (const d of TILE_DEFS) {
      const b = document.createElement('button');
      b.className = 'tl' + (d.wide ? ' wide' : '') + (d.music ? ' music' : '');
      b.style.setProperty('--c', d.color);
      b.innerHTML = `<span class="tli">${ICONS[d.ico]}</span><span class="tx"><span class="tt"></span><span class="ts"></span></span>`;
      if (d.music) {
        const pb = document.createElement('button');
        pb.className = 'tplay';
        pb.title = T('play');
        pb.innerHTML = ICONS.play;
        pb.addEventListener('click', (e) => { e.stopPropagation(); if (window.islandBridge) { window.islandBridge.media('play'); return; } flashErr(b); showInfo(ICONS.close, T('music'), T('wifiErrSub'), 2800, true); });
        b.appendChild(pb);
      }
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (d.music) { goPage(2, 'left'); return; }
        if (d.bt) { tryBluetooth(b); return; }
        if (d.wifi) { tryWifi(b); return; }
        if (d.dev === 'air' && window.islandBridge) {
        DEVICE.air = !DEVICE.air;
        if (DEVICE.air) DEVICE.before = { wifi: DEVICE.wifi, bt: DEVICE.bt };
        const was = DEVICE.before || { wifi: true, bt: false };
        DEVICE.wifi = DEVICE.air ? false : was.wifi; DEVICE.bt = DEVICE.air ? false : was.bt;
        window.islandBridge.radio('wifi', DEVICE.wifi); if (DEVICE.btAvailable) window.islandBridge.radio('bt', DEVICE.bt);
        updateHome(); return;
      }
      DEVICE[d.dev] = !DEVICE[d.dev];
        updateHome();
      });
      tileEls[d.k] = { b, d };
      grid.appendChild(b);
    }
    // ترتيب زي المرجع: الطيارة + الواي فاي + البلوتوث في الصف الأول، والتركيز + الموسيقى في الصف التاني
    grid.innerHTML = '';
    const rows = [['air', 'wifi', 'bt'], ['focus', 'music']];
    for (const row of rows) for (const k of row) grid.appendChild(tileEls[k].b);
    grid.style.gridTemplateColumns = '1fr 1.7fr 1fr';
    tileEls.music.b.style.gridColumn = 'auto';
    const sysc = document.createElement('div');
    sysc.className = 'sysc';
    sysc.innerHTML = `<button class="sysb" id="sys-lock" data-sys="lock">${SYS_ICO.lock}<span>${tr('lock')}</span></button>
      <button class="sysb" id="sys-pow" data-sys="power">${SYS_ICO.power}<span>${tr('shut')}</span></button>`;
    grid.appendChild(sysc);
    const home = document.getElementById('pg1');
    if (!document.getElementById('sysconf')) {
      const c = document.createElement('div');
      c.id = 'sysconf'; c.className = 'sysconf';
      c.innerHTML = `<span id="sysq"></span><button class="yes" data-sysyes="1">${window.islandBridge ? (SET.lang === 'ar' ? 'إيقاف' : 'Shut down') : tr('yes')}</button>${window.islandBridge ? `<button class="yes" data-sysyes="2">${SET.lang === 'ar' ? 'إعادة تشغيل' : 'Restart'}</button>` : ''}<button data-sysyes="0">${tr('no')}</button>`;
      home.appendChild(c);
    }
  }
  const SYS_ICO = {
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg>'
  };
  function sysAct(kind) {
    if (window.systemAction) window.systemAction(kind);
    else showInfo(ICONS.close, tr(kind === 'lock' ? 'lock' : 'shut'), tr('demoAct'), 2200, true);
  }
  function flashErr(b) { b.classList.remove('err'); void b.offsetWidth; b.classList.add('err'); setTimeout(() => b.classList.remove('err'), 450); }
  function tryWifi(b) {
    if (window.islandBridge) {
      if (DEVICE.wifiState === 'none') { showInfo(ICONS.close, 'Wi-Fi', SET.lang === 'ar' ? 'مفيش واي فاي في الجهاز' : 'No Wi-Fi on this PC', 2600, true); return; }
      DEVICE.wifi = !DEVICE.wifi; window.islandBridge.radio('wifi', DEVICE.wifi); updateHome(); return;
    }
    flashErr(b);
    DEVICE.wifi = false;
    showInfo(ICONS.close, 'Wi-Fi', T('wifiErrSub'), 2800, true);
    updateHome();
  }
  function tryBluetooth(b) {
    if (window.islandBridge) {
      if (!DEVICE.btAvailable) { flashErr(b); showInfo(ICONS.close, 'Bluetooth', SET.lang === 'ar' ? 'مفيش بلوتوث في الجهاز' : 'No Bluetooth on this PC', 2600, true); return; }
      DEVICE.bt = !DEVICE.bt; window.islandBridge.radio('bt', DEVICE.bt); updateHome(); return;
    }
    if (!DEVICE.btAvailable) {
      flashErr(b);
      DEVICE.bt = false;
      showInfo(ICONS.close, T('btErrTitle'), T('btErrSub'), 2800, true);
    } else DEVICE.bt = !DEVICE.bt;
    updateHome();
  }
  function updateHome() {
    for (const k in tileEls) {
      const { b, d } = tileEls[k];
      b.querySelector('.tt').textContent = T(k);
      let on = false, sub = '';
      if (d.music) {
        on = playing && !!song;
        sub = on ? song.t[SET.lang] : T('noMusic');
        const cov = b.querySelector('.tli');
        cov.classList.toggle('cover', on);
        if (on) root.style.setProperty('--cover', coverOf(song));
      } else if (d.bt) {
        on = DEVICE.bt;
        sub = !DEVICE.btAvailable ? T('btNone') : (on ? T('btOn') : T('btOff'));
      } else if (d.wifi) {
        on = !!(window.islandBridge && DEVICE.wifi);
        sub = !window.islandBridge ? T('unavail') : DEVICE.wifiState === 'none' ? (SET.lang === 'ar' ? 'مش موجود' : 'None') : DEVICE.wifi ? (SET.lang === 'ar' ? 'شغال' : 'On') : (SET.lang === 'ar' ? 'مقفول' : 'Off');
      } else if (d.dev === 'air') {
        on = DEVICE.air; sub = on ? T('airOn') : T('airOff');
      } else {
        on = DEVICE.focus; sub = on ? T('focusOn') : T('focusOff');
      }
      b.classList.toggle('on', on);
      b.querySelector('.ts').textContent = sub;
    }
    updatePageTitle();
    document.getElementById('ni-alarm').title = T('alarm');
  }

  /* ---------- السلايدرز العمودية (الأيقونة تحت جوه الشريط) ---------- */
  const VOL_SVG = `<svg class="vi" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-l="2"><path class="spkr" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="w1" d="M15 9.8a3.4 3.4 0 0 1 0 4.4"/><path class="w2" d="M17.6 7.5a6.6 6.6 0 0 1 0 9"/><path class="w3" d="M20.2 5.2a9.8 9.8 0 0 1 0 13.6"/><path class="mx" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;
  const SUN_SVG = `<svg class="si" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-l="mid" style="--b:.7"><g class="sun"><circle class="core" cx="12" cy="12" r="4"/><g class="rays"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></g><path class="moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`;
  function updateSliders() {
    const paint = (id, key, svg, cls, apply) => {
      const el = document.getElementById(id), ico = el.querySelector('.vico');
      el.style.setProperty('--v', (DEVICE[key] * 100) + '%');
      if (!ico.querySelector('.' + cls)) ico.innerHTML = svg;
      apply(ico.querySelector('.' + cls), DEVICE[key]);
    };
    paint('trk-b', 'bright', SUN_SVG, 'si', (n, v) => { n.style.setProperty('--b', v.toFixed(3)); n.dataset.l = v < 0.04 ? 'min' : v > 0.96 ? 'max' : 'mid'; });
    paint('trk-v', 'volume', VOL_SVG, 'vi', (n, v) => { n.dataset.l = v <= 0.001 ? '0' : v < 0.34 ? '1' : v < 0.67 ? '2' : '3'; });
    root.style.setProperty('--bright', (0.4 + DEVICE.bright * 0.6).toFixed(2));
  }
  function bindVSlider(id, key) {
    const el = document.getElementById(id);
    let drag = false, sentAt = 0;
    const send = (final) => {
      if (!window.islandBridge) return;
      const n = Date.now();
      if (final || n - sentAt > 90) { sentAt = n; window.islandBridge.level(key, DEVICE[key]); }
    };
    const set = (y) => {
      const r = el.getBoundingClientRect();
      DEVICE[key] = Math.max(0, Math.min(1, (r.bottom - y) / r.height));
      updateSliders();
      send(false);
    };
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); drag = true; uiDrag++;
      if (window.islandBridge) window.islandBridge.capture(true);
      el.setPointerCapture(e.pointerId); el.classList.add('drag'); set(e.clientY);
    });
    el.addEventListener('pointermove', (e) => { if (drag) set(e.clientY); });
    const end = () => {
      if (!drag) return;
      send(true); drag = false; uiDrag = Math.max(0, uiDrag - 1);
      if (window.islandBridge) window.islandBridge.capture(false);
      el.classList.remove('drag');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  bindVSlider('trk-b', 'bright');
  bindVSlider('trk-v', 'volume');

  /* ---------- صفحة الموسيقى (مرجع Now Playing) ---------- */
  function fmt(s) { const t = Math.max(0, Math.floor(s)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
  function coverOf(x) { return x.art ? `url("${x.art}") center / cover no-repeat` : `linear-gradient(135deg, ${x.c}, ${x.c2})`; }
  function drawProgress() {
    document.getElementById('prog-fill').style.width = Math.min(100, (progSec / durSec) * 100) + '%';
    document.getElementById('t-cur').textContent = fmt(progSec);
    document.getElementById('t-rem').textContent = '-' + fmt(Math.max(0, durSec - progSec));
  }
  function updateMusicPage() {
    const act = window.islandBridge ? sessionActive : true;
    const box = document.getElementById('music-has');
    box.style.display = 'flex';
    document.getElementById('music-none').style.display = 'none';
    box.classList.toggle('idle', !act);
    if (song) {
      document.getElementById('mp-title').textContent = song.t[SET.lang];
      document.getElementById('mp-artist').textContent = song.a[SET.lang];
      document.getElementById('m-title').textContent = song.t[SET.lang];
      root.style.setProperty('--cover', coverOf(song));
    } else {
      document.getElementById('mp-title').textContent = X('noMusic');
      document.getElementById('mp-artist').textContent = X('noMusicSub');
      document.getElementById('m-title').textContent = '';
      root.style.setProperty('--cover', 'linear-gradient(135deg, #4a4a58, #25252e)');
    }
    document.getElementById('m-np').textContent = T('nowPlaying');
    document.getElementById('vinyl').classList.toggle('play', playing && act);
    put(document.getElementById('btn-prev'), ICONS.prev);
    put(document.getElementById('btn-next'), ICONS.next);
    put(document.getElementById('btn-play'), playing ? ICONS.pause : ICONS.play);
    put(document.getElementById('btn-lyr'), ICONS.lyric);
    document.getElementById('btn-lyr').classList.toggle('on', lyricsOn);
    document.getElementById('lyrics').style.opacity = lyricsOn ? 1 : 0;
    document.getElementById('none-txt').textContent = T('noMusicHint');
    updateHome();
  }
  function togglePlay() { if (!song) return; playing = !playing; if (playing) startProgress(); updateMusicPage(); }
  function startProgress() {
    clearInterval(progInt);
    progInt = setInterval(() => { if (!playing) return; progSec = progSec + 1 >= durSec ? (window.islandBridge ? durSec : 0) : progSec + 1; drawProgress(); }, 1000);
  }
  function toggleLyrics() { lyricsOn = !lyricsOn; updateMusicPage(); }

  // نقطة الربط مع تطبيق الكمبيوتر: بتتنده لما يكون فيه تشغيل حقيقي
  window.setNowPlaying = function (info) {
    if (!info) { playing = false; clearInterval(progInt); updateMusicPage(); return; }
    song = { t: { ar: info.title, en: info.title }, a: { ar: info.artist || '', en: info.artist || '' }, c: info.c1 || '#ff9f0a', c2: info.c2 || '#ff375f', lyr: { ar: [], en: [] } };
    if (info.dur > 0) durSec = info.dur;
    progSec = info.pos >= 0 ? info.pos : 0;
    playing = info.playing !== false;
    if (playing) startProgress(); else clearInterval(progInt);
    drawProgress();
    updateMusicPage();
  };

  /* ---------- تنقل الصفحات ---------- */
  function pgEl(n) { return document.getElementById('pg' + n); }
  function goPage(n, dir) {
    if (n === page || n < 1 || n > PAGES) return;
    const from = pgEl(page), to = pgEl(n), fwd = dir === 'left';
    from.className = 'pg ' + (fwd ? 'fwd-out' : 'bwd-out');
    to.className = 'pg act ' + (fwd ? 'fwd-in' : 'bwd-in');
    page = n;
    moveIndicator();
    updatePageTitle();
    bumpDots();
    clearTimeout(pageTimer);
    pageTimer = setTimeout(() => {
      if (from !== pgEl(page)) from.className = 'pg';
      if (to === pgEl(page)) to.className = 'pg act';
    }, 760);
    renderPage(n);
    updateMusicPage();
    if (n !== 1 && current !== 'ctrl') setMode('ctrl');
  }
  const NAV_ID = { 1: 'ni-home', 2: 'ni-music', 3: 'ni-cal', 4: 'ni-tasks', 5: 'ni-alarm', 6: 'ni-timer', 7: 'ni-batt', 8: 'ni-clip', 9: 'ni-rem', 10: 'ni-notif', 11: 'ni-worship' };
  function moveIndicator() {
    const idx = visPages().indexOf(page);
    const ind = document.getElementById('dot-ind'), dd = document.querySelectorAll('#dots .d'), di = dd[Math.max(0, idx)];
    if (di) ind.style.left = (di.offsetLeft + 3 - 8) + 'px';
    ind.style.transform = 'none';
    for (const n in NAV_ID) document.getElementById(NAV_ID[n]).classList.toggle('on', +n === page);
  }
  function bumpDots() {
    const d = document.getElementById('dots');
    d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump');
  }
  pill.addEventListener('wheel', (e) => {
    if (current !== 'ctrl') return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 380 || Math.abs(e.deltaY) < 4) return;
    lastWheel = now;
    if (e.deltaY < 0) stepPage(-1); else stepPage(1);
  }, { passive: false });

  const on = (id, fn) => document.getElementById(id).addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
  on('arrL', () => stepPage(-1));
  on('arrR', () => stepPage(1));
  on('ni-home', () => goTo(1));
  on('ni-music', () => goTo(2));
  on('ni-cal', () => goTo(3));
  on('ni-tasks', () => goTo(4));
  on('ni-alarm', () => goTo(5));
  on('ni-timer', () => goTo(6));
  on('ni-batt', () => goTo(7));
  on('ni-clip', () => goTo(8));
  on('ni-rem', () => goTo(9));
  on('ni-notif', () => goTo(10));
  on('ni-worship', () => goTo(11));
  on('ni-gear', () => (settingsOpen ? closeSettings() : openSettings()));
  on('dots', () => stepPage(1, true));
  on('btn-play', () => (window.islandBridge ? window.islandBridge.media('play') : togglePlay()));
  on('btn-lyr', () => toggleLyrics());
  on('btn-next', () => window.islandBridge && window.islandBridge.media('next'));
  on('btn-prev', () => window.islandBridge && window.islandBridge.media('prev'));

  // أيقونات التنقل بتظهر لما الماوس ينزل لتحت النوتش، وترجع نقط لما يطلع
  pill.addEventListener('pointermove', (e) => {
    if (current !== 'ctrl') { pnav.classList.remove('icons'); pill.classList.remove('tray'); return; }
    const r = getPillRect();
    const dr = document.getElementById('dots').getBoundingClientRect();
    const onDots = e.clientY >= dr.bottom - 1 && e.clientY <= r.bottom;
    // الأيقونات بتظهر لما الماوس يلمس النقط، وتفضل ظاهرة طول ما الماوس جوه النوتش في الجزء التحتاني
    const on = pill.classList.contains('tray') ? e.clientY > r.bottom - 90 : onDots;
    pnav.classList.toggle('icons', on);
    pill.classList.toggle('tray', on);
  });

  // الأسهم: صغيرة وشفافة، وبتكبر لما الماوس يقرب منها
  pill.addEventListener('pointermove', (e) => {
    document.querySelectorAll('#pill .arr').forEach(a => {
      const r = a.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      a.classList.toggle('near', d < 80);
    });
  });
  pill.addEventListener('pointerleave', () => { pill.classList.remove('tray'); document.querySelectorAll('#pill .arr').forEach(a => a.classList.remove('near')); });
  pill.addEventListener('pointerleave', () => pnav.classList.remove('icons'));

  /* ---------- النغمات ---------- */
  function playTone(n) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const sets = {
        1: { type: 'sine', notes: [880, 1320], gap: 0.14 },
        2: { type: 'triangle', notes: [660, 784, 988], gap: 0.14 },
        3: { type: 'sine', notes: [523, 659, 784, 1047], gap: 0.1 },
        4: { type: 'triangle', notes: [1046, 880, 1046, 1318], gap: 0.2 },
        5: { type: 'sine', notes: [1174, 1568, 1318], gap: 0.12 },
        6: { type: 'triangle', notes: [392, 523, 659, 784], gap: 0.18 }
      };
      const S = sets[n] || sets[1];
      const t0 = AC.currentTime;
      S.notes.forEach((f, i) => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = S.type; o.frequency.value = f;
        const s = t0 + i * S.gap;
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.18, s + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.5);
        o.connect(g).connect(AC.destination);
        o.start(s); o.stop(s + 0.55);
      });
    } catch (e) { /* الصوت مش متاح */ }
  }

  /* ---------- الإعدادات (نافذة مستقلة) ---------- */
  function setOpt(key, val) { setOptRaw(key, val); renderSettings(); }
  function setOptRaw(key, val) {
    if (key === 'pos') { SET.pos = val; stage.classList.toggle('floating', val === 'floating'); }
    if (key === 'color') { SET.color = val; applyColors(); }
    if (key === 'open') SET.open = val;
    if (key === 'size') { SET.size = val; root.style.setProperty('--scale', val); }
    if (key === 'timer') { SET.timer = val; sidet.dataset.style = val; }
    if (key === 'match') { SET.match = val; applyColors(); }
    if (key === 'preset') { SET.preset = val; SET.match = false; applyColors(); }
    if (key === 'tone') { SET.tone = val; playTone(val); }
    renderSettings();
  }
  function setLang(l) {
    const oldConf = document.getElementById('sysconf'); if (oldConf) oldConf.remove();
    if (l === SET.lang) return;
    stage.classList.add('swap');
    setTimeout(() => { SET.lang = l; applyLangStatic(); renderSettings(); renderWorship(); stage.classList.remove('swap'); }, 260);
  }
  function chip(key, val, label, active) {
    return `<button class="chip${active ? ' active' : ''}" onclick="setOpt('${key}', ${typeof val === 'string' ? `'${val}'` : val})">${label}</button>`;
  }
  /* ---------- نصوص الإعدادات الجديدة ---------- */
  const SX = {
    ar: {
      s_gen: 'عام', ss_gen: 'شريط النوتش والصفحات الاختيارية',
      s_disp: 'العرض', ss_disp: 'الحجم والمكان وإحصائية الشريط',
      s_colors: 'المظهر', ss_colors: 'لون النوتش',
      s_notif: 'الإشعارات', ss_notif: 'نغمة الإشعارات',
      s_worship: 'العبادة', ss_worship: 'مواقيت الصلاة والموقع',
      s_lang: 'اللغة', ss_lang: 'لغة الواجهة',
      s_about: 'حول Blink', ss_about: 'معلومات البرنامج',
      gDevice: 'الجهاز', gMedia: 'الوسائط', gDaily: 'يومي',
      search: 'ابحث في الإعدادات',
      barTitle: 'شريط النوتش', pagesTitle: 'صفحات اختيارية',
      showClock: 'إظهار الساعة', showDate: 'إظهار التاريخ',
      timerStyle: 'شكل المؤقت الجانبي', ring: 'دايرة', count: 'عداد',
      showBatt: 'صفحة البطارية', showWor: 'صفحة العبادة',
      size: 'حجم النوتش', pos: 'مكان النوتش', pinned: 'ملتصق', floating: 'منفصل',
      stat: 'إحصائية الجهاز في الشريط', statSub: 'بتظهر لما مفيش موسيقى شغالة', statNone: 'بدون',
      cGlass: 'شفاف', cGlassD: 'زجاج شفاف', cWall: 'لون الخلفية', cWallD: 'متدرج من خلفية الويندوز',
      cBlack: 'أسود', cBlackD: 'أسود كامل', cWhite: 'أبيض', cWhiteD: 'أبيض كامل',
      version: 'الإصدار', aboutText: 'Dynamic Island للويندوز.', openLogs: 'فتح مجلد السجلات', openLogsSub: 'للمساعدة لو حصلت مشكلة',
      noMusic: 'لا توجد موسيقى شغالة', noMusicSub: 'شغّل أغنية وهتظهر هنا',
      sec: 'ث', hr: 'س'
    },
    en: {
      s_gen: 'General', ss_gen: 'Island bar and optional pages',
      s_disp: 'Display', ss_disp: 'Size, position and the bar statistic',
      s_colors: 'Appearance', ss_colors: 'Island colour',
      s_notif: 'Notifications', ss_notif: 'Notification tone',
      s_worship: 'Worship', ss_worship: 'Prayer times and location',
      s_lang: 'Language', ss_lang: 'Interface language',
      s_about: 'About Blink', ss_about: 'About the app',
      gDevice: 'Device', gMedia: 'Media', gDaily: 'Daily',
      search: 'Search settings',
      barTitle: 'Island bar', pagesTitle: 'Optional pages',
      showClock: 'Show the clock', showDate: 'Show the date',
      timerStyle: 'Side timer style', ring: 'Ring', count: 'Count',
      showBatt: 'Battery page', showWor: 'Worship page',
      size: 'Island size', pos: 'Island position', pinned: 'Pinned to top', floating: 'Floating',
      stat: 'Device statistic in the bar', statSub: 'Shown when no music is playing', statNone: 'None',
      cGlass: 'Transparent', cGlassD: 'Clear glass', cWall: 'Wallpaper colour', cWallD: 'Gradient from your wallpaper',
      cBlack: 'Black', cBlackD: 'Solid black', cWhite: 'White', cWhiteD: 'Solid white',
      version: 'Version', aboutText: 'A dynamic island for Windows.', openLogs: 'Open the logs folder', openLogsSub: 'Helps if something goes wrong',
      noMusic: 'No music playing', noMusicSub: 'Play a song and it shows up here',
      sec: 's', hr: 'h'
    }
  };
  function X(k) { return (SX[SET.lang] && SX[SET.lang][k]) || SX.ar[k] || k; }
  Object.assign(ICONS, {
    monitor: S('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
    info: S('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    dash: S('<path d="M6 12h12"/>')
  });
  const SECS = [
    { g: 'gDevice', k: 'gen', ico: 'sliders' },
    { g: null, k: 'disp', ico: 'monitor' },
    { g: null, k: 'colors', ico: 'palette' },
    { g: 'gMedia', k: 'notif', ico: 'bellTab' },
    { g: 'gDaily', k: 'worship', ico: 'moon' },
    { g: null, k: 'lang', ico: 'globe' },
    { g: null, k: 'about', ico: 'info' }
  ];
  let sQuery = '';
  function setBarStat(k) { ST.bar.stat = k; applyBar(); renderSettings(); }
  function renderTabs() {
    let html = '';
    for (const s of SECS) {
      const label = X('s_' + s.k);
      if (sQuery && !label.toLowerCase().includes(sQuery)) continue;
      if (s.g && !sQuery) html += `<div class="sgroup">${X(s.g)}</div>`;
      html += `<button class="sitem${curTab === s.k ? ' on' : ''}" onclick="setTab('${s.k}')">${ICONS[s.ico] || ''}<span>${label}</span></button>`;
    }
    document.getElementById('stabs').innerHTML = html;
    document.getElementById('ssearch').placeholder = X('search');
    document.getElementById('stitle').textContent = X('s_' + curTab);
    document.getElementById('ssub').textContent = X('ss_' + curTab);
  }
  function setTab(k) { curTab = k; renderSettings(true); }
  function morph(a, b) {
    if (a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => x[i] ? morph(x[i], n) : a.appendChild(n));
    x.slice(y.length).forEach(n => n.remove());
  }
  function renderSettings(animate) {
    renderTabs();
    const body = document.getElementById('sbody');
    const sw = (on, fn) => `<button class="msw${on ? ' on' : ''}" onclick="${fn}"></button>`;
    const seg = (items) => `<div class="segw">${items.join('')}</div>`;
    const row = (t, sub, ctl) => `<div class="row"><div class="t"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="c">${ctl}</div></div>`;
    const card = (title, rows) => `${title ? `<div class="ctitle">${title}</div>` : ''}<div class="card">${rows}</div>`;
    let html = '';
    if (curTab === 'gen') {
      html = card(X('barTitle'),
        row(X('showClock'), '', sw(ST.bar.clock, "togBar('clock')")) +
        row(X('showDate'), '', sw(ST.bar.date, "togBar('date')")) +
        row(X('timerStyle'), '', seg([chip('timer', 'ring', X('ring'), SET.timer === 'ring'), chip('timer', 'count', X('count'), SET.timer === 'count')])) +
        row(SET.lang === 'ar' ? 'طريقة الفتح' : 'Open on', '', seg([chip('open', 'click', SET.lang === 'ar' ? 'ضغطة' : 'Click', SET.open !== 'hover'), chip('open', 'hover', SET.lang === 'ar' ? 'مرور الماوس' : 'Hover', SET.open === 'hover')])))
        + card(X('pagesTitle'),
        row(X('showBatt'), '', sw(ST.showBatt, 'togShowBatt()')) +
        row(X('showWor'), '', sw(ST.worship.visible, 'togWorVis()')));
    } else if (curTab === 'disp') {
      const sizes = [['0.8', '80%'], ['0.9', '90%'], ['1', '100%'], ['1.15', '115%'], ['1.3', '130%'], ['1.5', '150%']];
      const stats = [['none', X('statNone')], ['ram', 'RAM'], ['cpu', 'CPU'], ['gpu', 'GPU']];
      html = card('',
        row(X('size'), '', seg(sizes.map(([v, l]) => chip('size', v, l, SET.size === v)))) +
        row(X('pos'), '', seg([chip('pos', 'pinned', X('pinned'), SET.pos === 'pinned'), chip('pos', 'floating', X('floating'), SET.pos === 'floating')])) +
        row(X('stat'), X('statSub'), seg(stats.map(([k, l]) => `<button class="chip${ST.bar.stat === k || (!ST.bar.stat && k === 'none') ? ' active' : ''}" onclick="setBarStat('${k}')">${l}</button>`))));
    } else if (curTab === 'colors') {
      const wallBg = WALL.colors ? `linear-gradient(90deg, ${WALL.colors.map(c => rgba(c, .85)).join(',')})` : 'linear-gradient(90deg, rgba(60,90,170,.85), rgba(120,90,160,.85), rgba(190,110,120,.85))';
      const pv = { glass: 'background: rgba(14,16,26,.22)', wall: `background: ${wallBg}`, black: 'background: #08080a', white: 'background: #f6f6f8' };
      html = `<div class="cpick">${[['glass', 'cGlass', 'cGlassD'], ['wall', 'cWall', 'cWallD'], ['black', 'cBlack', 'cBlackD'], ['white', 'cWhite', 'cWhiteD']]
        .map(([k, a, b]) => `<button class="copt${SET.color === k ? ' on' : ''}" onclick="setOpt('color', '${k}')"><div class="pvwrap"><div class="pv" style="${pv[k]}"></div></div><b>${X(a)}</b><small>${X(b)}</small></button>`).join('')}</div>`;
    } else if (curTab === 'notif') {
      html = card('', `<div class="tones">${[1, 2, 3, 4, 5, 6].map(n => `<button class="tone${SET.tone === n ? ' active' : ''}" onclick="setOpt('tone', ${n})">${T('tone' + n)}</button>`).join('')}</div>`);
    } else if (curTab === 'worship') {
      html = worshipSettingsHTML();
    } else if (curTab === 'lang') {
      html = card('', `<div class="langs" style="padding:12px;position:relative;z-index:1"><button class="lang-btn${SET.lang === 'ar' ? ' active' : ''}" onclick="setLang('ar')">عربي</button><button class="lang-btn${SET.lang === 'en' ? ' active' : ''}" onclick="setLang('en')">English</button></div>`);
    } else {
      html = card('', `<div class="about"><img src="icon.png" alt="" onerror="this.style.display='none'"><div><b>Blink</b><small>${X('version')} ${APP_VERSION}</small><small style="display:block;margin-top:4px">${X('aboutText')}</small></div></div>`)
        + (window.islandBridge ? card('', row(X('openLogs'), X('openLogsSub'), `<button class="mchip on" onclick="window.islandBridge.open('logs')">${X('openLogs')}</button>`)) : '');
    }
    let i = 0;
    const next = body.cloneNode(false); next.innerHTML = html.replace(/<div class="card"/g, () => `<div class="card" style="--i:${i++}"`).replace(/<button class="copt/g, () => `<button style="--i:${i++}" class="copt`);
    if (animate || !body.firstChild) body.innerHTML = next.innerHTML; else morph(body, next);
    if (animate) { body.classList.remove('anim'); void body.offsetWidth; body.classList.add('anim'); body.scrollTop = 0; }
  }

  function worshipSettingsHTML() {
    const W = ST.worship, L = WT[SET.lang];
    const list = (W.results || []).map((r, i) => `<button class="wres${W.pick === i ? ' on' : ''}" onclick="worPick(${i})">${escH(r.name)}</button>`).join('');
    const saveRow = W.pick !== null && W.results[W.pick]
      ? `<div class="wsave"><span>${escH(W.results[W.pick].name)}</span><button class="wok" onclick="worSave()" aria-label="${L.save}">✓</button></div>` : '';
    const sw = (on, fn) => `<button class="msw${on ? ' on' : ''}" onclick="${fn}"></button>`;
    let h = `<div class="card"><div class="row"><div class="t"><b>${L.enable}</b></div><div class="c">${sw(W.on, 'worOn()')}</div></div></div>`;
    if (W.on) {
      h += `<div class="ctitle">${L.loc}</div><div class="card"><div class="row col">
        <div class="wsearch"><input class="minp" id="wq" value="${escH(W.q || '')}" placeholder="${L.ph}"><button class="mchip on" onclick="worSearch()">${L.search}</button></div>
        ${W.searching ? `<div class="note">${L.searching}</div>` : ''}
        <div class="wres-list">${list}</div>
        ${saveRow}
        <div class="note">${L.current}: ${escH(W.city)}</div>
      </div></div>
      <div class="card"><div class="row"><div class="t"><b>${L.time}</b></div><div class="c"><div class="segw">
        <button class="chip${!SET.h12 ? ' active' : ''}" onclick="setH12(false)">${L.h24}</button>
        <button class="chip${SET.h12 ? ' active' : ''}" onclick="setH12(true)">${L.h12}</button>
      </div></div></div></div>`;
    }
    return h;
  }
  function defaultWin() {
    const top = (SET.pos === 'pinned' ? 0 : 14) + IDLE_H + 12;
    win.w = Math.min(880, window.innerWidth - 24);
    win.h = Math.min(690, window.innerHeight - top - 12);
    win.l = window.innerWidth / 2 - win.w / 2;
    win.t = top;
    applyWin();
  }
  function applyWin() {
    setwin.style.left = win.l + 'px';
    setwin.style.top = win.t + 'px';
    setwin.style.width = win.w + 'px';
    setwin.style.height = win.h + 'px';
    setwin.style.setProperty('--wl', win.l + 'px');
    setwin.style.setProperty('--wt', win.t + 'px');
    setwin.style.setProperty('--sw', window.innerWidth + 'px');
    setwin.style.setProperty('--sh', window.innerHeight + 'px');
  }
  function clampWin() {
    win.w = Math.min(window.innerWidth - 8, Math.max(520, win.w));
    win.h = Math.min(window.innerHeight - 8, Math.max(380, win.h));
    win.l = Math.max(0, Math.min(win.l, window.innerWidth - win.w));
    win.t = Math.max(0, Math.min(win.t, window.innerHeight - 40));
    applyWin();
  }
  function openSettings() {
    settingsOpen = true;
    if (window.islandBridge) { window.addEventListener('resize', () => { if (settingsOpen) { if (!maxed) defaultWin(); applyWin(); } }, { once: true }); window.islandBridge.full(true); }
    hovering = false;
    clearTimeout(timeoutId);
    resetPanel();
    setMode('idle');
    if (!maxed) defaultWin(); else applyWin();
    renderSettings(true);
    setwin.classList.add('open');
    if (window.loadWallpaper && !WALL.image) window.loadWallpaper(true);
  }
  function closeSettings() {
    settingsOpen = false;
    if (window.islandBridge) window.islandBridge.full(false);
    setwin.classList.remove('open');
    if (maxed) toggleMax();
    restIdle();
  }
  function toggleMax() {
    if (!maxed) {
      winPrev = { ...win };
      maxed = true;
      win.l = 12; win.t = 12; win.w = window.innerWidth - 24; win.h = window.innerHeight - 24;
    } else {
      maxed = false;
      Object.assign(win, winPrev);
      clampWin();
    }
    applyWin();
    applyLangStatic();
  }
  on('setmax', () => toggleMax());
  on('setx', () => closeSettings());
  on('setmin', () => { closeSettings(); if (window.islandBridge && window.islandBridge.minimize) window.islandBridge.minimize(); });
  document.getElementById('ssearch').addEventListener('input', (e) => { sQuery = e.target.value.trim().toLowerCase(); renderTabs(); });
  setwin.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card, .sitem');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  const holdMouse = (on) => { uiDrag = Math.max(0, uiDrag + (on ? 1 : -1)); if (window.islandBridge) window.islandBridge.capture(uiDrag > 0); };
  (function bindDrag() {
    const sh = document.getElementById('sh');
    let drag = null;
    sh.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.hb') || maxed) return;
      drag = { dx: e.clientX - win.l, dy: e.clientY - win.t };
      sh.setPointerCapture(e.pointerId);
      setwin.classList.add('moving');
      holdMouse(true);
    });
    sh.addEventListener('pointermove', (e) => {
      if (!drag) return;
      win.l = e.clientX - drag.dx;
      win.t = e.clientY - drag.dy;
      clampWin();
    });
    const end = () => { if (!drag) return; drag = null; setwin.classList.remove('moving'); holdMouse(false); };
    sh.addEventListener('pointerup', end);
    sh.addEventListener('pointercancel', end);
  })();
  document.querySelectorAll('#setwin .rz').forEach(h => {
    let s = null;
    const d = h.dataset.d;
    h.addEventListener('pointerdown', (e) => {
      if (maxed) return;
      s = { x: e.clientX, y: e.clientY, l: win.l, t: win.t, w: win.w, h: win.h };
      h.setPointerCapture(e.pointerId);
      setwin.classList.add('moving');
      holdMouse(true);
      e.stopPropagation();
    });
    h.addEventListener('pointermove', (e) => {
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      const MINW = 520, MINH = 380;
      let l = s.l, t = s.t, w = s.w, hh = s.h;
      if (d.includes('e')) w = Math.max(MINW, s.w + dx);
      if (d.includes('w')) { w = Math.max(MINW, s.w - dx); l = s.l + (s.w - w); }
      if (d.includes('s')) hh = Math.max(MINH, s.h + dy);
      if (d.includes('n')) { hh = Math.max(MINH, s.h - dy); t = s.t + (s.h - hh); }
      win.l = Math.max(0, l); win.t = Math.max(0, t); win.w = w; win.h = hh;
      clampWin();
    });
    const end = () => { if (!s) return; s = null; setwin.classList.remove('moving'); holdMouse(false); };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  });

  /* ---------- الحالات ---------- */
  function setMode(m) {
    current = m;
    pill.className = (m === 'idle') ? (hasInfo() ? 'idle-info' : '') : m;
    // أثناء تغيير الحجم الكبير: البلور بيتوقف عشان الحركة تبقى ناعمة
    pill.classList.add('busy');
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => pill.classList.remove('busy'), 950);
    for (const v of document.querySelectorAll('.view')) v.classList.toggle('on', v.id === views[m]);
    if (m !== 'ctrl') pnav.classList.remove('icons');
  }
  function restIdle() { setMode(hovering ? 'ctrl' : 'idle'); }
  function temp(m, ms) { clearTimeout(timeoutId); setMode(m); timeoutId = setTimeout(restIdle, ms); }
  function resetPanel() { pnav.classList.remove('icons'); }

  /* ---------- الحوم: بيكبر لما الماوس يلمس النوتش فعلاً، وبيرجع فوراً لما يطلع منها ---------- */
  const touchOnly = matchMedia('(hover: none)').matches;
  const inRect = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  function setHover(v) {
    hovering = v;
    if (v && !collapsedLock && (INTERRUPT.includes(current) || current === 'idle')) {
      clearTimeout(timeoutId);
      setMode('ctrl');
    } else if (!v && (current === 'idle' || current === 'ctrl')) {
      setMode('idle');
      resetPanel();
    }
  }
  document.addEventListener('pointermove', (e) => {
    if (touchOnly || settingsOpen || uiDrag) return;
    const x = e.clientX, y = e.clientY;
    const onTimer = sidet.classList.contains('show') && inRect(sidet.getBoundingClientRect(), x, y);
    const onPill = inRect(window.islandBridge ? appPillRect() : getPillRect(), x, y);
    if (collapsedLock && !onPill) { collapsedLock = false; return; }
    if (onTimer) { if (hovering) setHover(false); return; }
    if (!hovering && onPill && SET.open === 'hover') setHover(true);
    else if (hovering && !onPill) setHover(false);
  });
  document.addEventListener('pointerleave', () => { if (!settingsOpen && !uiDrag) setHover(false); });
  pill.addEventListener('click', () => {
    if (settingsOpen) return;
    if (touchOnly) { setHover(!hovering); return; }
    /* الضغط جوه النوتش ما بيقفلهاش */
  });

  /* ---------- العيون (في الوضع الهادي) ---------- */
  const eyeState = eyeEls.map(() => ({ x: 0, y: 0, tx: 0, ty: 0 }));
  let mx = -9999, my = -9999, lastMouse = 0, blinkStart = -1, nextGlance = 0;
  document.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; lastMouse = performance.now(); });
  function scheduleBlink() {
    setTimeout(() => {
      blinkStart = performance.now();
      if (Math.random() < 0.2) setTimeout(() => { blinkStart = performance.now(); }, 260);
      scheduleBlink();
    }, 2000 + Math.random() * 1000);
  }
  scheduleBlink();
  function frame(now) {
    let moved = false;
    if (current === 'idle') {
      const idle = now - lastMouse > 2500;
      if (idle && now > nextGlance) {
        for (const s of eyeState) { s.tx = (Math.random() - 0.5) * 6; s.ty = (Math.random() - 0.5) * 3; }
        nextGlance = now + 2500 + Math.random() * 1500;
      }
      eyeEls.forEach((el, i) => {
        const s = eyeState[i];
        if (!idle) {
          if (!el._r || now - el._t > 250) { el._r = el.getBoundingClientRect(); el._t = now; }
          const r = el._r;
          const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy) || 1;
          const m = Math.min(d / 350, 1) * 2.5;
          s.tx = (dx / d) * m; s.ty = (dy / d) * m;
        }
        s.x += (s.tx - s.x) * 0.28;
        s.y += (s.ty - s.y) * 0.28;
        let sy = 1;
        if (blinkStart >= 0) {
          const p = (now - blinkStart) / 200;
          if (p >= 1) blinkStart = -1; else sy = 1 - 0.92 * Math.sin(Math.PI * p);
        }
        const tf = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) scaleY(${sy.toFixed(2)})`;
        if (el._tf !== tf) { el._tf = tf; el.style.transform = tf; moved = true; }
      });
    }
    // ما يرسمش باستمرار وهو ساكن
    if (moved) requestAnimationFrame(frame); else setTimeout(() => frame(performance.now()), 100);
  }
  requestAnimationFrame(frame);

  /* ---------- Hello بالأقواس كل دقيقتين ---------- */
  function helloArcs() {
    if (current === 'idle' && !hovering) {
      document.getElementById('happy-txt').innerHTML = 'Hello'.split('').map(c => `<span>${c}</span>`).join('');
      temp('happy', 4000);
    }
  }
  document.getElementById('hello-txt').innerHTML = 'Hello'.split('').map(c => `<span>${c}</span>`).join('');

  /* ---------- الوقت ---------- */
  function updateClock() {
    const now = new Date(), L = locale();
    const tEl = document.getElementById('p-time'), dEl = document.getElementById('p-date');
    const nt = now.toLocaleTimeString(L, { hour: 'numeric', minute: '2-digit', hour12: SET.h12 });
    if (tEl.textContent !== nt) { tEl.textContent = nt; tEl.classList.remove('hd-flip'); void tEl.offsetWidth; tEl.classList.add('hd-flip'); }
    dEl.textContent = now.getFullYear() + ' · ' + now.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + now.getDate();
  }
  setInterval(updateClock, 15000);

  /* ---------- المؤقت الجانبي ---------- */
  let timerLeft = 0, timerTotal = 1;
  function drawSide() {
    document.getElementById('side-txt').textContent = fmt(timerLeft);
    document.getElementById('side-fg').style.strokeDashoffset = 87.96 * (1 - timerLeft / timerTotal);
  }
  function startTimer(seconds) {
    clearInterval(timerInt);
    timerTotal = seconds; timerLeft = seconds;
    sidet.classList.remove('show'); void sidet.offsetWidth; sidet.classList.add('show');
    restIdle();
    drawSide();
    timerInt = setInterval(() => {
      timerLeft--; drawSide();
      document.querySelectorAll('.tm-ring').forEach(el => el.classList.toggle('warn', timerLeft <= 10 && timerLeft > 0));
      if (timerLeft <= 0) {
        clearInterval(timerInt);
        sidet.classList.remove('show');
        playTone(SET.tone);
        notif(T('timerDone'), T('timeUp'));
      }
    }, 1000);
  }

  /* ---------- إشعارات وحالات ---------- */
  function notif(title, body) {
    document.getElementById('n-title').textContent = title;
    document.getElementById('n-body').textContent = body;
    put(document.getElementById('n-ico'), ICONS.alarm);
    playTone(SET.tone);
    temp('notif', 4000);
    document.getElementById('v-notif').classList.add('pop');
  }
  function showInfo(icon, title, sub, ms, isErr) {
    const ico = document.getElementById('i-ico');
    put(ico, icon);
    ico.classList.toggle('err', !!isErr);
    document.getElementById('i-title').textContent = title;
    document.getElementById('i-sub').textContent = sub;
    temp('info', ms);
  }
  // الأحداث دي بتيجي من نسخة الكمبيوتر لما الصوت أو الإضاءة أو الواي فاي أو البلوتوث يتغيروا من أي مكان (كيبورد أو إعدادات)
  const SYS_EV = { volume: ['spk', 'Volume'], brightness: ['sun', 'Brightness'], wifi: ['wifi', 'Wi-Fi'], bluetooth: ['bt', 'Bluetooth'], airplane: ['plane', 'Airplane mode'] };
  function systemEvent(kind, value) {
    const m = SYS_EV[kind];
    if (!m) return;
    const sub = typeof value === 'boolean' ? (value ? 'On' : 'Off') : Math.round(value) + '%';
    showInfo(ICONS[m[0]], m[1], sub, 1800);
  }
  window.systemEvent = systemEvent;
  function alarm() { showInfo(ICONS.alarm, T('alarmTitle'), T('alarmSub'), 3500); }
  function charge() { document.getElementById('charge-txt').textContent = T('charging'); temp('charge', 3000); }

  document.addEventListener('selectstart', (e) => { if (!(e.target.closest && e.target.closest('input'))) e.preventDefault(); });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- الصفحات: نصوص وحالة ---------- */
  const PAGES = 11;
  const PKEYS = ['home', 'music', 'cal', 'tasks', 'alarm', 'timer', 'batt', 'clip', 'rem', 'notif', 'worship'];
  const PCOL = ['#0a84ff', '#ff375f', '#ff453a', '#30d158', '#ff9f0a', '#bf5af2', '#64d2ff', '#ffd60a', '#5e5ce6', '#ff2d55', '#34c759'];
  const I18N = {
    ar: { home: 'الرئيسية', music: 'الموسيقى', cal: 'التاريخ', tasks: 'المهام', alarm: 'المنبه', timer: 'المؤقت', batt: 'البطارية', clip: 'الحافظة', rem: 'التذكير', notif: 'الإشعارات', worship: 'العبادة', gear: 'الإعدادات', lock: 'قفل', shut: 'إيقاف التشغيل', shutQ: 'تقفل الجهاز؟ هيتقفل الكمبيوتر بالكامل.', yes: 'أيوه', no: 'لأ', demoAct: 'في نسخة الكمبيوتر بيتنفذ فعلاً',
      notifCount: 'إشعار', demo: 'تجربة', clearAll: 'مسح الكل', notifEmpty: 'لا توجد إشعارات', now: 'الآن', copied: 'تم النسخ', delete: 'حذف',
      dWinT: 'Windows', dWinB: 'تم تحديث الجهاز', dClT: 'Claude', dClB: 'تم الانتهاء من المهمة', dWaT: 'WhatsApp', dWaB: 'رسالة جديدة',
      srcWin: 'Windows', srcClaude: 'Claude', srcWa: 'WhatsApp', srcShow: 'مصادر الإشعارات', pagesShow: 'صفحات اختيارية',
      showBatt: 'إظهار صفحة البطارية', showWor: 'إظهار صفحة العبادة', islam: 'الإسلام', city: 'المدينة، الدولة', refresh: 'تحديث',
      worOff: 'فعّل "الإسلام" عشان تظهر المواقيت', worErr: 'تعذر تحميل المواقيت. تأكد من الإنترنت', worLoading: 'جاري التحميل...',
      Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء',
      today: 'اليوم', done: 'منجزة', doneLbl: 'منجزة', showDone: 'إظهار المنجزة', addTask: '+ مهمة', newTask: 'اكتب المهمة',
      tasksEmpty: 'مساحة لما تريد إنجازه', task: 'مهمة', alarmOn: 'تفعيل المنبه', alarmSetFor: 'المنبه على', alarmOff: 'المنبه مقفول',
      label: 'اسم التنبيه', min: 'د', alarmRing: 'المنبه يرن', alarmName: 'منبه',
      start: 'ابدأ', stop: 'إيقاف', weekSat: 'الأسبوع يبدأ السبت', weekMon: 'الأسبوع يبدأ الاثنين', timerName: 'اسم المؤقت',
      hr: 'ساعات', mn: 'دقايق', sc: 'ثواني', remOn: 'تذكير دوري', remPh: 'نص التذكير', remTitle: 'تذكير', remDefault: 'حان وقت الراحة',
      clipCount: 'عنصر محفوظ', clipPh: 'اكتب أو الصق نص', add: 'إضافة', clear: 'مسح الكل', clipEmpty: 'الحافظة فاضية. أي نص تنسخه يتحط هنا لمدة 24 ساعة',
      left: 'متبقي', hrShort: 'س', barShow: 'الشريط وهو مقفول', showClock: 'الساعة', showDate: 'التاريخ واليوم',
      barStat: 'إحصائية واحدة تظهر', barPos: 'مكانها', leftSide: 'شمال', rightSide: 'يمين', none: 'بدون',
      ram: 'RAM', ssd: 'SSD', gpu: 'GPU', cpu: 'CPU',
      demoNote: 'القيم هنا تجريبية في هذه النسخة، والقيم الحقيقية تظهر في نسخة الكمبيوتر.' },
    en: { home: 'Home', music: 'Music', cal: 'Date', tasks: 'Tasks', alarm: 'Alarm', timer: 'Timer', batt: 'Battery', clip: 'Clipboard', rem: 'Reminder', notif: 'Notifications', worship: 'Worship', gear: 'Settings', lock: 'Lock', shut: 'Shut down', shutQ: 'Shut down the computer?', yes: 'Yes', no: 'No', demoAct: 'Runs for real in the desktop app',
      notifCount: 'notifications', demo: 'Demo', clearAll: 'Clear all', notifEmpty: 'No notifications', now: 'now', copied: 'Copied', delete: 'Delete',
      dWinT: 'Windows', dWinB: 'Device updated', dClT: 'Claude', dClB: 'Task finished', dWaT: 'WhatsApp', dWaB: 'New message',
      srcWin: 'Windows', srcClaude: 'Claude', srcWa: 'WhatsApp', srcShow: 'Notification sources', pagesShow: 'Optional pages',
      showBatt: 'Show battery page', showWor: 'Show worship page', islam: 'Islam', city: 'City, country', refresh: 'Refresh',
      worOff: 'Turn on "Islam" to show prayer times', worErr: 'Could not load times. Check your internet', worLoading: 'Loading...',
      Fajr: 'Fajr', Sunrise: 'Sunrise', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha',
      today: 'Today', done: 'done', doneLbl: 'done', showDone: 'Show done', addTask: '+ Task', newTask: 'Write a task',
      tasksEmpty: 'Space for what you want to finish', task: 'Task', alarmOn: 'Alarm on', alarmSetFor: 'Alarm set for', alarmOff: 'Alarm is off',
      label: 'Label', min: 'min', alarmRing: 'Alarm', alarmName: 'Alarm',
      start: 'Start', stop: 'Stop', weekSat: 'Week starts Sat', weekMon: 'Week starts Mon', timerName: 'Timer name',
      hr: 'hours', mn: 'min', sc: 'sec', remOn: 'Repeat reminder', remPh: 'Reminder text', remTitle: 'Reminder', remDefault: 'Time for a break',
      clipCount: 'saved', clipPh: 'Type or paste text', add: 'Add', clear: 'Clear all', clipEmpty: 'Clipboard is empty. Any text you copy lands here for 24 hours',
      left: 'left', hrShort: 'h', barShow: 'Bar when collapsed', showClock: 'Clock', showDate: 'Date and day',
      barStat: 'One stat to show', barPos: 'Position', leftSide: 'Left', rightSide: 'Right', none: 'None',
      ram: 'RAM', ssd: 'SSD', gpu: 'GPU', cpu: 'CPU',
      demoNote: 'Values here are demo values in this build. Real values appear in the desktop app.' }
  };
  const tr = k => I18N[SET.lang][k];
  const locale = () => 'en-US';
  const escH = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad2 = n => String(n).padStart(2, '0');
  const ST = {
    calY: new Date().getFullYear(), calM: new Date().getMonth(), weekSat: true,
    showDone: true, ring: true,
    tasks: [],
    alarms: [{ h: 7, m: 0, on: false, label: '', fired: '' }], ai: 0,
    rem: { on: false, sec: 1800, text: '', saved: '', customs: [], unit: 'sec', adding: false, last: Date.now() },
    timer: { h: 0, m: 1, s: 0, name: '' },
    batt: { real: null },
    clips: [],
    bar: { clock: true, date: true, stat: 'none', statPos: 'left' },
    stats: { ram: null, cpu: null, gpu: null, ssd: null },
    notifs: [],
    src: { win: true, claude: true, wa: true },
    worship: { visible: true, on: true, city: 'Alexandria, Egypt', lat: 31.2001, lon: 29.9187, times: null, tz: '', cache: null, fetching: false, day: '', err: false, q: '', results: [], pick: null },
    showBatt: false,
    liked: false
  };
  const MAXV = { h: 23, m: 59, s: 59 };
  const ICO = {
    ram:  '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 17v3M11 17v3M15 17v3M19 17v3M7 7V4M11 7V4M15 7V4M19 7V4"/></svg>',
    ssd:  '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h4M15 15h2"/></svg>',
    gpu:  '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="8" cy="12" r="2.5"/><circle cx="16" cy="12" r="2.5"/></svg>',
    cpu:  '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/></svg>',
    none: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5 5l14 14"/></svg>'
  };
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
  const ICO2 = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><path d="M17 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/></svg>'
  };
  const PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const DEMO = [['win', 'dWinT', 'dWinB'], ['claude', 'dClT', 'dClB'], ['wa', 'dWaT', 'dWaB']];
  const SRC_COL = { win: '#0a84ff', claude: '#d97757', wa: '#25d366' };
  let NID = 0;

  const goTo = n => goPage(n, n > page ? 'left' : 'right');
  function updatePageTitle() {
    document.getElementById('ph-title').textContent = tr(PKEYS[page - 1]);
    pill.style.setProperty('--pc', PCOL[page - 1]);
  }
  function hasInfo() { return ST.bar.clock || ST.bar.date || ST.bar.stat !== 'none'; }
  function togRow(k, lbl) {
    return `<div class="mrow"><span>${lbl}</span><button class="msw${ST.bar[k] ? ' on' : ''}" onclick="togBar('${k}')"></button></div>`;
  }
  function statBtn(v, label, ico) {
    return `<button class="sbox${ST.bar.stat === v ? ' on' : ''}" onclick="setBar('stat','${v}')"><span class="sico">${ico}</span><span>${label}</span></button>`;
  }
  function barPosChip(v, label) {
    return `<button class="chip${ST.bar.statPos === v ? ' active' : ''}" onclick="setBar('statPos','${v}')">${label}</button>`;
  }
  function togBar(k) { ST.bar[k] = !ST.bar[k]; applyBar(); renderSettings(); }
  function setBar(k, v) { ST.bar[k] = v; applyBar(); renderSettings(); }
  function applyBar() {
    document.querySelector('.phead .c').classList.toggle('off', !ST.bar.clock);
    document.querySelector('.phead .r').classList.toggle('off', !ST.bar.date);
    if (current === 'idle') pill.classList.toggle('idle-info', hasInfo());
    renderBar();
  }
  // الشريط وهو مقفول: الساعة في النص، والتاريخ على جنب، والإحصائية المختارة على الجنب التاني
  let rMode = null;
  function renderBar() {
    const B = ST.bar, now = new Date();
    const clock = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: SET.h12 });
    const dateTxt = now.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + now.getDate();
    document.getElementById('ib-l').textContent = B.date ? dateTxt : '';
    document.getElementById('ib-c').textContent = B.clock ? clock : '';
    const R = document.getElementById('ib-r');
    const mode = (song && playing) ? 'music' : (B.stat && B.stat !== 'none') ? 'stat' : ((window.islandBridge && song) ? 'music' : 'none');
    if (mode !== rMode) {
      rMode = mode;
      R.innerHTML = mode === 'music'
        ? '<span class="wave"><i></i><i></i><i></i><i></i><i></i></span>'
        : mode === 'stat' ? '<span class="stat"></span>' : '';
    }
    if (mode === 'music') { const wv = R.querySelector('.wave'); if (wv) wv.classList.toggle('still', !playing); }
    if (mode === 'stat') {
      { const v = ST.stats[B.stat]; R.querySelector('.stat').textContent = `${tr(B.stat)} ${v == null ? '—' : Math.round(v) + '%'}`; }
    }
  }

  /* ---------- التاريخ ---------- */
  function renderCal() {
    const el = document.getElementById('pg3'), L = locale(), today = new Date();
    const first = new Date(ST.calY, ST.calM, 1);
    const days = new Date(ST.calY, ST.calM + 1, 0).getDate();
    const off = ST.weekSat ? (first.getDay() + 1) % 7 : (first.getDay() + 6) % 7;
    const wd = new Intl.DateTimeFormat(L, { weekday: 'narrow' });
    let cells = '';
    for (let k = 0; k < 7; k++) cells += `<span class="h">${wd.format(new Date(2024, 0, ST.weekSat ? 6 + k : 1 + k))}</span>`;
    for (let i = 0; i < 42; i++) {
      const n = i - off + 1;
      if (n < 1 || n > days) { cells += '<span class="c"></span>'; continue; }
      const isT = today.getFullYear() === ST.calY && today.getMonth() === ST.calM && today.getDate() === n;
      cells += `<span class="c${isT ? ' t' : ''}">${n}</span>`;
    }
    el.innerHTML = `<div class="stg">
      <div class="cal-l">
        <span class="cal-wd">${new Intl.DateTimeFormat(L, { weekday: 'long' }).format(today)}</span>
        <b class="cal-big">${today.getDate()}</b>
        <span class="cal-my">${new Intl.DateTimeFormat(L, { month: 'long', year: 'numeric' }).format(today)}</span>
      </div>
      <div class="cal-r">
        <div class="cal-top">
          <button class="pbtn" data-act="cal-prev">‹</button>
          <b>${new Intl.DateTimeFormat(L, { month: 'long', year: 'numeric' }).format(first)}</b>
          <button class="pbtn" data-act="cal-next">›</button>
          <button class="mchip" data-act="cal-today">${tr('today')}</button>
          <button class="mchip" data-act="cal-week">${ST.weekSat ? tr('weekSat') : tr('weekMon')}</button>
        </div>
        <div class="cal-grid">${cells}</div>
      </div>
    </div>`;
  }

  /* ---------- المهام ---------- */
  function renderTasks() {
    const n = ST.tasks.length, done = ST.tasks.filter(t => t.d).length;
    const pct = n ? (done / n) * 100 : 0;
    let rows = '';
    ST.tasks.forEach((t, i) => {
      if (!ST.showDone && t.d) return;
      rows += `<div class="trow${t.d ? ' done' : ''}">
        <button class="chk" data-act="task-chk" data-i="${i}">${CHECK}</button>
        <input data-in="task" data-i="${i}" value="${escH(t.t)}" placeholder="${tr('newTask')}">
        <button class="ok" data-act="task-ok" data-i="${i}">✓</button>
        <button class="mchip" data-act="task-del" data-i="${i}">×</button>
      </div>`;
    });
    document.getElementById('pg4').innerHTML = `<div class="stg tk2">
      <div class="tk-side">
        <div class="tk-wrap"><div class="tk-ring" style="--tkp:${pct}"></div><div class="tk-txt"><b>${done}/${n}</b><span>${tr('doneLbl')}</span></div></div>
        <button class="mchip on" data-act="task-add">${tr('addTask')}</button>
        <button class="mchip${ST.showDone ? ' on' : ''}" data-act="task-showdone">${tr('showDone')}</button>
      </div>
      <div class="tk-box"><div class="tlist">${rows || `<div class="tempty">${tr('tasksEmpty')}</div>`}</div></div>
    </div>`;
  }

  let allDoneWas = false;
  function taskBurst() {
    const wrap = document.querySelector('#pg4 .tk-wrap'); if (!wrap) return;
    const cols = ['#30d158', '#ffd60a', '#64d2ff', '#ff375f', '#bf5af2'];
    for (let i = 0; i < 18; i++) {
      const c = document.createElement('i'); c.className = 'conf';
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 50;
      c.style.setProperty('--x', (Math.cos(a) * d).toFixed(1) + 'px');
      c.style.setProperty('--y', (Math.sin(a) * d).toFixed(1) + 'px');
      c.style.setProperty('--c', cols[i % cols.length]);
      wrap.appendChild(c); setTimeout(() => c.remove(), 1000);
    }
  }
  function updateTasks() {
    const ring = document.querySelector('#pg4 .tk-ring');
    if (!ring) { renderTasks(); return; }
    const n = ST.tasks.length, done = ST.tasks.filter(t => t.d).length;
    ring.style.setProperty('--tkp', n ? (done / n) * 100 : 0);
    document.querySelector('#pg4 .tk-txt b').textContent = `${done}/${n}`;
    if (n && done === n && !allDoneWas) taskBurst();
    allDoneWas = !!(n && done === n);
    document.querySelectorAll('#pg4 .chk').forEach(c => {
      const t = ST.tasks[+c.dataset.i];
      if (t) c.closest('.trow').classList.toggle('done', t.d);
    });
  }

  /* ---------- المنبه ---------- */
  function renderAlarm() {
    const L = ST.alarms, A = L[ST.ai] || L[0];
    const col = (v, act, step) => `<div class="acol"><button class="stp" data-act="${act}" data-v="${step}">▲</button><b>${pad2(v)}</b><button class="stp" data-act="${act}" data-v="${-step}">▼</button></div>`;
    const pills = L.map((a, i) => `<button class="apill${i === ST.ai ? ' on' : ''}${a.on ? ' live' : ''}" data-act="al-sel" data-i="${i}">${pad2(a.h)}:${pad2(a.m)}</button>`).join('')
      + (L.length < 3 ? `<button class="apill add" data-act="al-add">+</button>` : '');
    document.getElementById('pg5').innerHTML = `<div class="stg al${A.on ? ' on' : ''}">
      <div class="al-side"><div class="apills">${pills}</div>${L.length > 1 ? `<button class="mchip" data-act="al-del">${tr('delete')}</button>` : ''}</div>
      <div class="al-time">${col(A.h, 'al-h', 1)}<span class="colon">:</span>${col(A.m, 'al-m', 5)}</div>
      <div class="al-set">
        <div class="mrow"><span class="lbl">${tr('alarmOn')}</span><button class="msw${A.on ? ' on' : ''}" data-act="al-on"></button></div>
        <input class="minp" data-in="label" value="${escH(A.label)}" placeholder="${tr('label')}">
        <div class="al-hint">${A.on ? tr('alarmSetFor') + ' ' + pad2(A.h) + ':' + pad2(A.m) : tr('alarmOff')}</div>
      </div>
    </div>`;
  }

  /* ---------- التذكير ---------- */
  function remLabel(sec) {
    if (sec % 3600 === 0) return `${sec / 3600} ${X('hr')}`;
    if (sec % 60 === 0) return `${sec / 60} ${tr('min')}`;
    return `${sec} ${X('sec')}`;
  }
  function saveRem() {
    ST.rem.saved = (ST.rem.text || '').trim();
    ST.rem.text = ST.rem.saved;
    ST.rem.last = Date.now();
    renderRem();
  }
  function renderRem() {
    const R = ST.rem, base = [900, 1800, 3600];
    const list = base.concat(R.customs.filter(c => !base.includes(c)));
    const chips = list.map(s => `<button class="mchip${R.sec === s ? ' on' : ''}" data-act="rem-every" data-v="${s}">${remLabel(s)}${base.includes(s) ? '' : `<i data-act="rem-del" data-v="${s}">×</i>`}</button>`).join('')
      + `<button class="mchip plus" data-act="rem-plus" aria-label="+">+</button>`;
    const adder = `<div class="rm-add"><input class="minp num" id="rm-num" type="number" min="1" max="999" value="20" inputmode="numeric"><div class="seg unit">${['sec', 'min', 'hr'].map(u => `<button class="mchip${(R.unit || 'sec') === u ? ' on' : ''}" data-act="rem-unit" data-v="${u}">${u === 'min' ? tr('min') : X(u)}</button>`).join('')}</div><button class="wok" data-act="rem-addok">✓</button><button class="wno" data-act="rem-addno">✕</button></div>`;
    const dirty = (R.text || '').trim() !== (R.saved || '');
    document.getElementById('pg9').innerHTML = `<div class="stg rm">
      <div class="tm-ring rm-ring">
        <svg viewBox="0 0 112 112"><circle class="bg" cx="56" cy="56" r="50"/><circle class="fg" id="rm-fg" cx="56" cy="56" r="50" stroke-dasharray="314.16" stroke-dashoffset="314.16" transform="rotate(-90 56 56)"/></svg>
        <b id="rm-txt">--:--</b>
      </div>
      <div class="rm-set">
        <div class="mrow"><span class="lbl">${tr('remOn')}</span><button class="msw${R.on ? ' on' : ''}" data-act="rem-on"></button></div>
        ${R.adding ? adder : `<div class="seg">${chips}</div>`}
        <div class="rm-text"><input class="minp" data-in="remtext" value="${escH(R.text)}" placeholder="${tr('remPh')}"><button class="wok rm-save${dirty ? ' show' : ''}" data-act="rem-save" aria-label="save">✓</button></div>
      </div>
    </div>`;
    updateRemView();
  }
  function updateRemView() {
    const txt = document.getElementById('rm-txt'), fg = document.getElementById('rm-fg');
    if (!txt || !fg) return;
    const total = ST.rem.sec * 1000, elapsed = Math.min(total, Date.now() - ST.rem.last);
    txt.textContent = ST.rem.on ? fmtT(Math.ceil((total - elapsed) / 1000)) : '--:--';
    fg.style.strokeDashoffset = ST.rem.on ? 314.16 * (1 - (total - elapsed) / total) : 314.16;
  }
  setInterval(() => { if (page === 11 && !(document.activeElement && document.activeElement.dataset.in)) renderWorship(); }, 30000);
  document.addEventListener('pointermove', (e) => {
    document.querySelectorAll('#pg11 .nx').forEach((el) => {
      const r = el.getBoundingClientRect(), m = 34;
      const near = e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
      if (near) {
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
        el.classList.add('near');
      } else el.classList.remove('near');
    });
  });
  let pingT = 0;
  function pingPage(pgNo, title, body) {
    playTone(SET.tone);
    goPage(pgNo, 'left');
    temp('ctrl', 7000);
    const el = document.getElementById('ping');
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = body;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(pingT); pingT = setTimeout(() => el.classList.remove('show'), 6500);
  }
  function checkAlarm() {
    const d = new Date(), key = d.toDateString();
    ST.alarms.forEach(A => {
      if (A.on && A.fired !== key && d.getHours() === A.h && d.getMinutes() === A.m) {
        A.fired = key;
        pingPage(5, tr('alarmRing'), (A.label || tr('alarmName')) + ' · ' + pad2(A.h) + ':' + pad2(A.m));
      }
    });
    if (ST.rem.on && Date.now() - ST.rem.last >= ST.rem.sec * 1000) {
      ST.rem.last = Date.now();
      pingPage(9, tr('remTitle'), ST.rem.saved || tr('remDefault'));
    }
  }

  /* ---------- المؤقت ---------- */
  const timerSecOf = () => ST.timer.h * 3600 + ST.timer.m * 60 + ST.timer.s;
  function fmtT(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h > 0 ? `${pad2(h)}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
  }
  function renderTimerPage() {
    const T_ = ST.timer;
    const col = (v, k, step) => `<div class="acol">
      <button class="stp" data-act="tm-step" data-k="${k}" data-v="${step}">▲</button><b>${pad2(v)}</b><button class="stp" data-act="tm-step" data-k="${k}" data-v="${-step}">▼</button>
      <span class="ulab">${tr(k === 'h' ? 'hr' : k === 'm' ? 'mn' : 'sc')}</span></div>`;
    document.getElementById('pg6').innerHTML = `<div class="stg tmr">
      <div class="tm-ring">
        <svg viewBox="0 0 112 112"><circle class="bg" cx="56" cy="56" r="50"/><circle class="fg" id="tm-fg" cx="56" cy="56" r="50" stroke-dasharray="314.16" stroke-dashoffset="0" transform="rotate(-90 56 56)"/></svg>
        <b id="tm-txt">00:00</b>
      </div>
      <div class="tm-set">
        <div class="tm-pick">${col(T_.h, 'h', 1)}<span class="colon">:</span>${col(T_.m, 'm', 1)}<span class="colon">:</span>${col(T_.s, 's', 1)}</div>
        <input class="minp" data-in="tname" value="${escH(T_.name)}" placeholder="${tr('timerName')}">
        <div class="mrow"><button class="mchip on" data-act="tm-go">${tr('start')}</button><button class="mchip" data-act="tm-stop">${tr('stop')}</button></div>
      </div>
    </div>`;
    updateTimerView();
  }
  function updateTimerView() {
    const txt = document.getElementById('tm-txt'), fg = document.getElementById('tm-fg');
    if (!txt || !fg) return;
    const running = timerLeft > 0;
    const total = running ? Math.max(1, timerTotal) : Math.max(1, timerSecOf());
    const left = running ? timerLeft : timerSecOf();
    txt.textContent = fmtT(left);
    fg.style.strokeDashoffset = 314.16 * (1 - left / total);
  }

  /* ---------- البطارية ---------- */
  function battInfo() {
    const r = ST.batt.real;
    if (!r) return { l: 100, c: true, src: tr('desktop') };
    return { l: Math.round(r.l * 100), c: r.c, src: tr(r.c ? 'plugged' : 'battOnly') };
  }
  function renderBatt() {
    const b = battInfo();
    document.getElementById('pg7').innerHTML = `<div class="stg bat">
      <div class="bt-vis${b.c ? ' chg' : ''}"><div class="bt-fill" id="bt-fill"></div></div>
      <div class="bt-info"><b id="bt-pct"></b><span class="src">${b.src}</span></div>
    </div>`;
    battUpdate();
  }
  function battUpdate() {
    const b = battInfo(), f = document.getElementById('bt-fill'), p = document.getElementById('bt-pct');
    if (!f || !p) return;
    f.style.height = (b.l * 0.9) + '%';
    p.textContent = b.l + '%';
  }

  /* ---------- الحافظة: 24 ساعة ---------- */
  const DAY = 86400000;
  function pruneClips() { const now = Date.now(); ST.clips = ST.clips.filter(c => now - c.ts < DAY); }
  function addClip(text) {
    ST.clips.unshift({ t: text, ts: Date.now() });
    ST.clips = ST.clips.slice(0, 60);
    if (page === 8) renderClip();
  }
  function renderClip() {
    pruneClips();
    const items = ST.clips.map((c, i) => {
      const hrs = Math.max(0, Math.ceil((DAY - (Date.now() - c.ts)) / 3600000));
      return `<div class="clip-item"><span class="ct">${escH(c.t)}</span><span class="cage">${tr('left')} ${hrs}${tr('hrShort')}</span><button class="mchip" data-act="clip-del" data-i="${i}">×</button></div>`;
    }).join('');
    document.getElementById('pg8').innerHTML = `<div class="stg clipw">
      <div class="clip-head">
        <b>${ST.clips.length}</b><span>${tr('clipCount')}</span><span class="sp"></span>
        <input class="minp" id="clip-in" placeholder="${tr('clipPh')}">
        <button class="mchip on" data-act="clip-add">${tr('add')}</button>
        <button class="mchip" data-act="clip-clear">${tr('clear')}</button>
      </div>
      <div class="clip-list">${items || `<div class="tempty">${tr('clipEmpty')}</div>`}</div>
    </div>`;
  }

  /* ---------- الموسيقى: الدايرة ---------- */
  function applyRing() {
    document.getElementById('mring').classList.toggle('off', !ST.ring);
    document.getElementById('btn-ring').classList.toggle('on', ST.ring);
  }

  function renderPage(n) {
    if (n === 3) renderCal();
    else if (n === 4) renderTasks();
    else if (n === 5) renderAlarm();
    else if (n === 6) renderTimerPage();
    else if (n === 7) renderBatt();
    else if (n === 8) renderClip();
    else if (n === 9) renderRem();
    else if (n === 10) renderNotif();
    else if (n === 11) { renderWorship(); if (ST.worship.on) fetchTimes(); }
  }
  function renderAll() { renderCal(); renderTasks(); renderAlarm(); renderTimerPage(); renderBatt(); renderClip(); renderRem(); renderNotif(); renderWorship(); applyRing(); }

  /* ---------- الأحداث داخل الصفحات ---------- */
  function onPagesClick(e) {
    if (e.target.closest('input')) { e.stopPropagation(); return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    e.stopPropagation();
    const a = el.dataset.act, v = el.dataset.v, i = +el.dataset.i;
    switch (a) {
      case 'ring': ST.ring = !ST.ring; applyRing(); break;
      case 'cal-prev': ST.calM--; if (ST.calM < 0) { ST.calM = 11; ST.calY--; } renderCal(); break;
      case 'cal-next': ST.calM++; if (ST.calM > 11) { ST.calM = 0; ST.calY++; } renderCal(); break;
      case 'cal-today': { const d = new Date(); ST.calY = d.getFullYear(); ST.calM = d.getMonth(); renderCal(); break; }
      case 'cal-week': ST.weekSat = !ST.weekSat; renderCal(); break;
      case 'task-ok': document.activeElement && document.activeElement.blur(); break;
      case 'task-add': {
        ST.tasks.push({ t: '', d: false }); renderTasks();
        const inp = document.querySelector(`#pg4 input[data-i="${ST.tasks.length - 1}"]`);
        if (inp) inp.focus();
        break;
      }
      case 'task-chk': ST.tasks[i].d = !ST.tasks[i].d; updateTasks(); break;
      case 'task-del': ST.tasks.splice(i, 1); renderTasks(); break;
      case 'task-showdone': ST.showDone = !ST.showDone; renderTasks(); break;
      case 'al-h': { const A = ST.alarms[ST.ai]; A.h = (A.h + (+v) + 24) % 24; renderAlarm(); break; }
      case 'al-sel': ST.ai = i; renderAlarm(); break;
      case 'al-add': if (ST.alarms.length < 3) { ST.alarms.push({ h: 8, m: 0, on: false, label: '', fired: '' }); ST.ai = ST.alarms.length - 1; renderAlarm(); } break;
      case 'al-del': if (ST.alarms.length > 1) { ST.alarms.splice(ST.ai, 1); ST.ai = 0; renderAlarm(); } break;
      case 'al-m': { const A = ST.alarms[ST.ai]; A.m = (A.m + (+v) + 60) % 60; renderAlarm(); break; }
      case 'al-on': { const A = ST.alarms[ST.ai]; A.on = !A.on; A.fired = ''; renderAlarm(); break; }
      case 'rem-on': ST.rem.on = !ST.rem.on; ST.rem.last = Date.now(); renderRem(); break;
      case 'rem-every': ST.rem.sec = +v; ST.rem.last = Date.now(); renderRem(); break;
        case 'rem-plus': ST.rem.adding = true; renderRem(); { const n = document.getElementById('rm-num'); if (n) { n.focus(); n.select(); } } break;
        case 'rem-unit': ST.rem.unit = v; document.querySelectorAll('.rm-add [data-act="rem-unit"]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); break;
        case 'rem-addok': {
          const n = +document.getElementById('rm-num').value, mul = { sec: 1, min: 60, hr: 3600 }[ST.rem.unit || 'sec'], sec = Math.round(n * mul);
          if (sec >= 5 && sec <= 86400) {
            if (![900, 1800, 3600].includes(sec) && !ST.rem.customs.includes(sec)) ST.rem.customs.push(sec);
            ST.rem.sec = sec; ST.rem.last = Date.now(); ST.rem.adding = false;
          }
          renderRem(); break;
        }
        case 'rem-addno': ST.rem.adding = false; renderRem(); break;
        case 'rem-del': ST.rem.customs = ST.rem.customs.filter(c => c !== +v); if (ST.rem.sec === +v) ST.rem.sec = 1800; renderRem(); break;
        case 'rem-save': saveRem(); break;
      case 'tm-step': {
        const k = el.dataset.k, max = MAXV[k] + 1;
        ST.timer[k] = (ST.timer[k] + (+v) + max) % max;
        renderTimerPage(); break;
      }
      case 'tm-go': if (timerSecOf() > 0) { startTimer(timerSecOf()); setMode('ctrl'); updateTimerView(); } break;
      case 'tm-stop': clearInterval(timerInt); timerLeft = 0; sidet.classList.remove('show'); updateTimerView(); break;
      case 'heart': ST.liked = !ST.liked; document.getElementById('btn-heart').classList.toggle('on', ST.liked); break;
      case 'nt-x': {
        const nid = +el.dataset.nid, node = el.closest('.nt-item');
        if (node) node.classList.add('out');
        setTimeout(() => { ST.notifs = ST.notifs.filter(n => n.id !== nid); renderNotif(); }, 300);
        break;
      }
      case 'nt-demo': { const d = DEMO[NID % DEMO.length]; addNotif(d[0], tr(d[1]), tr(d[2])); break; }
      case 'nt-clear': ST.notifs = []; renderNotif(); break;
      case 'wor-on': ST.worship.on = !ST.worship.on; if (ST.worship.on) fetchTimes(); else renderWorship(); break;
      case 'wor-refresh': ST.worship.times = null; ST.worship.cache = null; fetchTimes(); break;
      case 'wor-close': ST.worship.visible = false; applyVisibility(); break;
      case 'clip-add': {
        const inp = document.getElementById('clip-in');
        if (inp && inp.value.trim()) { addClip(inp.value.trim()); inp.value = ''; renderClip(); }
        break;
      }
      case 'clip-del': ST.clips.splice(i, 1); renderClip(); break;
      case 'clip-clear': ST.clips = []; renderClip(); break;
    }
  }
  function onPagesInput(e) {
    const t = e.target, k = t.dataset.in;
    if (!k) return;
    if (k === 'task') ST.tasks[+t.dataset.i].t = t.value;
    else if (k === 'label') ST.alarms[ST.ai].label = t.value;
    else if (k === 'remtext') { ST.rem.text = t.value; const sb = document.querySelector('.rm-save'); if (sb) sb.classList.toggle('show', t.value.trim() !== (ST.rem.saved || '')); }
    else if (k === 'tname') ST.timer.name = t.value;
    else if (k === 'city') ST.worship.city = t.value;
  }

  /* ---------- نسخ: يتحط في الحافظة ---------- */
  document.addEventListener('copy', () => {
    const a = document.activeElement;
    let t = '';
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) t = a.value.substring(a.selectionStart || 0, a.selectionEnd || 0);
    else t = String(window.getSelection());
    if (t.trim()) { addClip(t.trim()); notif(tr('copied'), t.trim().slice(0, 60)); }
  });

  /* ---------- الصفحات المرئية والتنقل ---------- */
  function visPages() {
    const L = [1, 2, 3, 4, 5, 6];
    if (ST.showBatt) L.push(7);
    L.push(8, 9, 10);
    if (ST.worship.visible) L.push(11);
    return L;
  }
  function renderDots() {
    const dotsEl = document.getElementById('dots');
    dotsEl.querySelectorAll('.d').forEach(n => n.remove());
    visPages().forEach(() => {
      const d = document.createElement('span');
      d.className = 'd';
      dotsEl.insertBefore(d, document.getElementById('dot-ind'));
    });
  }
  function applyVisibility() {
    document.getElementById('ni-batt').style.display = ST.showBatt ? '' : 'none';
    document.getElementById('ni-worship').style.display = ST.worship.visible ? '' : 'none';
    renderDots();
    if (!visPages().includes(page)) goPage(1, 'right');
    moveIndicator();
  }
  function stepPage(d, cycle) {
    const L = visPages(), i = L.indexOf(page);
    const ni = cycle ? (i + 1) % L.length : Math.min(L.length - 1, Math.max(0, i + d));
    if (L[ni] === page) return;
    goPage(L[ni], (d > 0 || cycle) ? 'left' : 'right');
  }
  function togShowBatt() { ST.showBatt = !ST.showBatt; applyVisibility(); renderSettings(); }
  function togWorVis() { ST.worship.visible = !ST.worship.visible; applyVisibility(); renderSettings(); }
  function togSrc(k) { ST.src[k] = !ST.src[k]; renderNotif(); renderSettings(); }
  function srcRow(k, l) {
    return `<div class="mrow"><span>${l}</span><button class="msw${ST.src[k] ? ' on' : ''}" onclick="togSrc('${k}')"></button></div>`;
  }

  /* ---------- الإشعارات ---------- */
  // الإشعارات الحقيقية (ويندوز، كلود، واتساب) بتيجي من نسخة الكمبيوتر عن طريق window.addNotification
  function addNotif(src, title, body) {
    ST.notifs.unshift({ id: ++NID, src, title, body, ts: Date.now() });
    ST.notifs = ST.notifs.slice(0, 60);
    notif(title, body);
    if (page === 10) renderNotif();
  }
  window.addNotification = addNotif;
  function agoTxt(ts) {
    const m = Math.floor((Date.now() - ts) / 60000);
    return m < 1 ? tr('now') : `${m} ${tr('min')}`;
  }
  function renderNotif() {
    const list = ST.notifs;
    const items = list.map(n => `<div class="nt-item" style="--sc:${SRC_COL[n.src]}">
        <div class="nt-body"><b>${escH(n.title)}</b><span>${escH(n.body)}</span></div>
        <span class="nt-time">${agoTxt(n.ts)}</span>
        <button class="mchip" data-act="nt-x" data-nid="${n.id}">×</button></div>`).join('');
    document.getElementById('pg10').innerHTML = `<div class="stg nt">
      <div class="nt-head"><b>${list.length}</b><span>${tr('notifCount')}</span><span style="flex:1"></span>
        <button class="mchip" data-act="nt-demo">${tr('demo')}</button>
        <button class="mchip" data-act="nt-clear">${tr('clearAll')}</button></div>
      <div class="nt-list">${items || `<div class="tempty">${tr('notifEmpty')}</div>`}</div></div>`;
  }

  /* ---------- العبادة: مواقيت الصلاة ---------- */
  const WT = {
    ar: { off: 'العبادة مقفولة. فعّلها من الإعدادات.', next: 'الصلاة القادمة', in: 'بعد', enable: 'تفعيل العبادة', loc: 'الموقع', search: 'بحث', ph: 'اكتب مدينتك أو بلدك', searching: 'جاري البحث...', current: 'الحالي', time: 'نظام الوقت', h24: '24 ساعة', h12: '12 ساعة', before: 'قبل الشروق', day: 'النهار', after: 'بعد الغروب', save: 'حفظ', tab: 'العبادة' },
    en: { off: 'Worship is off. Turn it on in Settings.', next: 'Next prayer', in: 'in', enable: 'Enable worship', loc: 'Location', search: 'Search', ph: 'Type your city or country', searching: 'Searching...', current: 'Current', time: 'Time format', h24: '24 hours', h12: '12 hours', before: 'Before sunrise', day: 'Daytime', after: 'After sunset', save: 'Save', tab: 'Worship' }
  };
  const PRAYER_COL = { Fajr: '#3b3fa8', Sunrise: '#ff9f0a', Dhuhr: '#ffd60a', Asr: '#ff3b30', Maghrib: '#ff8a3d', Isha: '#2b2d7a' };
  const PRAYER_END = { Fajr: '#7c6cf0', Sunrise: '#ffb347', Dhuhr: '#ffa64d', Asr: '#ff8a3d', Maghrib: '#ff5e3a', Isha: '#14164a' };
  const PRAYER_TXT = { Dhuhr: '#111' };
  const grad = k => `--ga:${PRAYER_COL[k]}b0;--gb:${PRAYER_END[k]}b0;--tx:${PRAYER_TXT[k] || '#fff'}`;
  const PRAYER5 = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const DEMO_TIMES = { Fajr: '05:12', Sunrise: '06:43', Dhuhr: '12:08', Asr: '15:31', Maghrib: '17:36', Sunset: '17:36', Isha: '19:02' };
  function fmtPrayer(hhmm) {
    const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
    if (!SET.h12) return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    const h12 = h % 12 || 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function locNow(W) {
    const tz = (W && W.tz) || 'Africa/Cairo';
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    return (+p.find(x => x.type === 'hour').value) * 60 + (+p.find(x => x.type === 'minute').value);
  }
  function toMin(hhmm) { const [h, m] = hhmm.slice(0, 5).split(':').map(Number); return h * 60 + m; }
  function nextPrayer(times) {
    const now = new Date(), cur = locNow(ST.worship);
    for (const k of PRAYERS) {
      const [h, m] = times[k].slice(0, 5).split(':').map(Number);
      if (h * 60 + m > cur) return k;
    }
    return 'Fajr';
  }
  function mixHex(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
  function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  // a full circle: the sun walks the upper half from sunrise to sunset, the moon walks the lower half through the night
  function skyInfo(times, cur, L) {
    const sr = toMin(times.Sunrise), ss = toMin(times.Sunset || times.Maghrib), R = 38;
    const isDay = cur >= sr && cur <= ss;
    let u, state;
    if (isDay) { u = (cur - sr) / Math.max(1, ss - sr); state = L.day; }
    else {
      const len = (1440 - ss) + sr, el = cur >= ss ? cur - ss : (1440 - ss) + cur;
      u = Math.min(1, el / Math.max(1, len)); state = cur < sr ? L.before : L.after;
    }
    const col = isDay ? mixHex('#ffd60a', '#ff6a00', smooth((u - 0.55) / 0.45)) : mixHex('#cfd8ff', '#ffd60a', smooth((u - 0.72) / 0.28));
    const th = Math.PI * u, sg = isDay ? -1 : 1;
    const x = sg * R * Math.cos(th), y = sg * R * Math.sin(th);
    const dayArc = 'M-38 0A38 38 0 0 1 38 0', nightArc = 'M38 0A38 38 0 0 1 -38 0';
    let rays = '';
    for (let i = 0; i < 8; i++) rays += `<line x1="0" y1="-9" x2="0" y2="-12.5" transform="rotate(${i * 45})" style="stroke:${col}"/>`;
    const body = isDay
      ? `<g class="spin"><circle class="bd" r="6" fill="${col}"/>${rays}</g>`
      : `<g class="mspin"><circle class="bd" r="6" fill="${col}"/><circle cx="-1.7" cy="-1.3" r="1.2" fill="rgba(0,0,0,.18)"/><circle cx="1.6" cy="1.9" r=".9" fill="rgba(0,0,0,.18)"/></g>`;
    const html = `<div class="sunbox"><svg class="sky" viewBox="-47 -45 94 90" style="--c:${col}">
      <defs><radialGradient id="skyhalo"><stop offset="0" stop-color="${col}" stop-opacity=".6"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs>
      <circle class="ring" r="38"/>
      <path class="dim" d="${isDay ? nightArc : dayArc}"/>
      <line class="hz" x1="-45" y1="0" x2="45" y2="0"/>
      <path class="trl" d="${isDay ? dayArc : nightArc}" pathLength="1" stroke="${col}" stroke-dasharray="${u.toFixed(3)} 1"/>
      <g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><circle class="halo" r="13" fill="url(#skyhalo)"/>${body}</g>
    </svg></div>`;
    return { html, state };
  }
  function dayKey(tz, plus) {
    const d = new Date(Date.now() + (plus || 0) * 864e5);
    const o = { day: '2-digit', month: '2-digit', year: 'numeric' };
    try { o.timeZone = tz || undefined; return new Intl.DateTimeFormat('en-GB', o).format(d).replace(/\//g, '-'); }
    catch (e) { delete o.timeZone; return new Intl.DateTimeFormat('en-GB', o).format(d).replace(/\//g, '-'); }
  }
  const cleanTime = (t) => String(t).trim().split(' ')[0].slice(0, 5);
  function fetchJson(url, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 12000);
    return fetch(url, { signal: c.signal }).then((r) => r.json()).finally(() => clearTimeout(t));
  }
  async function downloadMonth(W, y, m) {
    const j = await fetchJson(`https://api.aladhan.com/v1/calendar/${y}/${m}?latitude=${W.lat}&longitude=${W.lon}&method=5`);
    if (!j || !Array.isArray(j.data) || !j.data.length) throw new Error('bad answer');
    for (const d of j.data) {
      const o = {};
      for (const k of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Sunset', 'Maghrib', 'Isha']) if (d.timings && d.timings[k]) o[k] = cleanTime(d.timings[k]);
      W.cache.days[d.date.gregorian.date] = o;
    }
    const tz = j.data[0].meta && j.data[0].meta.timezone;
    if (tz) { W.cache.tz = tz; W.tz = tz; }
  }
  function pickToday(W) {
    if (!W.cache) return false;
    const tz = W.cache.tz || W.tz;
    const d = W.cache.days[dayKey(tz)];
    if (!d) return false;
    W.times = d; W.tz = tz; W.err = false;
    return true;
  }
  function pruneCache(W) {
    const keep = dayKey(W.cache.tz, -3).split('-').reverse().join('');
    for (const k of Object.keys(W.cache.days)) if (k.split('-').reverse().join('') < keep) delete W.cache.days[k];
  }
  // The times are saved on the PC: opening the page is instant, and the internet is only
  // used when the saved days run out or the location changes.
  async function fetchTimes() {
    const W = ST.worship, sig = `${(+W.lat).toFixed(3)},${(+W.lon).toFixed(3)}`;
    if (!W.cache || W.cache.sig !== sig) W.cache = { sig, tz: W.tz || '', days: {} };
    const have = pickToday(W);
    const enough = !!W.cache.days[dayKey(W.cache.tz, 6)];
    if (have && enough) { renderWorship(); return; }
    if (!have) { W.err = false; W.times = null; renderWorship(); }
    if (W.fetching) return;
    W.fetching = true;
    try {
      const now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1;
      await downloadMonth(W, y, m);
      if (!W.cache.days[dayKey(W.cache.tz, 6)]) { const n = new Date(y, m, 1); await downloadMonth(W, n.getFullYear(), n.getMonth() + 1); }
      pruneCache(W);
    } catch (e) { if (!have) W.err = true; }
    W.fetching = false;
    if (!pickToday(W) && !have) W.err = true;
    renderWorship();
  }
  async function worSearch() {
    const W = ST.worship, q = (document.getElementById('wq') || {}).value || '';
    if (!q.trim()) return;
    W.q = q; W.results = []; W.pick = null; W.searching = true; renderSettings();
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=ar&q=${encodeURIComponent(q)}`);
      const j = await r.json();
      W.results = j.map(x => ({ name: x.display_name, lat: +x.lat, lon: +x.lon }));
    } catch (e) { W.results = []; }
    W.searching = false; renderSettings();
  }
  function worPick(i) { ST.worship.pick = i; renderSettings(); }
  function worSave() {
    const W = ST.worship, r = W.results[W.pick];
    if (!r) return;
    W.city = r.name; W.lat = r.lat; W.lon = r.lon;
    W.times = null; W.cache = null; W.tz = ''; W.day = ''; W.results = []; W.pick = null;
    fetchTimes(); renderSettings();
  }
  function worOn() { const W = ST.worship; W.on = !W.on; if (W.on) fetchTimes(); renderWorship(); renderSettings(); }
  function setH12(v) { SET.h12 = v; updateClock(); renderBar(); renderWorship(); renderSettings(); }
  function sunRays() {
    let r = '';
    for (let i = 0; i < 8; i++) r += `<line x1="0" y1="-8.5" x2="0" y2="-11.5" transform="rotate(${i * 45})"/>`;
    return r;
  }
  const hms = (s) => [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
  setInterval(() => { const el = document.querySelector('.w2-cd b'); if (!el || page !== 11) return; const s = Math.max(0, Math.round((+el.dataset.t - Date.now()) / 1000)); el.textContent = hms(s); if (!s) renderWorship(); }, 1000);
  function renderWorship() {
    const W = ST.worship, L = WT[SET.lang], ar = SET.lang === 'ar';
    if (W.cache) pickToday(W);
    const times = W.times || (W.err ? DEMO_TIMES : null);
    let body = '', col = PRAYER_COL.Fajr;
    if (!W.on) body = `<div class="tempty">${L.off}</div>`;
    else if (!times) body = `<div class="tempty">${W.err ? tr('worErr') : tr('worLoading')}</div>`;
    else {
      const cur = locNow(ST.worship);
      const nx = PRAYER5.find(k => toMin(times[k]) > cur) || 'Fajr';
      const active = nx;
      const left = (toMin(times[nx]) - cur + 1440) % 1440;
      const hm = Math.floor(left / 60), mm = left % 60;
      const countdown = ar
        ? (hm ? `${hm} ساعة و${mm} دقيقة` : `${mm} دقيقة`)
        : (hm ? `${hm}h ${String(mm).padStart(2, '0')}m` : `${mm}m`);
      col = PRAYER_COL[active];
      const i = PRAYER5.indexOf(nx), prev = PRAYER5[(i + 4) % 5], p0 = toMin(times[prev]);
      const pct = Math.round(100 * ((cur - p0 + 1440) % 1440) / Math.max(1, (toMin(times[nx]) - p0 + 1440) % 1440));
      const secs = Math.max(0, left * 60 - new Date().getSeconds());
      const f0 = toMin(times.Fajr), f1 = toMin(times.Isha), frac = (m) => Math.max(0, Math.min(1, (m - f0) / (f1 - f0)));
      const pt = (t) => { const u = 1 - t; return [u*u*u*10 + 3*u*u*t*80 + 3*u*t*t*220 + t*t*t*290, u*u*u*76 + 3*u*u*t*(-4) + 3*u*t*t*(-4) + t*t*t*76]; };
      const [sx, sy] = pt(frac(cur)), day = cur >= toMin(times.Sunrise) && cur <= toMin(times.Sunset || times.Maghrib);
      const dots = PRAYER5.map(k => { const [x, y] = pt(frac(toMin(times[k]))); return `<circle class="${k === nx ? 'nxd' : 'pd'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k === nx ? 4.5 : 3}"/>`; }).join('');
      let rays = ''; if (day) for (let r = 0; r < 8; r++) rays += `<line x1="0" y1="-11" x2="0" y2="-14" transform="rotate(${r * 45})"/>`;
      body = `<div class="w2">
        <div class="w2-l">
          <div class="w2-tag"><i></i>${ar ? 'التالي' : 'Next'}</div>
          <div class="w2-name"><span>${tr(nx)}</span><b>${fmtPrayer(times[nx])}</b></div>
          <div class="w2-cd"><b data-t="${Date.now() + secs * 1000}">${hms(secs)}</b><small>${ar ? 'متبقية' : 'left'}</small></div>
          <div class="w2-bar"><i style="width:${pct}%"></i></div>
          <div class="w2-ends"><span>${tr(prev)}</span><span>${tr(nx)}</span></div>
          <button class="w2-city" onclick="openSettings(); setTab('worship')">${escH(String(W.city).split(',')[0])} · ${ar ? 'حدد الموقع' : 'Set location'} ‹</button>
        </div>
        <div class="w2-r">
          <svg class="w2-arc" viewBox="0 -8 300 92">
            <line class="base" x1="4" y1="76" x2="296" y2="76"/>
            <path class="dash" d="M10 76C80 -4 220 -4 290 76"/>
            <path class="done" d="M10 76C80 -4 220 -4 290 76" pathLength="1" stroke-dasharray="${frac(cur).toFixed(3)} 1"/>
            ${dots}
            <g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)})" class="${day ? 'sun' : 'moon'}"><circle class="glow" r="15"/><circle class="core" r="7"/><g class="rays">${rays}</g></g>
          </svg>
          <div class="w2-row">${PRAYER5.map(k => `<div class="${k === nx ? 'on' : ''}"><span>${tr(k)}</span><b>${times[k]}</b></div>`).join('')}</div>
        </div>
      </div>`;
    }
    document.getElementById('pg11').innerHTML = `<div class="stg wp" style="--pcol:${col}">${body}</div>`;
    document.getElementById('pill').style.setProperty('--wcol', col);
    const moon = document.getElementById('ni-worship'); if (moon) moon.style.color = col;
  }

  /* ---------- التشغيل ---------- */
  function initPages() {
    renderDots();
    put(document.getElementById('btn-heart'), ICO2.heart);
    put(document.getElementById('ni-notif'), ICO2.bell);
    put(document.getElementById('ni-worship'), ICO2.moon);
    put(document.getElementById('ni-cal'), ICONS.cal);
    put(document.getElementById('ni-tasks'), ICONS.tasks);
    put(document.getElementById('ni-clip'), ICONS.clip);
    put(document.getElementById('ni-rem'), ICONS.alarm);
    put(document.getElementById('btn-ring'), ICONS.ring);
    ST.tasks.forEach((t, i) => { t.t = tr('task') + ' ' + (i + 1); });

    const navCol = { 'ni-home': 0, 'ni-music': 1, 'ni-cal': 2, 'ni-tasks': 3, 'ni-alarm': 4, 'ni-timer': 5, 'ni-batt': 6, 'ni-clip': 7, 'ni-rem': 8, 'ni-notif': 9, 'ni-worship': 10 };
    for (const id in navCol) document.getElementById(id).style.setProperty('--c', PCOL[navCol[id]]);

    const pages = document.getElementById('pages');
    pages.addEventListener('click', (e) => {
      const sb = e.target.closest('[data-sys]');
      const yes = e.target.closest('[data-sysyes]');
      if (!sb && !yes) return;
      e.stopPropagation();
      if (sb && sb.dataset.sys === 'lock') { sysAct('lock'); return; }
      if (sb && sb.dataset.sys === 'power') { document.getElementById('sysq').textContent = tr('shutQ'); document.getElementById('sysconf').classList.add('on'); return; }
      if (yes) { document.getElementById('sysconf').classList.remove('on'); if (yes.dataset.sysyes === '1') sysAct('shut'); else if (yes.dataset.sysyes === '2') sysAct('restart'); }
    });
    pages.addEventListener('click', onPagesClick);
    pages.addEventListener('input', onPagesInput);

    const _applyLangStatic = applyLangStatic;
    applyLangStatic = function () {
      _applyLangStatic();
      document.getElementById('ni-cal').title = tr('cal');
      document.getElementById('ni-tasks').title = tr('tasks');
      document.getElementById('ni-clip').title = tr('clip');
      document.getElementById('ni-rem').title = tr('rem');
      document.getElementById('btn-ring').title = tr('ring');
      updatePageTitle();
      renderAll();
      applyBar();
    };

    applyVisibility();
    updatePageTitle();
    renderAll();
    applyBar();

    setInterval(checkAlarm, 15000);
    setInterval(() => {
      document.getElementById('mring').style.setProperty('--p', (progSec / durSec * 100).toFixed(2));
      if (page === 6) updateTimerView();
      if (page === 9) updateRemView();
    }, 1000);
    setInterval(renderBar, 1000);
    // قيم حقيقية من جهاز المستخدم (نسخة الكمبيوتر فقط)
    if (window.islandBridge) {
      const pullStats = async () => {
        if (!ST.bar.stat || ST.bar.stat === 'none') return;
        try {
          const s = await window.islandBridge.stats();
          for (const k of ['cpu', 'ram', 'gpu', 'ssd']) ST.stats[k] = s[k];
          renderBar();
        } catch (e) {}
      };
      pullStats();
      setInterval(pullStats, 2000);
      // الويندوز بيقول الماوس فوق النوتش ولا لأ، عشان ما تعلقش مفتوحة
      let lastAreas = '', lastScale = 0;
      const sendAreas = () => {
        const sc = parseFloat(root.style.getPropertyValue('--scale')) || 1;
        if (sc !== lastScale) { lastScale = sc; window.islandBridge.setScale(sc); }
        const list = [pill, settingsOpen ? setwin : null, sidet.classList.contains('show') ? sidet : null].filter(Boolean).map((el) => {
          const r = el === pill ? appPillRect() : el.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top };
        });
        const k = JSON.stringify(list);
        if (k !== lastAreas) { lastAreas = k; window.islandBridge.setAreas(list); }
      };
      new ResizeObserver(sendAreas).observe(pill);
      setInterval(sendAreas, 150);
      sendAreas();
      let sysAt = 0;
      const readSystem = () => { if (Date.now() - sysAt < 8000) return; sysAt = Date.now(); window.islandBridge.system(); };
      window.islandBridge.onPointer((inside) => {
        if (inside) { readSystem(); return; }
        if (hovering && !settingsOpen) { collapsedLock = false; setHover(false); dropPillRect(); sendAreas(); }
      });
      window.islandBridge.onSystem((st) => {
        DEVICE.sys = true;
        if (st.wifi) { DEVICE.wifiState = st.wifi; DEVICE.wifi = st.wifi === 'on'; }
        if (st.bt) { DEVICE.btAvailable = st.bt !== 'none'; DEVICE.bt = st.bt === 'on'; }
        if (st.volume >= 0 && !uiDrag) DEVICE.volume = st.volume;
        if (st.bright >= 0 && !uiDrag) DEVICE.bright = st.bright;
        updateHome(); updateSliders();
      });
      window.systemAction = (kind) => window.islandBridge.power(kind);
      const loadWall = async (withImage) => {
        try {
          const w = await window.islandBridge.wallpaper(withImage);
          if (!w) return;
          WALL.colors = w.colors;
          if (w.image) { WALL.image = w.image; root.style.setProperty('--wall', `url("${w.image}")`); }
          applyColors();
        } catch (e) {}
      };
      window.loadWallpaper = loadWall;
      loadWall(false);
      setInterval(() => { if (SET.color === 'wall') loadWall(false); }, 60000);
      readSystem();
    }
    // كل 15 ثانية العيون، وكل دقيقتين Hello
    let tick = 0;
    setInterval(() => {
      tick++;
      if (tick % 120 === 0) runShow('hello');
      else if (tick % 15 === 0) runShow('eyes');
    }, 1000);
    setInterval(() => { if (page === 8) renderClip(); }, 60000);
    if (navigator.getBattery) {
      navigator.getBattery().then(b => {
        const sync = () => { ST.batt.real = { l: b.level, c: b.charging }; if (page === 7) renderBatt(); };
        sync();
        b.addEventListener('levelchange', sync);
        b.addEventListener('chargingchange', sync);
      }).catch(() => {});
    }
  }

  /* ---------- v39: العيون والـ Hello في الشريط الخامل ---------- */
  let showing = false;
  const SHOW_MS = 5000;
  const OX = 2.4, OY = 2;
  let mouseX = null, mouseY = null, lastMove = 0;
  let wander = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; lastMove = Date.now(); });
  setInterval(() => { wander = { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1 }; }, 1800);
  function aimPupils() {
    const eyes = [...document.querySelectorAll('.ib-eyes .ey')];
    const idle = Date.now() - lastMove > 3000 || mouseX === null;
    eyes.forEach((el) => {
      let tx, ty;
      if (!idle) {
        const r = el.getBoundingClientRect();
        const dx = mouseX - (r.left + r.width / 2), dy = mouseY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
        tx = dx / d * k; ty = dy / d * k;
      } else { tx = wander.x; ty = wander.y; }
      el.style.translate = `${(tx * OX).toFixed(2)}px ${(ty * OY).toFixed(2)}px`;
    });
  }
  setInterval(() => { if (showing) aimPupils(); }, 100);
  function winkEye(i) {
    const eye = document.querySelectorAll('.ib-eyes .ey')[i];
    const wrap = document.querySelectorAll('.ib-eyes .ey-wrap')[i];
    if (!eye || !wrap) return;
    eye.classList.remove('wink'); void eye.offsetWidth; eye.classList.add('wink');
    wrap.classList.remove('stars'); void wrap.offsetWidth; wrap.classList.add('stars');
    setTimeout(() => { eye.classList.remove('wink'); wrap.classList.remove('stars'); }, 1500);
  }
  function runShow(kind) {
    if (showing || current !== 'idle' || !hasInfo()) return;
    showing = true;
    const mid = document.querySelector('#pill .ib-mid');
    const face = document.querySelector('#pill .ib-face');
    face.classList.toggle('hello', kind === 'hello');
    mid.classList.add('look');
    
    setTimeout(() => document.querySelectorAll('.ib-eyes .ey').forEach(e => e.classList.remove('blink')), 3500);
    setTimeout(() => winkEye(0), 1800);
    setTimeout(() => {
      mid.classList.remove('look');
      face.classList.remove('hello');
      showing = false;
    }, SHOW_MS);
  }

  /* ---------- تشغيل ---------- */
  buildTiles();
    /* ---------- حفظ البيانات على الجهاز ---------- */
    const SAVED = (window.islandBridge && window.islandBridge.storeGet && window.islandBridge.storeGet()) || {};
    (function restore() {
      const sv = SAVED.SET || {}, t = SAVED.ST || {};
      for (const k of ['pos', 'timer', 'color', 'open', 'lang', 'tone', 'size', 'h12']) if (sv[k] !== undefined) SET[k] = sv[k];
    if (SAVED.v !== 2) SET.open = 'hover';
      if (Array.isArray(t.tasks)) ST.tasks = t.tasks;
      if (Array.isArray(t.alarms) && t.alarms.length) ST.alarms = t.alarms.slice(0, 3);
      if (Number.isInteger(t.ai) && t.ai >= 0 && t.ai < ST.alarms.length) ST.ai = t.ai;
      if (t.rem) Object.assign(ST.rem, t.rem, { last: Date.now(), adding: false });
      if (t.timer) Object.assign(ST.timer, t.timer);
      if (t.bar) Object.assign(ST.bar, t.bar);
      for (const k of ['showBatt', 'weekSat', 'showDone']) if (typeof t[k] === 'boolean') ST[k] = t[k];
      if (t.worship) for (const k of ['visible', 'on', 'city', 'lat', 'lon', 'tz', 'cache']) if (t.worship[k] !== undefined) ST.worship[k] = t.worship[k];
    })();
    let lastSaved = '';
    function saveState() {
      if (!window.islandBridge || !window.islandBridge.storeSet) return;
      const W = ST.worship;
      const snap = {
        v: 2,
        SET: { pos: SET.pos, timer: SET.timer, color: SET.color, open: SET.open, lang: SET.lang, tone: SET.tone, size: SET.size, h12: SET.h12 },
        ST: {
          tasks: ST.tasks, alarms: ST.alarms, ai: ST.ai, timer: ST.timer, bar: ST.bar,
          rem: { on: ST.rem.on, sec: ST.rem.sec, text: ST.rem.text, saved: ST.rem.saved, customs: ST.rem.customs, unit: ST.rem.unit },
          showBatt: ST.showBatt, weekSat: ST.weekSat, showDone: ST.showDone,
          worship: { visible: W.visible, on: W.on, city: W.city, lat: W.lat, lon: W.lon, tz: W.tz, cache: W.cache }
        }
      };
      const j = JSON.stringify(snap);
      if (j !== lastSaved) { lastSaved = j; window.islandBridge.storeSet(snap); }
    }
    setInterval(saveState, 2500);
    window.addEventListener('beforeunload', saveState);
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.in === 'remtext') saveRem(); });
    setOpt('pos', SAVED.SET && SAVED.SET.pos ? SAVED.SET.pos : 'floating');
  setOpt('size', SET.size || '1');
  setOpt('timer', SET.timer || 'ring');
  song = window.islandBridge ? null : SONGS[0];
  playing = false;
  applyLangStatic();
  applyColors();
  applyWin();
  moveIndicator();
  renderSettings();
  initPages();

  /* ---------- نسخة البرنامج فقط ---------- */
  if (window.islandBridge) {
    document.documentElement.classList.add('app');
    song = null; updateMusicPage();
    let last = '';
    window.islandBridge.onMedia((m) => {
      const live = !!(m && m.title);
      if (live !== sessionActive) { sessionActive = live; updateMusicPage(); }
      if (!live) {
        // the player was closed: the last track stays on the island, paused
        if (song && playing) { playing = false; clearInterval(progInt); updateMusicPage(); }
        renderBar();
        return;
      }
      const key = m.title + '|' + m.artist;
      if (key !== last) { last = key; window.setNowPlaying({ title: m.title, artist: m.artist, pos: m.pos, dur: m.dur, playing: m.playing }); }
      else {
        if (m.dur > 0) durSec = m.dur;
        if (m.pos >= 0) progSec = m.pos;
        if (playing !== !!m.playing) { playing = !!m.playing; if (playing) startProgress(); else clearInterval(progInt); updateMusicPage(); }
        drawProgress();
      }
      if (m.art && song && song.art !== m.art) { song.art = m.art; updateMusicPage(); updateHome(); }
      renderBar();
    });
  }

  /* hello: في البرنامج وفي المتصفح */
  {
    const h = document.createElement('div');
    h.id = 'hello';
    h.innerHTML = '<svg viewBox="0 0 250 100"><path pathLength="1" d="M20 72C40 62 54 40 55 22C56 9 45 10 43 24C40 45 37 65 36 82C40 64 49 52 58 53C68 55 59 80 70 81C82 82 98 70 101 60C104 50 92 49 88 59C83 74 91 86 107 80C123 72 141 42 141 23C141 9 129 13 126 35C122 62 120 82 133 82C145 81 167 45 168 23C169 9 157 12 154 34C150 62 148 82 161 82C171 82 176 70 183 62C192 52 208 55 206 69C204 84 183 88 181 73C180 62 188 55 197 58C206 64 217 66 230 58"/></svg>';
    document.body.appendChild(h);
    document.documentElement.classList.add('greeting');
    setTimeout(() => h.classList.add('gone'), 3400);
    setTimeout(() => { h.remove(); document.documentElement.classList.remove('greeting'); }, 3900);
  }

pill.addEventListener('click', () => { if (!hovering) setHover(true); });

if (window.islandBridge && window.islandBridge.onCommand) window.islandBridge.onCommand((c) => { if (c.type === 'settings') openSettings(); else if (c.type === 'set') setOpt(c.key, c.value); });
// filled page icons
const FILLED = {
  home: '<path d="M12 3 3 10.5V21h6v-6h6v6h6V10.5z"/>',
  music: '<path d="M9 5.5 20 3v13.2a3 3 0 1 1-2-2.8V8.1l-7 1.6v8.8a3 3 0 1 1-2-2.8z"/>',
  cal: '<path d="M7 2h2v2h6V2h2v2h1a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1zM5 10v9h14v-9zm2 2h4v4H7z"/>',
  tasks: '<path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm3.6 13.2 7-7-1.8-1.8-5.2 5.2-2.2-2.2-1.8 1.8z"/>',
  alarm: '<path d="M12 4a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm-1 4v6l4.5 2.7 1-1.7-3.5-2V8zM6.3 1.8l1.4 1.4-4.5 4.5-1.4-1.4zm11.4 0 4.5 4.5-1.4 1.4-4.5-4.5z"/>',
  timer: '<path d="M9 1h6v2H9zm3 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm-1 4v6h2V8z"/>',
  batt: '<path d="M4 7h13a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm16 3h2v4h-2z"/>',
  clip: '<path d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 12v7h14v-7h-4a3 3 0 0 1-6 0z"/>',
  rem: '<path d="M12 2s7 7.8 7 13a7 7 0 0 1-14 0c0-5.2 7-13 7-13z"/>',
  notif: '<path d="M12 2a7 7 0 0 1 7 7v5l2 3v1H3v-1l2-3V9a7 7 0 0 1 7-7zM9.5 20h5a2.5 2.5 0 0 1-5 0z"/>',
  worship: '<path d="M11 3a9.5 9.5 0 1 0 10 12 8 8 0 0 1-10-12zm6.5 1 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>',
  gear: '<path d="M10.2 2h3.6l.5 2.7 1.8.8 2.3-1.6 2.5 2.5-1.6 2.3.8 1.8 2.7.5v3.6l-2.7.5-.8 1.8 1.6 2.3-2.5 2.5-2.3-1.6-1.8.8-.5 2.7h-3.6l-.5-2.7-1.8-.8-2.3 1.6-2.5-2.5 1.6-2.3-.8-1.8-2.7-.5v-3.6l2.7-.5.8-1.8-1.6-2.3 2.5-2.5 2.3 1.6 1.8-.8zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/>'
};
function paintNav() { for (const [k, d] of Object.entries(FILLED)) { const b = document.getElementById('ni-' + k); if (b) b.innerHTML = `<svg class="fi" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd">${d}</svg>`; } }
const langStatic = applyLangStatic;
applyLangStatic = function () { langStatic.apply(this, arguments); paintNav(); };
paintNav();
