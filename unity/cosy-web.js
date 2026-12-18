/* Browser chrome only. Game saves and remote economy files are owned by Unity. */
(() => {
  'use strict';
  const preferenceKey = 'CosyPacking.WebFullscreen';
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private browsing */ } };
  let language = read('CosyPacking.WebLanguage') || (/^ru/i.test(navigator.language) ? 'ru' : 'en');
  const welcomeKey = 'CosyPacking.WebWelcome';
  let deferredInstall = null, dialog = null, currentDialog = null, busy = false;
  const mobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ios = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const media = (mode) => window.matchMedia(`(display-mode: ${mode})`).matches;
  const fullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const installed = () => !!navigator.standalone || media('standalone') || (media('fullscreen') && !fullscreen());
  const supported = () => !!((document.fullscreenEnabled && document.documentElement.requestFullscreen) || (document.webkitFullscreenEnabled && document.documentElement.webkitRequestFullscreen));
  const copy = {
    ru: {
      welcomeTitle: 'Установить игру?', welcomeDescription: 'Иконка на главном экране — и игра открывается на весь экран, без панелей браузера.',
      welcomeInstall: 'Установить', welcomeHow: 'Как установить', browser: 'Играть в браузере',
      title: 'Играть на весь экран?', description: 'Больше места для уютных посылок. Полный экран можно выключить в настройках.',
      enter: 'На весь экран', window: 'В окне',
      installTitle: 'Установить игру', installDescription: 'Запускайте Cosy Packing с иконки — без адресной строки браузера.',
      ios: 'В меню браузера нажмите «Поделиться», затем «На экран Домой» и «Добавить».',
      iosStorage: 'На iPhone сохранения браузера и игры с главного экрана хранятся отдельно. Текущий прогресс автоматически не переносится.',
      android: 'Откройте меню браузера ⋮ и выберите «Установить приложение» или «Добавить на главный экран».',
      desktop: 'Откройте меню браузера и выберите установку Cosy Packing.',
      install: 'Установить', okay: 'Понятно', unavailable: 'Этот браузер не включил полный экран. Можно запустить игру с главного экрана.',
      openTitle: 'Всё готово!', open: 'Открывайте игру с иконки на главном экране.', already: 'Игра уже открыта без панели браузера.',
      how: 'Как добавить игру', retry: 'Попробовать ещё раз'
    },
    en: {
      welcomeTitle: 'Install the game?', welcomeDescription: 'Get a home screen icon and play in full screen, without browser bars.',
      welcomeInstall: 'Install', welcomeHow: 'How to install', browser: 'Play in browser',
      title: 'Play in full screen?', description: 'More room for cosy parcels. You can leave full screen in Settings.',
      enter: 'Full screen', window: 'Windowed',
      installTitle: 'Install the game', installDescription: 'Launch Cosy Packing from its icon, without the browser address bar.',
      ios: 'Open the browser Share menu, then choose Add to Home Screen and Add.',
      iosStorage: 'On iPhone, browser and home screen game saves are separate. Your current progress is not transferred automatically.',
      android: 'Open the browser menu ⋮ and choose Install app or Add to home screen.',
      desktop: 'Open the browser menu and choose to install Cosy Packing.',
      install: 'Install', okay: 'Got it', unavailable: 'This browser could not enter full screen. You can launch the game from your home screen instead.',
      openTitle: 'All ready!', open: 'Open the game using its home screen icon.', already: 'The game is already running without the browser bar.',
      how: 'How to add the game', retry: 'Try again'
    }
  };
  const text = () => copy[language] || copy.en;
  function hide() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    currentDialog = null;
    document.getElementById('unity-canvas')?.focus({ preventScroll: true });
  }
  function chooseWindow() { write(preferenceKey, 'off'); hide(); }
  function playInBrowser() {
    write(welcomeKey, 'seen');
    if (supported() && read(preferenceKey) !== 'off') setFullscreen(true, true); else hide();
  }
  function welcomeInstall() {
    write(welcomeKey, 'seen');
    if (deferredInstall) nativeInstall(); else show('install');
  }
  function button(caption, action, primary) {
    const node = document.createElement('button'); node.type = 'button'; node.textContent = caption;
    node.className = primary ? 'cosy-web-primary' : 'cosy-web-secondary';
    node.addEventListener('click', action); return node;
  }
  function show(kind, error = false) {
    const t = text(); currentDialog = { kind, error };
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.id = 'cosy-web-dialog'; dialog.setAttribute('aria-labelledby', 'cosy-web-title');
      dialog.addEventListener('cancel', event => { event.preventDefault(); if (currentDialog?.kind === 'welcome') playInBrowser(); else hide(); });
      document.body.appendChild(dialog);
    }
    dialog.replaceChildren();
    const image = document.createElement('img'); image.src = 'web-icons/icon-192.png'; image.alt = ''; image.width = 76; image.height = 76; dialog.appendChild(image);
    const title = document.createElement('h1'); title.id = 'cosy-web-title';
    title.textContent = kind === 'welcome' ? t.welcomeTitle : kind === 'start' ? t.title : kind === 'done' ? t.openTitle : t.installTitle; dialog.appendChild(title);
    const description = document.createElement('p');
    description.textContent = kind === 'welcome' ? t.welcomeDescription : kind === 'start' ? (error ? t.unavailable : t.description) : kind === 'done' ? t.open : installed() ? t.already : t.installDescription;
    dialog.appendChild(description);
    if (kind === 'welcome') {
      dialog.appendChild(button(deferredInstall ? t.welcomeInstall : t.welcomeHow, welcomeInstall, true));
      dialog.appendChild(button(t.browser, playInBrowser, false));
    } else if (kind === 'start') {
      dialog.appendChild(button(error || !supported() ? t.how : t.enter, () => { if (error || !supported()) show('install'); else setFullscreen(true, true); }, true));
      dialog.appendChild(button(t.window, chooseWindow, false));
    } else if (kind === 'install') {
      if (!installed()) {
        const instructions = document.createElement('p'); instructions.className = 'cosy-web-instructions';
        instructions.textContent = ios() ? t.ios : mobile() ? t.android : t.desktop; dialog.appendChild(instructions);
        if (ios()) { const note = document.createElement('p'); note.className = 'cosy-web-note'; note.textContent = t.iosStorage; dialog.appendChild(note); }
      }
      if (deferredInstall && !installed()) dialog.appendChild(button(t.install, nativeInstall, true));
      dialog.appendChild(button(t.okay, () => { hide(); armFullscreen(); }, !deferredInstall || installed()));
    } else dialog.appendChild(button(t.okay, hide, true));
    if (!dialog.open) { if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', ''); }
    dialog.querySelector('button')?.focus({ preventScroll: true });
  }
  async function setFullscreen(enable, fromGesture = false) {
    if (busy || installed()) return;
    if (enable && fullscreen()) { write(preferenceKey, 'on'); hide(); return; }
    if (!enable) {
      write(preferenceKey, 'off');
      try { if (document.fullscreenElement) await document.exitFullscreen(); else if (document.webkitFullscreenElement) await document.webkitExitFullscreen(); } catch { /* state stays honest */ }
      hide(); return;
    }
    if (!supported()) { show('install'); return; }
    // Unity UI callbacks can be delivered after transient activation has expired.
    // A visible browser button provides the required gesture; no deferred surprise request.
    if (!fromGesture && navigator.userActivation && !navigator.userActivation.isActive) { show('start'); return; }
    busy = true;
    try {
      const root = document.documentElement;
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
      else await root.webkitRequestFullscreen();
      write(preferenceKey, 'on'); hide();
    } catch { show('start', true); }
    finally { busy = false; }
  }
  async function nativeInstall() {
    if (!deferredInstall) { show('install'); return; }
    const event = deferredInstall; deferredInstall = null;
    try { await event.prompt(); const choice = await event.userChoice; if (choice.outcome === 'accepted') show('done'); else { hide(); armFullscreen(); } }
    catch { show('install'); }
  }
  window.CosyWeb = {
    available: true, installed, supported,
    active: () => fullscreen() || installed(),
    canChange: () => supported() && !installed(),
    insetTop: () => layout.top / Math.max(1, layout.height),
    insetBottom: () => layout.bottom / Math.max(1, layout.height),
    setFullscreen: enable => setFullscreen(!!enable),
    install: () => show('install'),
    setLanguage(lang) { language = lang === 'ru' ? 'ru' : 'en'; write('CosyPacking.WebLanguage', language); document.documentElement.lang = language; if (currentDialog) show(currentDialog.kind, currentDialog.error); }
  };
  // Layout: the canvas always covers the whole viewport and Unity pads its own UI by the reported
  // safe-area insets, so the notch strip shows the current screen's background, not a page colour.
  // In full screen / installed mode a swipe that briefly reveals the system bars must not shrink the
  // canvas or push the UI down, so the largest height and the smallest insets seen since the last
  // settle are kept. 1.7.2: a settle can itself happen while the bars are still showing (returning
  // from the background), so later readings keep correcting it instead of freezing a too-big top inset.
  const layout = { height: 0, top: 0, bottom: 0, key: '' };
  let probe = null, settleTimer = 0;
  function insets() {
    if (!probe) { probe = document.createElement('div'); probe.id = 'cosy-inset-probe'; document.body.appendChild(probe); }
    const style = getComputedStyle(probe);
    return { top: parseFloat(style.paddingTop) || 0, bottom: parseFloat(style.paddingBottom) || 0 };
  }
  function fit(settled) {
    if (!document.body) return;
    const immersive = fullscreen() || installed();
    const portrait = window.innerHeight >= window.innerWidth;
    const key = (immersive ? 'i' : 'w') + (portrait ? 'p' : 'l');
    const height = window.innerHeight, edge = insets();
    if (!immersive) { layout.height = height; layout.top = edge.top; layout.bottom = edge.bottom; }
    else if (key !== layout.key || settled) {
      // Re-measured when the mode or orientation settles.
      layout.height = height; layout.top = edge.top; layout.bottom = edge.bottom;
    } else {
      layout.height = Math.max(layout.height, height);
      layout.top = Math.min(layout.top, edge.top); layout.bottom = Math.min(layout.bottom, edge.bottom);
    }
    layout.key = key;
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0); // the page itself never scrolls
    document.documentElement.style.setProperty('--cosy-h', layout.height + 'px');
  }
  function refit() { fit(false); clearTimeout(settleTimer); settleTimer = setTimeout(() => { if (layout.key.startsWith('i')) fit(true); }, 350); }
  window.addEventListener('resize', () => fit(false));
  window.addEventListener('orientationchange', refit);
  // Coming back from the background (app switch, screen lock) the browser may restore full screen
  // with the system bars showing for a moment: measure again, the min/max rule then cleans it up.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refit(); });
  window.addEventListener('pageshow', refit);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => fit(false));
  function armFullscreen() {
    if (!mobile() || installed() || !supported() || read(preferenceKey) === 'off' || fullscreen()) return;
    const once = () => { window.removeEventListener('pointerup', once, true); window.removeEventListener('touchend', once, true); if (!fullscreen() && !currentDialog) setFullscreen(true, true); };
    window.addEventListener('pointerup', once, true); window.addEventListener('touchend', once, true);
  }
  const changed = () => { refit(); window.dispatchEvent(new CustomEvent('cosy-fullscreen-change')); };
  document.addEventListener('fullscreenchange', changed); document.addEventListener('webkitfullscreenchange', changed);
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferredInstall = event; if (currentDialog?.kind === 'install' || currentDialog?.kind === 'welcome') show(currentDialog.kind); });
  window.addEventListener('appinstalled', () => { deferredInstall = null; if (currentDialog?.kind === 'install') show('done'); });
  function start() {
    document.documentElement.lang = language;
    fit(true);
    if (mobile() && !installed()) { if (read(welcomeKey) !== 'seen') show('welcome'); else armFullscreen(); }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'))
      navigator.serviceWorker.register('cosy-sw.js', { scope: './' }).catch(() => {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
