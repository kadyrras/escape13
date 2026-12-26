/* Игровой цикл и правила: состояние, переходы, предметы, записи, подсказки, концовки.
   Комнаты (rooms.js) общаются с игрой только через методы этого объекта. */
E13.game = (() => {
  const $ = id => document.getElementById(id);
  const ui = () => E13.ui;
  const el = (...a) => E13.ui.el(...a);
  const btn = (...a) => E13.ui.button(...a);
  const X = () => E13.text;
  const TOTAL_TAPES = 7;

  let lastFrame = 0, message = '', messageRoom = 0, endTimer = null;

  const game = {
    s: null,

    get room() { return E13.rooms[this.s.room - 1]; },
    get running() { return !!this.s && !$('game').hidden; },

    /* ---------- запуск ---------- */
    start(fresh) {
      this.s = (!fresh && E13.save.load()) || E13.save.fresh();
      E13.main.show('game');
      this.enter(this.s.room, true);
    },

    enter(n, instant) {
      const apply = () => {
        ui().clearToasts();
        this.s.room = n;
        this.s.max = Math.max(this.s.max, n);
        const first = !this.s.flags['seen' + n];
        this.s.flags['seen' + n] = true;
        messageRoom = n;
        message = first ? this.room.intro : this.room.name;
        this.commit();
        this.fit();
      };
      if (instant) return apply();
      const fade = $('fade');
      fade.classList.add('on');
      setTimeout(() => { apply(); fade.classList.remove('on'); }, 380);
    },

    go(n) { E13.audio.play('tap'); this.enter(n); },

    /* Сохранить и перерисовать всё, что зависит от состояния */
    commit() {
      E13.save.write(this.s);
      const s = this.s;
      if (s.flags.d1) this.achieve('first');
      if (s.max >= 7) this.achieve('half');
      if (s.max >= 6 && s.hintCount === 0) this.achieve('nohint');
      if (s.secrets.length >= TOTAL_TAPES) this.achieve('tapes');
      this.refresh();
    },

    refresh() {
      const room = this.room, s = this.s;
      $('roomNo').textContent = `${T(X().room)} ${String(room.id).padStart(2, '0')}`;
      $('roomName').textContent = T(room.name);
      $('btnMenu').textContent = T(X().menu);
      $('btnInvLabel').textContent = T(X().inventory);
      $('btnHintLabel').textContent = T(X().hint);
      $('btnNotesLabel').textContent = T(X().notes);
      $('invCount').textContent = s.inv.length || '';
      $('noteCount').textContent = s.notes.length || '';
      $('message').textContent = T(message);

      const held = $('held');
      held.hidden = !s.held;
      if (s.held) {
        held.replaceChildren(E13.inventory.icon(s.held), el('span', {}, `${T(X().holding)}: ${T(E13.items[s.held].name)}`), el('b', {}, '✕'));
        held.setAttribute('aria-label', T(X().inHand));
      }

      /* невидимые кнопки поверх сцены; порядок в массиве = порядок наложения */
      $('spots').replaceChildren(...room.spots.filter(q => !q.show || q.show(s)).map(q => {
        const [x, y, w, h] = q.r;
        const b = el('button', { type: 'button', class: 'spot', 'data-spot': q.id, 'aria-label': T(q.label), onclick: () => this.tap(q) });
        Object.assign(b.style, { left: x / 1.92 + '%', top: y / 2.56 + '%', width: w / 1.92 + '%', height: h / 2.56 + '%' });
        return b;
      }));
      this.draw(performance.now());
    },

    tap(q) {
      E13.audio.play('tap');
      const held = this.s.held;
      if (held && q.use) {
        if (q.use[held]) { this.s.held = null; q.use[held](this); this.commit(); return; }
        ui().toast(T(X().noUse), held);
      }
      q.act(this);
      this.commit();
    },

    draw(t) { if (this.running) E13.art.render($('view'), this.room, this.s, t); },

    loop(t) {
      if (t - lastFrame > 66 && !document.hidden) { lastFrame = t; this.draw(t); }
      requestAnimationFrame(x => this.loop(x));
    },

    fit() {
      const stage = $('stage');
      if (!stage.clientWidth) return;
      const k = Math.min(stage.clientWidth / 192, stage.clientHeight / 256);
      $('scene').style.width = Math.floor(192 * k) + 'px';
      $('scene').style.height = Math.floor(256 * k) + 'px';
    },

    /* ---------- действия, доступные комнатам ---------- */
    f(flag) { return !!this.s.flags[flag]; },
    set(flag) { this.s.flags[flag] = true; },
    say(text) { message = text; messageRoom = this.s.room; $('message').textContent = T(text); },
    sound(name) { E13.audio.play(name); },

    give(id) {
      if (!E13.inventory.add(this.s, id)) return;
      E13.audio.play('pickup');
      ui().toast(`${T(X().got)}: ${T(E13.items[id].name)}`, id);
    },
    take(id) { E13.inventory.remove(this.s, id); },

    achieve(id) {
      if (!E13.save.addMeta('achievements', id)) return;
      ui().toast(`${T(X().achieved)}: ${T(E13.achievements[id].name)}`);
    },

    note(id) {
      if (!this.s.notes.includes(id)) { this.s.notes.push(id); ui().toast(T(X().newNote)); }
      E13.audio.play('paper');
      this.readNote(id);
    },

    secret(id, found) {
      if (this.s.secrets.includes(id)) { this.say(L('Здесь больше ничего нет.', 'There is nothing else here.')); return; }
      this.s.secrets.push(id);
      this.say(found);
      E13.audio.play('secret');
      ui().toast(`${T(X().secretFound)} ${this.s.secrets.length}/${TOTAL_TAPES}`);
      ui().sheet(T(X().secretFound), [el('p', { class: 'paper' }, T(E13.secrets[id].text))], { kind: 'note' });
    },

    puzzle(def, onDone, onFail) {
      const state = this.s.pz[def.key] || (this.s.pz[def.key] = {});
      E13.puzzles.open(def, {
        state,
        onSave: () => { E13.save.write(this.s); this.draw(performance.now()); },
        onDone: () => {
          ui().closeSheet();
          E13.audio.play('success');
          onDone();
          this.commit();
        },
        onFail: msg => {
          ui().toast(T(msg || X().wrong));
          if (onFail) onFail();
          E13.save.write(this.s);
        }
      });
    },

    confirm(text, yes, fn) { ui().confirm(T(text), T(yes), fn); },

    choose(title, text, options) {
      ui().sheet(T(title), [
        el('p', { class: 'lead' }, T(text)),
        el('div', { class: 'stack' }, options.map(o => btn(T(o.label), () => { ui().closeSheet(); o.run(); this.commit(); }, o.id === 'take' ? 'primary' : '', { 'data-choice': o.id })))
      ]);
    },

    /* ---------- инвентарь ---------- */
    openInventory(selected) {
      const s = this.s;
      if (!s.inv.length) return ui().sheet(T(X().inventory), [el('p', { class: 'lead' }, T(X().emptyInv))]);
      const sel = s.inv.includes(selected) ? selected : (s.held || s.inv[s.inv.length - 1]);
      const item = E13.items[sel];
      const grid = el('div', { class: 'items' }, s.inv.map(id =>
        el('button', { type: 'button', class: 'item' + (id === sel ? ' sel' : '') + (id === s.held ? ' held' : ''), 'data-item': id, onclick: () => this.openInventory(id) },
          E13.inventory.icon(id), el('span', {}, T(E13.items[id].name)))));
      const actions = el('div', { class: 'row' },
        btn(T(s.held === sel ? X().unselect : X().select), () => {
          s.held = s.held === sel ? null : sel;
          E13.audio.play('tap');
          ui().closeSheet();
          this.commit();
        }, 'primary', { 'data-act': 'hold' }),
        s.held && s.held !== sel ? btn(T(X().combine), () => {
          const result = E13.inventory.combine(s, s.held, sel);
          if (!result) { E13.audio.play('error'); return ui().toast(T(X().cantCombine)); }
          E13.audio.play('success');
          ui().toast(`${T(X().got)}: ${T(E13.items[result].name)}`, result);
          this.commit();
          this.openInventory(result);
        }, '', { 'data-act': 'combine' }) : null);
      ui().sheet(T(X().inventory), [grid, el('h3', {}, T(item.name)), el('p', {}, T(item.desc)), actions], { kind: 'inventory' });
    },

    /* ---------- записи и кассеты ---------- */
    readNote(id) {
      const n = E13.notes[id];
      ui().sheet(T(n.title), [el('p', { class: 'paper' }, T(n.text)), btn(T(X().notes), () => this.openNotes(), 'wide')], { kind: 'note' });
    },
    openNotes() {
      const s = this.s;
      ui().sheet(T(X().notes), [
        s.notes.length ? el('div', { class: 'stack' }, s.notes.map(id => btn(T(E13.notes[id].title), () => { E13.audio.play('paper'); this.readNote(id); }, 'left', { 'data-note': id })))
          : el('p', { class: 'lead' }, T(X().emptyNotes)),
        el('h3', {}, `${T(X().tapes)}: ${s.secrets.length}/${TOTAL_TAPES}`),
        ...s.secrets.slice().sort().map(id => el('p', { class: 'paper' }, T(E13.secrets[id].text)))
      ]);
    },

    /* ---------- подсказки: первый невыполненный шаг комнаты, два уровня ---------- */
    openHint() {
      const steps = this.room.hints;
      let i = steps.findIndex(h => !h.done(this.s));
      if (i < 0) return ui().sheet(T(X().hint), [el('p', { class: 'lead' }, T(L('Здесь всё сделано. Иди дальше через дверь.', 'Everything here is done. Go on through the door.')))]);
      const key = `${this.s.room}:${i}`;
      if (!this.s.hints[key]) { this.s.hints[key] = 1; this.s.hintCount++; E13.save.write(this.s); }
      const level = this.s.hints[key];
      ui().sheet(T(X().hint), [
        el('p', { class: 'lead' }, T(steps[i].text[0])),
        level > 1 ? el('p', { class: 'lead strong' }, T(steps[i].text[1]))
          : btn(T(X().moreHint), () => { this.s.hints[key] = 2; this.s.hintCount++; E13.save.write(this.s); this.openHint(); }, 'wide', { 'data-act': 'more' })
      ]);
    },

    /* ---------- игровое меню ---------- */
    openMenu() {
      const s = this.s;
      ui().sheet(T(X().menu), [
        el('h3', {}, T(X().floors)),
        el('p', { class: 'pz-note' }, T(X().goRoom)),
        el('div', { class: 'floors' }, E13.rooms.map(r => btn(String(r.id).padStart(2, '0'), () => { ui().closeSheet(); if (r.id !== s.room) this.go(r.id); },
          r.id === s.room ? 'here' : '', r.id > s.max ? { disabled: true, 'aria-label': T(X().locked) } : { 'data-floor': r.id, title: T(r.name) }))),
        el('div', { class: 'stack' },
          btn(T(X().settings), () => E13.main.openSettings()),
          btn(T(X().achievements), () => E13.main.openAchievements()),
          btn(T(X().toMenu), () => { ui().closeSheet(); E13.main.show('menu'); }, '', { 'data-act': 'home' }))
      ]);
    },

    /* ---------- концовки ---------- */
    end(id) {
      this.s.finished = id;
      E13.save.write(this.s);
      E13.save.addMeta('endings', id);
      ui().clearToasts();
      this.achieve('out');
      if (E13.save.meta().endings.length >= Object.keys(E13.endings).length) this.achieve('all');
      ui().closeSheet();
      E13.audio.play('door');
      setTimeout(() => E13.audio.play('success'), 900);
      this.showEnding(id);
    },

    showEnding(id) {
      const e = E13.endings[id], s = this.s;
      const canvas = el('canvas', { width: 192, height: 112, class: 'ending-art' });
      const stat = (label, value) => el('div', {}, el('b', {}, value), el('span', {}, T(label)));
      $('ending').replaceChildren(
        canvas,
        el('h2', { style: `color:${e.color}`, 'data-ending': id }, T(e.title)),
        el('p', {}, T(e.text)),
        el('div', { class: 'stats' },
          stat(X().secretsCount, `${s.secrets.length}/${TOTAL_TAPES}`),
          stat(X().endingsSeen, `${E13.save.meta().endings.length}/${Object.keys(E13.endings).length}`),
          stat(X().hintsUsed, String(s.hintCount))),
        el('div', { class: 'stack' },
          btn(T(X().newGame), () => this.start(true), 'primary', { 'data-act': 'new' }),
          btn(T(X().otherEnding), () => { s.finished = null; E13.save.write(s); this.start(false); }, '', { 'data-act': 'other' }),
          btn(T(X().toMenu), () => E13.main.show('menu')))
      );
      E13.main.show('ending');
      clearInterval(endTimer);
      let frame = 0;
      const paint = () => {
        if ($('ending').hidden) return clearInterval(endTimer);
        drawEnding(canvas, id, frame++);
      };
      paint();
      endTimer = setInterval(paint, 90);
    }
  };

  /* Анимированные картинки концовок */
  function drawEnding(canvas, id, f) {
    const p = E13.art.painter;
    E13.art.useContext(canvas.getContext('2d'));
    const walker = (x, y, col) => { p.r(x + 1, y, 4, 4, col); p.r(x, y + 4, 6, 9, col); p.r(x + (f % 4 < 2 ? 0 : 1), y + 13, 2, 6, col); p.r(x + (f % 4 < 2 ? 4 : 3), y + 13, 2, 6, col); };
    const sky = (top, ground) => { p.r(0, 0, 192, 82, top); p.r(0, 82, 192, 30, ground); };
    if (id === 'runaway') {
      sky('#0d1736', '#b9c4da'); p.r(0, 92, 192, 10, '#39465f');
      for (let i = 0; i < 40; i++) p.r((i * 53 + f) % 192, (i * 37 + f * 2) % 100, 1, 1, '#eef4ff');
      walker(30 + (f % 130), 78, '#10172a');
    } else if (id === 'architect') {
      sky('#2a1f33', '#1c1622'); p.r(100, 30, 64, 52, '#3b2c3f'); p.r(94, 24, 76, 8, '#54405a');
      p.r(122, 46, 20, 36, '#ffc267'); p.r(127, 56, 8, 26, '#5c2636'); p.r(128, 50, 6, 6, '#5c2636');
      walker(60, 72, '#0b0810');
    } else if (id === 'ashes') {
      sky('#1c0c12', '#0e0709'); p.r(36, 34, 120, 48, '#241318');
      for (let i = 0; i < 50; i++) {
        const x = 40 + (i * 29) % 112, rise = (f * (2 + i % 3) + i * 11) % 52;
        p.r(x, 66 - rise, 3, 5, ['#ff4d4d', '#ff8a3d', '#ffc267'][i % 3]);
      }
      walker(14, 78, '#05030a');
    } else if (id === 'truth') {
      sky('#1b4a63', '#2c5a4a');
      const sun = Math.max(22, 80 - f); p.circ(96, sun, 16, '#ffdc8a'); p.r(0, 82, 192, 30, '#2c5a4a');
      walker(78, 74, '#0b1a22'); walker(104, 74, '#5c2636');
      p.r(86, 82, 4, 4, '#eef4ff'); p.r(100, 82, 4, 4, '#eef4ff');
    } else {
      p.r(0, 0, 192, 112, '#0c0a18');
      for (let i = 9; i >= 0; i--) {
        const k = (i * 12 + f % 12);
        p.frame(96 - k, 56 - Math.floor(k * 0.56), k * 2, Math.floor(k * 1.12), i % 2 ? '#b58cff' : '#3d2b6b');
      }
      p.r(90, 50, 12, 14, '#394058'); p.r(87, 62, 18, 4, '#6a759e');
    }
  }

  return game;
})();
