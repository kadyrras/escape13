/* Все типы головоломок. Каждый тип — функция (def, api), возвращающая массив DOM-узлов.
   api.st — сохраняемое состояние, api.update() — сохранить и перерисовать,
   api.done() — головоломка решена, api.fail(текст) — ошибка. */
E13.symbols = {
  tri: ['...#...', '...#...', '..###..', '..###..', '.#####.', '.#####.', '#######'],
  circ: ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'],
  square: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
  cross: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'],
  star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  moon: ['..####.', '.###...', '###....', '###....', '###....', '.###...', '..####.'],
  sun: ['#..#..#', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '#..#..#'],
  eye: ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......']
};

E13.symbolNames = {
  tri: L('треугольник', 'triangle'), circ: L('круг', 'circle'), square: L('квадрат', 'square'),
  cross: L('крест', 'cross'), star: L('звезда', 'star'), moon: L('луна', 'moon'),
  sun: L('солнце', 'sun'), eye: L('глаз', 'eye')
};

E13.puzzles = (() => {
  const el = (...a) => E13.ui.el(...a);
  const btn = (...a) => E13.ui.button(...a);
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}, ...kids) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    n.append(...kids);
    return n;
  };
  const note = text => el('p', { class: 'pz-note' }, T(text));
  const check = fn => btn(T(E13.text.check), fn, 'primary wide', { 'data-act': 'check' });

  function symbol(id, color = '#5ff2e0') {
    const c = el('canvas', { class: 'sym', width: 7, height: 7, role: 'img', 'aria-label': T(E13.symbolNames[id]) });
    const x = c.getContext('2d');
    x.fillStyle = color;
    E13.symbols[id].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') x.fillRect(i, j, 1, 1); }));
    return c;
  }

  /* Колесо выбора: ▲ значение ▼ */
  function dial(values, index, onChange, render, name) {
    const n = values.length;
    return el('div', { class: 'dial', 'data-dial': name },
      btn('▲', () => onChange((index + 1) % n), 'arrow', { 'data-dir': 'up', 'aria-label': '+1' }),
      el('div', { class: 'val', 'data-val': String(values[index]) }, render ? render(values[index]) : String(values[index])),
      btn('▼', () => onChange((index + n - 1) % n), 'arrow', { 'data-dir': 'down', 'aria-label': '-1' }));
  }

  const DIGITS = [...'0123456789'];

  function dialRow(api, key, values, length, render) {
    const cur = api.st[key] && api.st[key].length === length ? api.st[key] : (api.st[key] = new Array(length).fill(0));
    return el('div', { class: 'dials' }, cur.map((v, i) =>
      dial(values, v, nv => { cur[i] = nv; E13.audio.play('mech'); api.update(); }, render, key + i)));
  }
  const read = (api, key, values) => api.st[key].map(i => values[i]);

  const types = {
    code(def, api) {
      const row = dialRow(api, 'd', DIGITS, def.answer.length);
      return [note(def.text), row, check(() => (read(api, 'd', DIGITS).join('') === def.answer ? api.done() : api.fail()))];
    },

    dials(def, api) {
      const row = dialRow(api, 'd', def.options, def.answer.length, id => symbol(id));
      return [note(def.text), row, check(() => (read(api, 'd', def.options).join() === def.answer.join() ? api.done() : api.fail()))];
    },

    letters(def, api) {
      const abc = [...T(def.alphabet)], answer = T(def.answer);
      const key = 'w' + E13.settings.data.lang;
      const cipher = [...answer].map(ch => abc[(abc.indexOf(ch) + def.shift) % abc.length]).join('');
      const row = dialRow(api, key, abc, answer.length);
      return [
        note(def.text),
        el('div', { class: 'cipher', 'data-cipher': cipher }, cipher),
        el('div', { class: 'alphabet' }, abc.map(a => el('span', {}, a))),
        row,
        check(() => (read(api, key, abc).join('') === answer ? api.done() : api.fail()))
      ];
    },

    clock(def, api) {
      const st = api.st;
      if (st.min === undefined) st.min = 0; // минуты от 12:00, по кругу 12 часов
      const move = d => { st.min = (st.min + d + 720) % 720; E13.audio.play('mech'); api.update(); };
      const h = Math.floor(st.min / 60), m = st.min % 60;
      const hand = (angle, len, width) => svg('line', {
        x1: 50, y1: 50, x2: 50 + Math.sin(angle) * len, y2: 50 - Math.cos(angle) * len,
        stroke: '#cfe0ff', 'stroke-width': width
      });
      const face = svg('svg', { viewBox: '0 0 100 100', class: 'clockface' },
        svg('circle', { cx: 50, cy: 50, r: 46, fill: '#0b1122', stroke: '#8a7142', 'stroke-width': 5 }),
        ...Array.from({ length: 12 }, (_, i) => {
          const a = i * Math.PI / 6;
          return svg('rect', { x: 49 + Math.sin(a) * 37, y: 49 - Math.cos(a) * 37, width: 2.5, height: 2.5, fill: '#5ff2e0' });
        }),
        hand((st.min / 720) * Math.PI * 2, 22, 4), hand((m / 60) * Math.PI * 2, 34, 2));
      const time = `${String(h || 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const steps = [[-60, '−1 ' + T(L('ч', 'h'))], [60, '+1 ' + T(L('ч', 'h'))], [-10, '−10'], [10, '+10'], [-1, '−1'], [1, '+1']];
      return [
        note(def.text), face,
        el('div', { class: 'digital', 'data-time': time }, time),
        el('div', { class: 'grid2' }, steps.map(([d, label]) => btn(label, () => move(d), '', { 'data-step': d }))),
        check(() => (st.min === def.answer ? api.done() : api.fail()))
      ];
    },

    sequence(def, api) {
      const st = api.st;
      st.seq = st.seq || [];
      const press = id => {
        st.seq.push(id);
        E13.audio.play('mech');
        if (def.answer[st.seq.length - 1] !== id) { st.seq = []; api.update(); api.fail(); return; }
        if (st.seq.length === def.answer.length) return api.done();
        api.update();
      };
      return [
        note(def.text),
        el('div', { class: 'progress' }, def.answer.map((_, i) => el('i', { class: i < st.seq.length ? 'lit' : '' }))),
        el('div', { class: 'books' }, def.items.map(id =>
          el('button', { type: 'button', class: 'book' + (st.seq.includes(id) ? ' pushed' : ''), 'data-item': id, onclick: () => press(id), 'aria-label': T(E13.symbolNames[id]) }, symbol(id, '#ffdca3'))))
      ];
    },

    chem(def, api) {
      const st = api.st;
      st.heated = st.heated || {};
      st.slots = st.slots || [0, 0, 0, 0];
      const vials = el('div', { class: 'vials' }, [1, 2, 3, 4].map(n => {
        const seen = st.heated[n];
        const info = def.vials[n];
        return el('div', { class: 'vial' },
          el('div', { class: 'tube', style: seen ? `--flame:${info.color}` : '' }, el('b', {}, '№' + n)),
          el('small', { class: 'flame-name' }, seen ? T(info.name) : '?'),
          def.lit ? btn(T(L('Нагреть', 'Heat')), () => { st.heated[n] = true; E13.audio.play('mech'); api.update(); }, 'small', { 'data-heat': n }) : null);
      }));
      const slots = el('div', { class: 'sockets' }, def.sockets.map((name, i) =>
        el('button', {
          type: 'button', class: 'socket', 'data-socket': name,
          onclick: () => { st.slots[i] = (st.slots[i] + 1) % 5; E13.audio.play('mech'); api.update(); }
        }, el('b', {}, name), el('span', {}, st.slots[i] ? '№' + st.slots[i] : '—'))));
      return [
        note(def.lit ? def.textLit : def.textCold), vials,
        note(L('Гнёзда реактора (нажимай, чтобы сменить пробирку):', 'Reactor sockets (tap to change the vial):')),
        slots,
        check(() => (st.slots.every((v, i) => v === def.answer[i]) ? api.done() : api.fail()))
      ];
    },

    mirrors(def, api) {
      const st = api.st, N = def.size, S = 20;
      if (!st.m) st.m = def.mirrors.map(q => q[3]);
      const at = (x, y) => def.mirrors.findIndex(q => q[0] === x && q[1] === y);
      let x = -1, y = def.entry, dx = 1, dy = 0, solved = false;
      const path = [[0, y * S + S / 2]];
      for (let i = 0; i < 60; i++) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= N || y >= N) {
          path.push([(x + 0.5 - dx / 2) * S, (y + 0.5 - dy / 2) * S]);
          solved = x === N && y === def.exit;
          break;
        }
        const k = at(x, y);
        if (k >= 0) {
          path.push([(x + 0.5) * S, (y + 0.5) * S]);
          [dx, dy] = st.m[k] === '/' ? [-dy, -dx] : [dy, dx];
        }
      }
      const turn = k => { st.m[k] = st.m[k] === '/' ? '\\' : '/'; E13.audio.play('mech'); api.update(); };
      const board = svg('svg', { viewBox: `-6 0 ${N * S + 12} ${N * S}`, class: 'board' });
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        board.append(svg('rect', { x: i * S + 0.5, y: j * S + 0.5, width: S - 1, height: S - 1, fill: '#111b30', stroke: '#2b3d62', 'stroke-width': 0.5 }));
      }
      board.append(
        svg('rect', { x: -6, y: def.entry * S + 5, width: 5, height: 10, fill: '#ff4d6d' }),
        svg('rect', { x: N * S + 1, y: def.exit * S + 5, width: 5, height: 10, fill: solved ? '#5ff2e0' : '#8a9bb5' }),
        svg('polyline', { points: path.map(q => q.join(',')).join(' '), fill: 'none', stroke: '#ff4d6d', 'stroke-width': 2, class: 'beam' }));
      def.mirrors.forEach(([mx, my], k) => {
        const fwd = st.m[k] === '/';
        board.append(
          svg('line', { x1: mx * S + 4, y1: my * S + (fwd ? 16 : 4), x2: mx * S + 16, y2: my * S + (fwd ? 4 : 16), stroke: '#cfe0ff', 'stroke-width': 2.5 }),
          svg('rect', { x: mx * S, y: my * S, width: S, height: S, fill: 'transparent', class: 'hit', tabindex: 0, 'data-mirror': k, onclick: () => turn(k), onkeydown: e => { if (e.key === 'Enter') turn(k); } }));
      });
      if (solved) setTimeout(api.done, 350);
      return [note(def.text), board];
    },

    switches(def, api) {
      const st = api.st;
      if (!st.l) st.l = new Array(def.lamps).fill(false);
      const all = st.l.every(Boolean);
      const press = i => {
        if (st.l.every(Boolean)) return;
        def.switches[i].forEach(k => { st.l[k] = !st.l[k]; });
        E13.audio.play('mech');
        api.update();
        if (st.l.every(Boolean)) setTimeout(api.done, 350);
      };
      return [
        note(def.text),
        el('div', { class: 'lamps' }, st.l.map((on, i) => el('div', { class: 'lamp' + (on ? ' lit' : ''), 'data-lamp': on ? 1 : 0 }, el('b', {}, String(i + 1))))),
        el('div', { class: 'breakers' }, def.switches.map((list, i) =>
          el('button', { type: 'button', class: 'breaker', 'data-switch': i, onclick: () => press(i) },
            el('b', {}, 'ABCDE'[i]), el('small', {}, list.map(k => k + 1).join(' '))))),
        all ? null : btn(T(E13.text.restart), () => { st.l = null; E13.audio.play('tap'); api.update(); }, 'small')
      ];
    },

    photos(def, api) {
      const st = api.st;
      st.order = st.order || def.start.slice();
      const tap = i => {
        if (st.pick === undefined || st.pick === null) st.pick = i;
        else {
          [st.order[st.pick], st.order[i]] = [st.order[i], st.order[st.pick]];
          st.pick = null;
        }
        E13.audio.play('paper');
        api.update();
      };
      const cards = st.order.map((id, i) => {
        const photo = def.items[id];
        const c = el('canvas', { width: 32, height: 24 });
        photo.draw(c.getContext('2d'));
        return el('button', { type: 'button', class: 'photo' + (st.pick === i ? ' pick' : ''), 'data-photo': id, onclick: () => tap(i) },
          c, el('span', {}, T(photo.cap)));
      });
      return [note(def.text), el('div', { class: 'photos' }, cards),
        check(() => (st.order.join() === def.answer.join() ? api.done() : api.fail()))];
    },

    stars(def, api) {
      const st = api.st;
      st.sel = st.sel || [];
      const same = set => set.length === st.sel.length && set.every(i => st.sel.includes(i));
      const toggle = i => {
        const at = st.sel.indexOf(i);
        if (at >= 0) st.sel.splice(at, 1); else st.sel.push(i);
        E13.audio.play('tap');
        if (st.sel.length === def.target.length) {
          if (same(def.target)) return api.done();
          const decoy = same(def.decoy);
          st.sel = [];
          api.update();
          return api.fail(decoy ? L('Так нарисовано на чертеже. Но телескоп переворачивает.', 'That is how the chart draws it. But the telescope flips things.') : null);
        }
        api.update();
      };
      const sky = svg('svg', { viewBox: '0 0 100 100', class: 'sky' });
      const line = st.sel.map(i => def.stars[i]).sort((a, b) => a[0] - b[0]);
      if (line.length > 1) sky.append(svg('polyline', { points: line.map(q => q.join(',')).join(' '), fill: 'none', stroke: '#5ff2e0', 'stroke-width': 0.6 }));
      def.stars.forEach(([x, y], i) => {
        const on = st.sel.includes(i);
        sky.append(
          svg('rect', { x: x - 1.3, y: y - 1.3, width: 2.6, height: 2.6, fill: on ? '#5ff2e0' : '#eef4ff' }),
          svg('circle', { cx: x, cy: y, r: 4.6, fill: 'transparent', class: 'hit', tabindex: 0, 'data-star': i, onclick: () => toggle(i), onkeydown: e => { if (e.key === 'Enter') toggle(i); } }));
      });
      return [note(def.text), sky];
    },

    gauges(def, api) {
      const st = api.st;
      st.v = st.v || [0, 0, 0];
      const solved = () => st.v.every((v, i) => v === def.targets[i]);
      const press = i => {
        if (solved()) return;
        def.buttons[i].forEach(k => { st.v[k] = (st.v[k] + 1) % def.mod; });
        E13.audio.play('mech');
        api.update();
        if (solved()) setTimeout(api.done, 350);
      };
      const bars = el('div', { class: 'gauges' }, st.v.map((v, i) =>
        el('div', { class: 'gauge' },
          el('div', { class: 'scale' }, Array.from({ length: def.mod }, (_, k) =>
            el('i', { class: (k <= v ? 'fill ' : '') + (k === def.targets[i] ? 'target' : '') }))),
          el('b', { 'data-gauge': v }, `${['α', 'β', 'γ'][i]} ${v}`))));
      return [
        note(def.text), bars,
        el('div', { class: 'breakers' }, def.buttons.map((list, i) =>
          el('button', { type: 'button', class: 'breaker', 'data-knob': i, onclick: () => press(i) },
            el('b', {}, ['I', 'II', 'III'][i]), el('small', {}, list.map(k => ['α', 'β', 'γ'][k] + '+1').join(' '))))),
        btn(T(E13.text.restart), () => { st.v = [0, 0, 0]; E13.audio.play('tap'); api.update(); }, 'small')
      ];
    },

    slide(def, api) {
      const st = api.st;
      st.p = st.p || def.start.slice();
      const full = document.createElement('canvas');
      full.width = full.height = 48;
      def.draw(full.getContext('2d'));
      const tap = i => {
        if (st.pick === undefined || st.pick === null) st.pick = i;
        else {
          [st.p[st.pick], st.p[i]] = [st.p[i], st.p[st.pick]];
          st.pick = null;
        }
        E13.audio.play('paper');
        if (st.p.every((v, k) => v === k)) { api.update(); setTimeout(api.done, 500); return; }
        api.update();
      };
      return [note(def.text), el('div', { class: 'tiles' }, st.p.map((piece, i) => {
        const c = el('canvas', { width: 16, height: 16 });
        c.getContext('2d').drawImage(full, (piece % 3) * 16, Math.floor(piece / 3) * 16, 16, 16, 0, 0, 16, 16);
        return el('button', { type: 'button', class: 'tile' + (st.pick === i ? ' pick' : ''), 'data-tile': piece, 'aria-label': String(i + 1), onclick: () => tap(i) }, c);
      }))];
    },

    final(def, api) {
      const abc = [...T(def.alphabet)], name = T(def.name), key = 'n' + E13.settings.data.lang;
      const time = dialRow(api, 't', DIGITS, 4);
      const who = dialRow(api, key, abc, name.length);
      const count = dialRow(api, 'c', DIGITS, 2);
      return [
        el('h3', {}, T(L('Минута, когда всё сломалось', 'The minute it all broke'))), time,
        el('h3', {}, T(L('Та, кого ты не спас', 'The one you did not save'))), who,
        el('h3', {}, T(L('Сколько человек село в кресло до тебя', 'People who sat in the chair before you'))), count,
        check(() => (read(api, 't', DIGITS).join('') === def.time && read(api, key, abc).join('') === name &&
          read(api, 'c', DIGITS).join('') === def.count ? api.done() : api.fail()))
      ];
    }
  };

  return {
    symbol,
    open(def, { state, onSave, onDone, onFail }) {
      const host = el('div', { class: 'puzzle', 'data-puzzle': def.type });
      let finished = false;
      const api = {
        st: state,
        update() { onSave(); draw(); },
        done() { if (finished || !host.isConnected) return; finished = true; onDone(); },
        fail(msg) { E13.audio.play('error'); host.classList.remove('shake'); void host.offsetWidth; host.classList.add('shake'); onFail(msg); }
      };
      const draw = () => host.replaceChildren(...types[def.type](def, api).filter(Boolean));
      E13.ui.sheet(T(def.title), host, { kind: 'puzzle' });
      draw();
    }
  };
})();
