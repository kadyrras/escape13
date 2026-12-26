/* Точка входа: экраны меню, настройки, переключение языка, регистрация Service Worker */
E13.main = (() => {
  const $ = id => document.getElementById(id);
  const el = (...a) => E13.ui.el(...a);
  const btn = (...a) => E13.ui.button(...a);
  const X = () => E13.text;

  function show(screen) {
    ['menu', 'game', 'ending'].forEach(id => { $(id).hidden = id !== screen; });
    if (screen === 'menu') renderMenu();
    if (screen === 'game') E13.game.fit();
  }

  function setLang(lang) {
    E13.settings.set('lang', lang);
    renderMenu();
    if (E13.game.s) {
      E13.game.refresh();
      if (!$('ending').hidden && E13.game.s.finished) E13.game.showEnding(E13.game.s.finished);
    }
  }

  function renderMenu() {
    const lang = E13.settings.data.lang;
    $('tagline').textContent = T(X().tagline);
    $('langSwitch').replaceChildren(...[['ru', 'RU'], ['en', 'EN']].map(([id, label]) =>
      btn(label, () => { E13.audio.play('tap'); setLang(id); }, id === lang ? 'on' : '', { 'data-lang': id, 'aria-pressed': String(id === lang) })));
    const saved = E13.save.load();
    $('menuButtons').replaceChildren(
      btn(T(X().newGame), () => {
        E13.audio.play('tap');
        if (E13.save.exists()) E13.ui.confirm(T(X().overwriteAsk), T(X().overwriteYes), () => E13.game.start(true));
        else E13.game.start(true);
      }, saved ? '' : 'primary', { id: 'btnNew' }),
      btn(T(X().cont) + (saved ? `: ${T(X().room).toLowerCase()} ${saved.room}` : ''), () => { E13.audio.play('tap'); E13.game.start(false); },
        saved ? 'primary' : '', saved ? { id: 'btnContinue' } : { id: 'btnContinue', disabled: true }),
      btn(T(X().settings), () => { E13.audio.play('tap'); openSettings(); }, '', { id: 'btnSettings' }),
      el('div', { class: 'row' },
        btn(T(X().achievements), () => { E13.audio.play('tap'); openAchievements(); }, 'small', { id: 'btnAch' }),
        btn(T(X().credits), () => { E13.audio.play('tap'); openCredits(); }, 'small', { id: 'btnCredits' })));
  }

  function openSettings() {
    const s = E13.settings.data;
    const slider = (label, key) => el('label', { class: 'field' }, el('span', {}, T(label)),
      el('input', {
        type: 'range', min: 0, max: 100, value: Math.round(s[key] * 100), 'data-set': key,
        oninput: e => E13.settings.set(key, e.target.value / 100),
        onchange: () => E13.audio.play('pickup')
      }));
    E13.ui.sheet(T(X().settings), [
      slider(X().music, 'music'),
      slider(X().sfx, 'sfx'),
      el('div', { class: 'field' }, el('span', {}, T(X().sound)),
        btn(T(s.sound ? X().on : X().off), () => { E13.settings.set('sound', !s.sound); E13.audio.play('tap'); openSettings(); }, s.sound ? 'on' : '', { 'data-act': 'sound', 'aria-pressed': String(s.sound) })),
      el('div', { class: 'field' }, el('span', {}, T(X().language)),
        el('div', { class: 'row' }, [['ru', 'Русский'], ['en', 'English']].map(([id, label]) =>
          btn(label, () => { setLang(id); openSettings(); }, s.lang === id ? 'on' : '', { 'data-lang': id })))),
      btn(T(X().reset), () => E13.ui.confirm(T(X().resetAsk), T(X().resetYes), () => {
        E13.save.resetAll();
        E13.game.s = null;
        show('menu');
        E13.ui.toast(T(X().resetDone));
      }), 'danger wide', { 'data-act': 'reset' })
    ]);
  }

  function openAchievements() {
    const meta = E13.save.meta();
    E13.ui.sheet(T(X().achievements), Object.entries(E13.achievements).map(([id, a]) =>
      el('div', { class: 'ach' + (meta.achievements.includes(id) ? ' got' : '') },
        el('i', {}, meta.achievements.includes(id) ? '★' : '☆'),
        el('div', {}, el('b', {}, T(a.name)), el('small', {}, T(a.desc))))));
  }

  function openCredits() {
    E13.ui.sheet(T(X().credits), [
      el('p', { class: 'lead' }, 'ESCAPE 13'),
      el('p', { class: 'lead strong', id: 'author' }, T(L('Автор: the_rslway', 'Author: the_rslway'))),
      el('p', {}, T(L('Идея и постановка задачи: Расул (GitHub: kadyrras).', 'Concept and brief: Rasul (GitHub: kadyrras).'))),
      el('p', {}, T(L('Код, пиксельная графика и звук созданы вместе с ИИ Claude. Всё рисуется и синтезируется прямо в браузере.', 'Code, pixel art and sound were made with the Claude AI. Everything is drawn and synthesised in the browser.'))),
      el('p', {}, T(L('Шрифт Tiny5, лицензия SIL OFL 1.1.', 'Tiny5 font, SIL OFL 1.1 licence.')))
    ]);
  }

  /* Фон меню: коридор с дверями уходит вглубь, за последней горит свет */
  function drawMenu(t) {
    const c = $('menuBg');
    const p = E13.art.painter;
    E13.art.useContext(c.getContext('2d'));
    const W = 192, H = 340, cx = 96, cy = 168;
    p.r(0, 0, W, H, '#070b16');
    for (let i = 0; i < 7; i++) {
      const k = 1 - i * 0.132, w = 96 * k * 1.02, top = cy - 150 * k, bottom = cy + 170 * k;
      const shade = ['#131d36', '#111a31', '#0f172c', '#0d1427', '#0b1122', '#0a0f1e', '#090d1a'][i];
      p.r(cx - w, top, w * 2, bottom - top, shade);
      p.frame(cx - w, top, w * 2, bottom - top, '#26375a');
      if (i < 6) {
        const dw = 11 * k, dh = 110 * k, y = bottom - dh - 4;
        [cx - w + 3, cx + w - dw - 3].forEach((x, side) => {
          p.box(x, y, dw, dh, '#1f2d4b', '#3d5578', '#0b101c');
          const on = (Math.floor(t / 700) + i * 3 + side * 5) % 11 !== 0;
          p.r(x + dw / 2 - 1, y - 4, 3, 2, on ? (side ? '#ff4d6d' : '#5ff2e0') : '#26345c');
        });
      }
      p.r(cx - 8 * k, top + 3, 16 * k, 3, (i === 2 && Math.floor(t / 130) % 17 < 2) ? '#26345c' : '#8fb4d8');
    }
    const glow = 0.8 + Math.sin(t / 800) * 0.2;
    p.r(cx - 10, cy - 17, 20, 40, '#1f2d4b');
    p.r(cx + 3, cy - 16, 5, 38, '#c9fff6');
    const g = c.getContext('2d');
    g.fillStyle = `rgba(95,242,224,${0.07 * glow})`;
    for (let i = 1; i <= 4; i++) { g.beginPath(); g.moveTo(cx + 3, cy - 16); g.lineTo(cx + 8, cy - 16); g.lineTo(cx + 8 + i * 14, H); g.lineTo(cx + 3 - i * 16, H); g.fill(); }
    for (let i = 0; i < 30; i++) p.r((i * 61 + Math.sin(t / 1900 + i) * 8 + W) % W, (i * 47 + t / (90 + i * 4)) % H, 1, 1, 'rgba(180,210,255,.3)');
  }

  function loop(t) {
    if (!$('menu').hidden && !document.hidden && t - loop.last > 80) { loop.last = t; drawMenu(t); }
    requestAnimationFrame(loop);
  }
  loop.last = -1000;

  function boot() {
    E13.settings.load();
    E13.ui.initSheet();

    $('btnMenu').addEventListener('click', () => { E13.audio.play('tap'); E13.game.openMenu(); });
    $('btnInv').addEventListener('click', () => { E13.audio.play('tap'); E13.game.openInventory(); });
    $('btnHint').addEventListener('click', () => { E13.audio.play('tap'); E13.game.openHint(); });
    $('btnNotes').addEventListener('click', () => { E13.audio.play('tap'); E13.game.openNotes(); });
    $('held').addEventListener('click', () => { E13.game.s.held = null; E13.game.commit(); });

    ['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, () => E13.audio.unlock()));
    window.addEventListener('resize', () => E13.game.fit());
    if (window.ResizeObserver) new ResizeObserver(() => E13.game.fit()).observe($('stage'));

    show('menu');
    requestAnimationFrame(loop);
    requestAnimationFrame(t => E13.game.loop(t));

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна игра тоже работает */ });
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
  return { show, setLang, openSettings, openAchievements };
})();
