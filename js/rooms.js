/* 13 комнат. Комната = фон (paint), интерактивные зоны (spots) и цепочка подсказок (hints).
   Координаты зон даны в пикселях сцены 192×256: [x, y, ширина, высота].
   Зона может реагировать на касание (act) и на предмет в руке (use). */
(() => {
  const ABC = L('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const say = (ru, en) => g => g.say(L(ru, en));

  function spot(id, r, ru, en, props) { return Object.assign({ id, r, label: L(ru, en) }, props); }

  /* Дверь: если открыта — ведёт дальше, иначе объясняет, чего не хватает */
  function door(n, r, ru, en, extra = {}) {
    return spot('door', r, 'Дверь', 'Door', Object.assign({
      glint: true,
      act: g => (g.f('d' + n) ? g.go(n + 1) : g.say(L(ru, en)))
    }, extra));
  }
  const solveDoor = (g, n, msg) => { g.set('d' + n); g.sound('door'); g.say(msg || E13.text.opened); };

  function symbol(p, id, x, y, color, s = 1) {
    E13.symbols[id].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') p.r(x + i * s, y + j * s, s, s, color); }));
  }
  function clockFace(p, cx, cy, rad, h, m) {
    p.circ(cx, cy, rad + 2, '#8a7142');
    p.circ(cx, cy, rad, '#dfe6f2');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      p.r(Math.round(cx + Math.sin(a) * (rad - 2)), Math.round(cy - Math.cos(a) * (rad - 2)), 1, 1, '#35415c');
    }
    const ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
    p.line(cx, cy, Math.round(cx + Math.sin(ha) * rad * 0.5), Math.round(cy - Math.cos(ha) * rad * 0.5), '#10172a');
    p.line(cx, cy, Math.round(cx + Math.sin(ma) * rad * 0.82), Math.round(cy - Math.cos(ma) * rad * 0.82), '#b0243f');
  }
  function crate(p, x, y, w, h) {
    p.box(x, y, w, h, '#6b4c32', '#96704a', '#33231a');
    p.frame(x + 3, y + 3, w - 6, h - 6, '#4a3424');
    p.line(x + 4, y + h - 5, x + w - 5, y + 4, '#4a3424');
    p.line(x + 5, y + h - 5, x + w - 4, y + 4, '#4a3424');
  }
  function monitor(p, x, y, w, h, on, rgb = '95,242,224') {
    p.box(x, y, w, h, '#2a3652', '#4a5c85', '#111829');
    p.r(x + 3, y + 3, w - 6, h - 6, on ? '#0d3f44' : '#070a12');
    if (on) {
      for (let i = y + 6; i < y + h - 5; i += 3) p.r(x + 5, i, (w - 10) - ((i * 7) % 11), 1, '#5ff2e0');
      p.glow(x + w / 2, y + h / 2, w * 0.8, rgb, 0.2);
      p.light(x + w / 2, y + h / 2, w * 1.3, 0.7);
    }
  }
  function books(p, x, y, w, seed) {
    const cols = ['#7a2f3d', '#2f4f7a', '#3d6b52', '#8a7142', '#55407a', '#394563'];
    let i = seed;
    for (let cx = x; cx < x + w - 4;) {
      const bw = 3 + (i * 7) % 3, bh = 16 + (i * 5) % 7;
      p.r(cx, y - bh, bw, bh, cols[i % cols.length]);
      p.r(cx, y - bh + 3, bw, 1, '#c9b07a');
      cx += bw + 1; i++;
    }
  }

  /* Картинки для фотоархива (32×24) */
  function photoArt(kind) {
    return c => {
      const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      r(0, 0, 32, 24, '#b9a98a'); r(0, 17, 32, 7, '#7d6c52');
      if (kind === 'pit') { r(6, 16, 20, 5, '#3a3024'); r(24, 4, 2, 13, '#3a3024'); r(14, 4, 12, 2, '#3a3024'); r(15, 6, 1, 5, '#3a3024'); }
      if (kind === 'open') { r(6, 6, 20, 12, '#4a3f30'); for (let i = 8; i < 25; i += 5) r(i, 8, 3, 3, '#e8dcc0'); r(14, 12, 4, 6, '#2a2218'); r(4, 13, 24, 2, '#a8343f'); }
      if (kind === 'team') { [5, 12, 19, 25].forEach((x, i) => { r(x, 8, 3, 3, '#2a2218'); r(x - 1, 11, 5, 8, i === 1 ? '#e8dcc0' : '#3a3024'); }); }
      if (kind === 'chair') { r(11, 6, 10, 9, '#2a2218'); r(10, 14, 12, 3, '#3a3024'); r(11, 17, 2, 4, '#2a2218'); r(19, 17, 2, 4, '#2a2218'); r(13, 3, 6, 3, '#4a3f30'); r(22, 8, 6, 2, '#3a3024'); }
      if (kind === 'fire') { r(7, 8, 18, 11, '#3a3024'); [9, 14, 19].forEach((x, i) => { r(x, 4 + i, 4, 8, '#b4482a'); r(x + 1, 2 + i * 2, 2, 5, '#d9822b'); }); r(12, 1, 8, 2, '#6a6055'); }
      r(0, 0, 32, 1, '#e8dcc0'); r(0, 23, 32, 1, '#e8dcc0'); r(0, 0, 1, 24, '#e8dcc0'); r(31, 0, 1, 24, '#e8dcc0');
    };
  }

  /* Семейный портрет для мозаики (48×48) */
  function portrait(c) {
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    r(0, 0, 48, 48, '#27406b'); r(0, 34, 48, 14, '#3b2c22');
    r(36, 3, 8, 8, '#ffe39b'); r(3, 4, 10, 14, '#8ec5ff'); r(7, 4, 2, 14, '#27406b'); r(3, 10, 10, 2, '#27406b');
    r(10, 16, 12, 11, '#e8b894'); r(9, 13, 14, 5, '#4a2e1c'); r(13, 20, 2, 2, '#10172a'); r(18, 20, 2, 2, '#10172a'); r(8, 27, 16, 17, '#3d8f6e'); r(14, 24, 4, 1, '#a8343f');
    r(28, 22, 11, 10, '#e8b894'); r(26, 19, 15, 5, '#b0562f'); r(26, 23, 3, 12, '#b0562f'); r(39, 23, 3, 12, '#b0562f'); r(31, 26, 2, 2, '#10172a'); r(35, 26, 2, 2, '#10172a'); r(26, 32, 16, 14, '#c9425a'); r(32, 30, 3, 1, '#a8343f');
    r(21, 36, 8, 6, '#dfe6f2'); r(29, 37, 2, 3, '#dfe6f2'); r(23, 33, 1, 2, '#9fb0cc');
  }

  /* Звёзды: перевёрнутый на 180° зигзаг (цель) и такой же, как на чертеже (обманка) */
  const STARS = [
    [84, 64], [74, 72], [66, 58], [54, 68], [48, 50],
    [8, 16], [18, 8], [26, 22], [38, 12], [44, 30],
    [62, 12], [86, 20], [72, 34], [92, 46], [12, 48], [28, 60], [10, 78], [32, 88], [60, 90], [92, 88], [56, 30], [40, 74]
  ];

  const R = [];

  /* 01 — THE BEGINNING */
  R.push({
    id: 1, name: L('Пробуждение', 'The Beginning'),
    intro: L('Ты открываешь глаза на чужой кровати. Ни имени, ни вчерашнего дня. Только дверь с красной лампой.', 'You open your eyes on a stranger\'s bed. No name, no yesterday. Only a door with a red lamp.'),
    dark: 0.56,
    paint(p, s, t) {
      p.wall('#1c2844', '#151f38', '#10182c');
      p.floor('#1a1d2c', '#1f2334', '#0f111c');
      /* окно с решёткой */
      p.r(14, 30, 34, 30, '#0b101c'); p.r(17, 33, 28, 24, '#16335c');
      p.r(34, 37, 6, 6, '#d5e6ff'); p.glow(37, 40, 18, '140,180,255', 0.3); p.light(31, 46, 40, 0.6);
      for (let x = 24; x < 45; x += 8) p.r(x, 33, 2, 24, '#0b101c');
      p.r(14, 60, 34, 2, '#3d5578');
      /* надпись невидимыми чернилами */
      if (s.flags.uv1) {
        p.txt(62, 66, '417', '#c4a5ff', 4);
        p.line(60, 90, 110, 92, '#8b5cf6');
        p.glow(84, 76, 36, '167,123,255', 0.35); p.light(84, 76, 40, 0.8);
      } else p.speckle(56, 60, 60, 36, '#243457', 0.05, 5);
      p.lamp(70, 24);
      p.door(142, 84, 36, 100, s.flags.d1);
      /* кровать */
      p.box(4, 152, 76, 34, '#39466a', '#56679a', '#1a2138');
      p.r(4, 186, 6, 18, '#2b2030'); p.r(74, 186, 6, 18, '#2b2030');
      p.r(2, 132, 5, 54, '#4a3a4c');
      p.box(8, 141, 28, 13, '#b9c4da', '#e6ecf8', '#7b88a6');
      p.r(28, 158, 52, 26, '#2b3a60'); p.r(28, 158, 52, 2, '#44588a'); p.line(40, 164, 62, 182, '#222f50');
      /* стол с ящиком */
      p.table(84, 154, 50, 40);
      p.box(92, 162, 32, 13, '#4b3a2d', '#6e5542', '#261b14'); p.r(105, 168, 6, 2, '#c9a86a');
      p.paper(87, 140, 12, 13);
      /* ящичек с кодовым замком */
      p.box(108, 137, 22, 17, '#54627f', '#7d8fb3', '#2a3348');
      if (s.flags.box1) { p.r(108, 131, 22, 6, '#3b465f'); p.r(111, 139, 16, 4, '#10172a'); }
      else { p.r(113, 143, 12, 6, '#10172a'); [115, 119, 123].forEach(x => p.r(x, 145, 1, 2, '#ffc267')); p.glow(119, 146, 9, '255,194,103', 0.25); }
      /* расшатанная половица */
      p.r(100, 228, 30, 9, s.secrets.includes('s1') ? '#07080e' : '#232738');
      p.r(101, 229, 1, 1, '#4a516e'); p.r(127, 234, 1, 1, '#4a516e');
    },
    spots: [
      spot('wall', [56, 58, 62, 40], 'Стена', 'Wall', {
        act: say('Голая стена. Кое-где краска лежит странными мазками.', 'A bare wall. The paint has odd streaks here and there.'),
        use: { uvlight: g => { g.set('uv1'); g.sound('success'); g.say(L('В фиолетовом свете проступают цифры.', 'Numbers appear in the violet light.')); } }
      }),
      spot('pillow', [6, 134, 32, 22], 'Подушка', 'Pillow', {
        glint: true,
        act: g => (g.f('batt') ? g.say(L('Подушка. Больше под ней ничего.', 'A pillow. Nothing else under it.'))
          : (g.set('batt'), g.give('battery'), g.say(L('Под подушкой лежит батарейка.', 'There is a battery under the pillow.'))))
      }),
      spot('bed', [6, 158, 72, 34], 'Кровать', 'Bed', { act: say('Простыня холодная. Ты лежал здесь долго.', 'The sheet is cold. You have been lying here a long time.') }),
      spot('paper', [85, 136, 18, 20], 'Записка', 'Note', { glint: true, act: g => g.note('n1') }),
      spot('box', [106, 132, 26, 23], 'Шкатулка с замком', 'Locked box', {
        glint: true, show: s => !s.flags.box1,
        act: g => g.puzzle({ type: 'code', key: 'p1', title: L('Шкатулка', 'The box'), answer: '417', text: L('Три цифровых колёсика. Цифры где-то в этой комнате.', 'Three number wheels. The digits are somewhere in this room.') },
          () => { g.set('box1'); g.give('key1'); g.say(L('Крышка откидывается. Внутри железный ключ.', 'The lid pops open. Inside is an iron key.')); })
      }),
      spot('drawer', [90, 160, 36, 20], 'Ящик стола', 'Desk drawer', {
        glint: true,
        act: g => (g.f('flash') ? g.say(L('Пустой ящик.', 'An empty drawer.'))
          : (g.set('flash'), g.give('flashlight'), g.say(L('Фонарик с фиолетовым стеклом. Без батарейки.', 'A flashlight with purple glass. No battery.'))))
      }),
      spot('plank', [98, 222, 34, 22], 'Половица', 'Floorboard', {
        act: g => g.secret('s1', L('Половица шатается. Под ней старая кассета.', 'The floorboard is loose. There is an old tape under it.'))
      }),
      door(1, [140, 82, 42, 104], 'Заперто. Нужен ключ.', 'Locked. You need a key.', {
        use: { key1: g => {
          if (g.f('d1')) return;
          if (!g.s.inv.includes('uvlight')) return g.say(L('Ключ подходит. Но фонарик с фиолетовым стеклом явно ещё пригодится: сначала собери его.', 'The key fits. But that purple flashlight is clearly worth keeping: assemble it first.'));
          g.take('key1'); solveDoor(g, 1);
        } }
      })
    ],
    hints: [
      { done: s => s.flags.batt && s.flags.flash, text: [L('Обыщи то, на чём спал, и то, за чем пишут.', 'Search where you slept and where people write.'), L('Нажми на подушку и на ящик стола.', 'Tap the pillow and the desk drawer.')] },
      { done: s => s.inv.includes('uvlight') || s.flags.uv1, text: [L('Две вещи подходят друг к другу.', 'Two of your items fit together.'), L('Открой «Вещи», возьми батарейку в руку, затем выбери фонарик и соедини.', 'Open Inventory, hold the battery, then pick the flashlight and combine.')] },
      { done: s => s.flags.uv1, text: [L('Такой свет показывает невидимое. Что здесь подозрительно пустое?', 'This light shows the invisible. What looks suspiciously empty?'), L('Возьми УФ-фонарик в руку и нажми на стену над столом.', 'Hold the UV flashlight and tap the wall above the desk.')] },
      { done: s => s.flags.box1, text: [L('Цифры на стене открывают что-то на столе.', 'The numbers on the wall open something on the desk.'), L('Код шкатулки: 417.', 'The box code is 417.')] },
      { done: s => s.flags.d1, text: [L('У тебя есть ключ.', 'You have a key.'), L('Возьми ключ в руку и нажми на дверь.', 'Hold the key and tap the door.')] }
    ]
  });

  /* 02 — THE LIBRARY */
  R.push({
    id: 2, name: L('Библиотека', 'The Library'),
    intro: L('Пахнет пылью и воском. Кто-то читал здесь по ночам и очень не хотел, чтобы поняли, что именно.', 'Dust and candle wax. Someone read here at night and did not want anyone to know what.'),
    dark: 0.58,
    paint(p, s) {
      p.wall('#2a2036', '#231a2e', '#171022', 'paper');
      p.floor('#221a20', '#2a2027', '#130e12');
      /* стеллаж */
      p.box(4, 62, 62, 122, '#4a3428', '#6b4d3a', '#22170f');
      [92, 122, 152, 180].forEach((y, i) => { p.r(8, y - 24, 54, 24, '#180f0b'); books(p, 9, y, 52, i * 3 + 1); p.r(7, y, 56, 3, '#5e4331'); });
      /* сова */
      p.circ(20, 50, 8, '#7a5c40'); p.r(14, 54, 13, 8, '#7a5c40'); p.r(14, 41, 3, 4, '#7a5c40'); p.r(24, 41, 3, 4, '#7a5c40');
      p.r(15, 47, 4, 4, '#ffd36b'); p.r(22, 47, 4, 4, '#ffd36b'); p.r(19, 52, 3, 3, '#c98a3a');
      p.glow(20, 49, 11, '255,194,103', 0.3);
      /* витраж */
      p.r(72, 18, 48, 66, '#0d0a14'); p.circ(96, 42, 20, '#1d2f66'); p.r(76, 42, 41, 38, '#1d2f66');
      symbol(p, 'moon', 89, 30, '#cfe0ff', 2); p.r(95, 22, 2, 58, '#0d0a14'); p.r(76, 58, 41, 2, '#0d0a14');
      symbol(p, 'star', 82, 64, '#ffc267'); symbol(p, 'eye', 103, 64, '#5ff2e0');
      p.glow(96, 48, 34, '110,140,255', 0.22); p.light(96, 90, 80, 0.8);
      p.r(80, 87, 32, 5, '#8a7142'); p.r(83, 89, 26, 1, '#35291a');
      /* бюст на постаменте */
      p.circ(96, 112, 8, '#c8cfda'); p.r(90, 118, 13, 8, '#c8cfda'); p.r(86, 125, 21, 5, '#aab3c2'); p.r(92, 110, 2, 1, '#5b6578'); p.r(98, 110, 2, 1, '#5b6578');
      p.box(86, 130, 21, 20, '#6d7589', '#949db2', '#3b4152'); p.txt(91, 137, 'III', '#141824');
      /* пюпитр */
      p.r(94, 172, 5, 30, '#3d2b20'); p.r(86, 200, 21, 3, '#3d2b20');
      p.box(78, 158, 37, 15, '#5a4030', '#7d5b44', '#2b1d14');
      p.paper(82, 152, 14, 12); p.paper(98, 152, 14, 12);
      /* стол с дневником */
      p.table(116, 164, 24, 30); p.paper(121, 154, 12, 10);
      p.door(146, 90, 34, 94, s.flags.d2);
      p.lamp(134, 30);
      /* стопка книг */
      [['#2f4f7a', 152, 226], ['#3d6b52', 154, 220], ['#7a2f3d', 151, 214]].forEach(([c, x, y], i) => {
        if (i === 2 && s.secrets.includes('s2')) return;
        p.box(x, y, 24, 6, c, '#8c96b0', '#0e1018');
      });
    },
    spots: [
      spot('owl', [8, 38, 26, 26], 'Деревянная сова', 'Wooden owl', {
        glint: true,
        act: g => {
          if (!g.f('cipher2')) return g.say(L('Деревянная сова. Смотрит так, будто чего-то ждёт.', 'A wooden owl. It looks as if it is waiting for something.'));
          if (g.f('lens')) return g.say(L('Сова пуста.', 'The owl is empty.'));
          g.set('lens'); g.give('lens'); g.say(L('Ты поворачиваешь голову совы. Из тайника выпадает линза.', 'You twist the owl\'s head. A lens drops out of a hidden slot.'));
        }
      }),
      spot('shelf', [6, 68, 60, 116], 'Стеллаж', 'Bookshelf', {
        glint: true,
        act: g => {
          if (g.f('d2')) return g.say(L('Стеллаж щёлкнул и успокоился.', 'The shelf has clicked and gone quiet.'));
          if (!g.f('read2')) return g.say(L('Пять книг утоплены в полку и нажимаются, как клавиши. Наугад не выйдет: где-то здесь записан порядок.', 'Five books are set into the shelf like keys. Guessing is pointless: the order is written somewhere here.'));
          g.puzzle({ type: 'sequence', key: 'p2b', title: L('Книги с тиснением', 'Embossed books'), items: ['sun', 'cross', 'moon', 'star', 'eye'], answer: ['moon', 'eye', 'star', 'sun'], text: L('Пять книг утоплены в полку и нажимаются, как клавиши. Важен порядок.', 'Five books are set into the shelf like keys. The order matters.') },
            () => solveDoor(g, 2, L('За стеллажом щёлкает засов. Дверь открыта.', 'A bolt clicks behind the shelf. The door is open.')));
        }
      }),
      spot('inscription', [74, 84, 44, 14], 'Мелкая надпись', 'Tiny inscription', {
        glint: true,
        act: g => (g.f('read2') ? g.say(L('«Читай полку так: луна, глаз, звезда, солнце».', '"Read the shelf like this: moon, eye, star, sun."'))
          : g.say(L('Под витражом табличка с крошечными буквами. Без увеличения не прочитать.', 'A plate under the window with tiny letters. You cannot read it without magnifying.'))),
        use: { lens: g => { g.set('read2'); g.sound('success'); g.say(L('Через линзу читается: «Читай полку так: луна, глаз, звезда, солнце».', 'Through the lens: "Read the shelf like this: moon, eye, star, sun."')); } }
      }),
      spot('bust', [82, 102, 30, 48], 'Бюст', 'Bust', { glint: true, act: say('Юлий Цезарь. На постаменте выбито: III.', 'Julius Caesar. The plinth reads: III.') }),
      spot('lectern', [78, 150, 36, 34], 'Пюпитр с шифром', 'Lectern with a cipher', {
        glint: true,
        act: g => {
          if (g.f('cipher2')) return g.say(L('Расшифровано: «СОВА».', 'Deciphered: "OWL".'));
          g.puzzle({ type: 'letters', key: 'p2a', title: L('Зашифрованное слово', 'Encrypted word'), alphabet: ABC, answer: L('СОВА', 'OWL'), shift: 3, text: L('На раскрытой странице одно слово. Набери его расшифровку.', 'A single word on the open page. Enter what it really says.') },
            () => { g.set('cipher2'); g.say(L('Получается слово «СОВА».', 'The word is "OWL".')); });
        }
      }),
      spot('diary', [118, 152, 22, 20], 'Лист из дневника', 'Diary page', { glint: true, act: g => g.note('n2') }),
      spot('stack', [148, 208, 32, 26], 'Стопка книг', 'Stack of books', { act: g => g.secret('s2', L('Верхняя книга полая. Внутри кассета.', 'The top book is hollow. There is a tape inside.')) }),
      door(2, [144, 88, 38, 98], 'Ни ручки, ни скважины. Замок где-то за книгами.', 'No handle, no keyhole. The lock is somewhere behind the books.')
    ],
    hints: [
      { done: s => s.flags.cipher2, text: [L('На пюпитре шифр. Прочти лист из дневника и посмотри на бюст.', 'The lectern holds a cipher. Read the diary page and look at the bust.'), L('Каждая буква сдвинута на 3 вперёд, значит, отсчитай 3 назад. Ответ: СОВА.', 'Each letter is shifted 3 forward, so count 3 back. The answer is OWL.')] },
      { done: s => s.flags.lens, text: [L('Расшифрованное слово есть в этой комнате.', 'The decoded word exists in this room.'), L('Нажми на сову над стеллажом.', 'Tap the owl above the bookshelf.')] },
      { done: s => s.flags.read2, text: [L('Что-то здесь написано слишком мелко.', 'Something here is written too small.'), L('Возьми линзу в руку и нажми на табличку под витражом.', 'Hold the lens and tap the plate under the window.')] },
      { done: s => s.flags.d2, text: [L('Теперь ты знаешь порядок книг.', 'Now you know the book order.'), L('Стеллаж: луна, глаз, звезда, солнце.', 'Bookshelf: moon, eye, star, sun.')] }
    ]
  });

  /* 03 — THE LABORATORY */
  const VIALS = {
    1: { color: '#4dff88', name: L('зелёный', 'green') }, 2: { color: '#ff4d4d', name: L('красный', 'red') },
    3: { color: '#b06bff', name: L('фиолетовый', 'violet') }, 4: { color: '#ffe14d', name: L('жёлтый', 'yellow') }
  };
  function chem(g) {
    if (g.f('d3')) return g.say(L('Реактор гудит. Дверь открыта.', 'The reactor hums. The door is open.'));
    g.puzzle({
      type: 'chem', key: 'p3', title: L('Реактор', 'Reactor'), vials: VIALS, lit: g.f('burner'), sockets: ['Na', 'K', 'Li', 'Cu'], answer: [4, 3, 2, 1],
      textCold: L('Четыре пробирки без этикеток. Чтобы узнать, что внутри, нужен огонь, а горелка погашена.', 'Four unlabelled vials. To learn what is inside you need fire, and the burner is out.'),
      textLit: L('Горелка горит. Нагрей пробирки и расставь их по гнёздам.', 'The burner is lit. Heat the vials and load them into the sockets.')
    }, () => solveDoor(g, 3, L('Реактор вспыхивает бирюзовым, гидравлика открывает дверь.', 'The reactor flares teal and the hydraulics open the door.')));
  }
  R.push({
    id: 3, name: L('Лаборатория', 'The Laboratory'),
    intro: L('Белый кафель, реактор посреди комнаты. На дверце шкафа чужой рукой: «Мнемозина, этап 3».', 'White tiles and a reactor in the middle. Someone wrote on a cabinet: "Mnemosyne, stage 3".'),
    dark: 0.48,
    paint(p, s, t) {
      p.wall('#1d3a42', '#163038', '#0f232b');
      p.floor('#16242a', '#1c2d34', '#0b1418');
      p.paper(12, 46, 34, 44);
      [['#ff4d4d', 58], ['#ffe14d', 66], ['#4dff88', 74], ['#b06bff', 82]].forEach(([c, y]) => p.r(16, y, 5, 4, c));
      p.r(16, 50, 24, 3, '#2a3450');
      /* вентиляция */
      p.box(100, 12, 26, 14, '#3b5560', '#5b7d8a', '#16262c'); for (let y = 15; y < 24; y += 3) p.r(103, y, 20, 1, '#0a1215');
      /* шкаф */
      p.box(148, 34, 36, 40, '#8fa6ad', '#c2d6db', '#4b5e66'); p.r(165, 36, 2, 36, '#4b5e66'); p.r(161, 52, 3, 6, '#22333a'); p.r(169, 52, 3, 6, '#22333a');
      /* реактор */
      const on = s.flags.d3;
      p.box(74, 74, 52, 12, '#56708a', '#84a3c0', '#27364a');
      p.r(80, 86, 40, 70, '#0c2630'); p.r(83, 89, 34, 64, on ? '#1f8f86' : '#123946');
      for (let i = 0; i < 9; i++) p.r(88 + (i * 13) % 26, 146 - ((t / 40 + i * 17) % 52), 2, 2, on ? '#b7fff4' : '#2f7280');
      p.r(85, 91, 2, 58, 'rgba(255,255,255,.18)');
      p.box(72, 154, 56, 30, '#40536b', '#6a85a6', '#1c2636');
      ['Na', 'K', 'Li', 'Cu'].forEach((_, i) => { p.r(77 + i * 13, 161, 8, 10, '#0a1018'); p.r(79 + i * 13, 174, 4, 2, on ? '#5ff2e0' : '#ffc267'); });
      p.glow(100, 120, 40, '95,242,224', on ? 0.4 : 0.18); p.light(100, 120, 76, on ? 1 : 0.7);
      /* рабочий стол, горелка, пробирки */
      p.table(6, 172, 62, 36);
      p.r(14, 160, 10, 12, '#8a9bb5'); p.r(11, 170, 16, 3, '#5a6b86');
      if (s.flags.burner) { p.r(17, 150, 4, 10, '#4d9bff'); p.r(18, 147, 2, 5, '#bfe0ff'); p.glow(19, 154, 16, '80,160,255', 0.45); p.light(19, 156, 46, 0.8); }
      p.box(38, 164, 28, 8, '#6b4c32', '#96704a', '#33231a');
      [0, 1, 2, 3].forEach(i => { p.r(41 + i * 7, 148, 4, 18, '#cfe9ef'); p.r(42 + i * 7, 156, 2, 9, '#8ab9c6'); });
      p.door(144, 92, 36, 92, s.flags.d3);
      p.lamp(60, 22, '200,230,255');
    },
    spots: [
      spot('poster', [10, 44, 40, 48], 'Плакат', 'Poster', { glint: true, act: g => g.note('n3') }),
      spot('vent', [98, 8, 32, 22], 'Решётка вентиляции', 'Vent grille', { act: g => g.secret('s3', L('За решёткой вентиляции примотана кассета.', 'A tape is taped behind the vent grille.')) }),
      spot('cabinet', [146, 32, 40, 44], 'Шкафчик', 'Cabinet', {
        glint: true,
        act: g => (g.f('matchbox') ? g.say(L('Остались только пустые колбы.', 'Only empty flasks left.'))
          : (g.set('matchbox'), g.give('matches'), g.say(L('Среди колб лежит коробок спичек.', 'A matchbox sits among the flasks.'))))
      }),
      spot('reactor', [72, 74, 56, 110], 'Реактор', 'Reactor', { glint: true, act: chem }),
      spot('burner', [6, 144, 28, 32], 'Горелка', 'Burner', {
        glint: true,
        act: g => (g.f('burner') ? chem(g) : g.say(L('Газовая горелка. Газ идёт, но зажечь нечем.', 'A gas burner. The gas is on, but nothing to light it with.'))),
        use: { matches: g => { g.set('burner'); g.take('matches'); g.sound('mech'); g.say(L('Горелка загорается ровным синим пламенем.', 'The burner lights with a steady blue flame.')); } }
      }),
      spot('rack', [36, 144, 34, 30], 'Пробирки', 'Vials', { glint: true, act: chem }),
      door(3, [142, 90, 40, 96], 'Гидравлический замок. Он ждёт, когда заработает реактор.', 'A hydraulic lock. It is waiting for the reactor.')
    ],
    hints: [
      { done: s => s.flags.burner || s.inv.includes('matches'), text: [L('Чтобы что-то нагреть, нужен огонь. Проверь мебель.', 'To heat things you need fire. Check the furniture.'), L('Спички в шкафчике справа сверху.', 'The matches are in the cabinet at the top right.')] },
      { done: s => s.flags.burner, text: [L('Зажги горелку.', 'Light the burner.'), L('Возьми спички в руку и нажми на горелку.', 'Hold the matches and tap the burner.')] },
      { done: s => s.flags.d3, text: [L('Цвет пламени называет металл. Сверься с плакатом.', 'The flame colour names the metal. Check the poster.'), L('Гнёзда: Na = №4, K = №3, Li = №2, Cu = №1.', 'Sockets: Na = #4, K = #3, Li = #2, Cu = #1.')] }
    ]
  });

  /* 04 — THE CLOCK */
  R.push({
    id: 4, name: L('Часовая', 'The Clock'),
    intro: L('Тиканье со всех сторон, и ни одни часы не согласны друг с другом. Кто-то очень хотел помнить одну минуту.', 'Ticking everywhere, and no two clocks agree. Someone badly wanted to remember one minute.'),
    dark: 0.54,
    paint(p, s, t) {
      p.wall('#33241f', '#2b1d19', '#1c120f', 'paper');
      p.floor('#211915', '#291f1a', '#120c0a');
      clockFace(p, 36, 42, 17, 3, 32);
      clockFace(p, 96, 34, 17, 2, 37);
      clockFace(p, 156, 42, 17, 4, 22);
      p.r(70, 92, 52, 3, '#6b4c32'); p.paper(90, 78, 13, 14);
      /* напольные часы */
      p.box(18, 70, 42, 130, '#543621', '#7d5435', '#26170d');
      p.r(14, 64, 50, 8, '#6b4329'); p.r(20, 58, 38, 6, '#543621');
      p.circ(39, 94, 17, '#8a7142'); p.circ(39, 94, 15, '#dfe6f2');
      for (let i = 0; i < 12; i++) p.r(Math.round(39 + Math.sin(i * Math.PI / 6) * 12), Math.round(94 - Math.cos(i * Math.PI / 6) * 12), 1, 1, '#35415c');
      if (s.flags.d4) { p.line(39, 94, 46, 92, '#10172a'); p.line(39, 94, 51, 98, '#b0243f'); }
      else { p.line(39, 94, 39, 87, '#10172a'); if (s.flags.hand) p.line(39, 94, 39, 82, '#b0243f'); }
      p.r(27, 122, 24, 62, '#180e08');
      if (s.flags.d4) p.r(29, 124, 20, 58, '#0b0604');
      else { const sw = Math.sin(t / 420) * 6; p.line(39, 122, Math.round(39 + sw), 162, '#c9a86a'); p.circ(Math.round(39 + sw), 164, 5, '#d9b66b'); }
      p.glow(39, 94, 22, '255,194,103', 0.16); p.light(39, 100, 56, 0.6);
      /* ковёр с загнутым углом */
      p.box(70, 208, 86, 30, '#5c2636', '#8a3b4f', '#2c1019'); p.frame(75, 213, 76, 20, '#8a7142');
      for (let x = 82; x < 146; x += 12) p.r(x, 221, 4, 4, '#8a7142');
      if (!s.flags.gotHand) { p.line(143, 208, 155, 220, '#2c1019'); p.r(147, 209, 8, 5, '#a98a6a'); p.r(150, 214, 5, 3, '#a98a6a'); }
      /* кресло */
      p.box(82, 134, 36, 36, '#40546e', '#5d789c', '#1f2a3b'); p.box(78, 166, 44, 12, '#4a617f', '#6c8ab2', '#1f2a3b'); p.r(82, 178, 4, 14, '#26170d'); p.r(114, 178, 4, 14, '#26170d');
      p.door(140, 90, 38, 94, s.flags.d4);
      p.lamp(120, 56);
    },
    spots: [
      spot('clockL', [16, 22, 40, 40], 'Левые часы', 'Left clock', { act: say('Левые часы показывают 3:32.', 'The left clock shows 3:32.') }),
      spot('clockM', [76, 14, 40, 40], 'Средние часы', 'Middle clock', { act: say('Средние часы показывают 2:37.', 'The middle clock shows 2:37.') }),
      spot('clockR', [136, 22, 40, 40], 'Правые часы', 'Right clock', { act: say('Правые часы показывают 4:22.', 'The right clock shows 4:22.') }),
      spot('slip', [86, 74, 22, 22], 'Листок', 'Slip of paper', { glint: true, act: g => g.note('n4') }),
      spot('tall', [16, 62, 46, 138], 'Напольные часы', 'Tall clock', {
        glint: true,
        act: g => {
          if (g.f('d4')) return g.say(L('Часы остановились на 3:17.', 'The clock has stopped at 3:17.'));
          if (!g.f('hand')) return g.say(L('У больших часов нет минутной стрелки.', 'The tall clock is missing its minute hand.'));
          g.puzzle({ type: 'clock', key: 'p4', title: L('Настоящее время', 'True time'), answer: 197, text: L('Переведи стрелки на настоящее время той минуты.', 'Set the hands to the true time of that minute.') },
            () => { g.give('crowbar'); solveDoor(g, 4, L('Бой в тишине. Дверца часов распахивается: внутри монтировка. Дверь комнаты открыта.', 'The clock strikes. Its case swings open: a crowbar inside. The room door is open.')); });
        },
        use: { hand: g => { g.set('hand'); g.take('hand'); g.sound('mech'); g.say(L('Стрелка встала на место. Теперь часы можно перевести.', 'The hand clicks into place. Now the clock can be set.')); } }
      }),
      spot('chair', [78, 134, 44, 56], 'Кресло', 'Armchair', { act: say('Продавленное кресло. Кто-то ждал здесь часами.', 'A sagging armchair. Someone waited here for hours.') }),
      spot('rug', [70, 206, 90, 34], 'Ковёр', 'Rug', {
        act: g => (g.f('gotHand') ? g.say(L('Под ковром только пыль.', 'Only dust under the rug.'))
          : (g.set('gotHand'), g.give('hand'), g.say(L('Ты отгибаешь угол ковра. Там минутная стрелка.', 'You lift the corner of the rug. A minute hand.'))))
      }),
      door(4, [138, 88, 42, 98], 'Замок соединён тросиком с напольными часами.', 'The lock is wired to the tall clock.')
    ],
    hints: [
      { done: s => s.flags.gotHand, text: [L('Большим часам чего-то не хватает. Посмотри под ноги.', 'The tall clock is missing something. Look at your feet.'), L('Нажми на ковёр: угол загнут.', 'Tap the rug: its corner is folded.')] },
      { done: s => s.flags.hand, text: [L('Верни часам пропажу.', 'Give the clock what it lost.'), L('Возьми стрелку в руку и нажми на напольные часы.', 'Hold the hand and tap the tall clock.')] },
      { done: s => s.flags.d4, text: [L('Каждые настенные часы врут на известную величину. Исправь любые.', 'Each wall clock is off by a known amount. Correct any of them.'), L('3:32 минус 15 минут = 3:17.', '3:32 minus 15 minutes = 3:17.')] }
    ]
  });

  /* 05 — THE STORAGE */
  R.push({
    id: 5, name: L('Склад', 'The Storage'),
    intro: L('Коробки с номерами вместо имён. На одной из накладных: «Кресло, 1 шт. Оплачено».', 'Boxes labelled with numbers instead of names. One invoice reads: "Chair, 1 pc. Paid".'),
    dark: 0.56,
    paint(p, s) {
      p.wall('#232c33', '#1b2329', '#12181d', 'panel');
      p.floor('#1d2024', '#24282d', '#101214');
      [50, 90].forEach(y => { p.r(6, y, 108, 4, '#56636f'); });
      p.r(8, 40, 3, 100, '#3d4852'); p.r(108, 40, 3, 100, '#3d4852');
      crate(p, 14, 28, 26, 22); crate(p, 46, 34, 20, 16); crate(p, 76, 24, 30, 26);
      crate(p, 18, 68, 30, 22); crate(p, 56, 62, 24, 28); crate(p, 86, 72, 20, 18);
      /* кодовый ящик за досками */
      crate(p, 46, 148, 50, 40);
      p.r(64, 162, 15, 11, '#1a2130'); [66, 70, 74].forEach(x => p.r(x, 166, 2, 3, s.flags.box5 ? '#5ff2e0' : '#ffc267'));
      p.glow(71, 168, 12, s.flags.box5 ? '95,242,224' : '255,194,103', 0.3);
      if (s.flags.box5) { p.r(46, 140, 50, 8, '#54391f'); p.r(50, 149, 42, 6, '#0c0806'); }
      if (!s.flags.boards) {
        p.line(42, 150, 100, 176, '#a57c50'); p.line(42, 153, 100, 179, '#a57c50'); p.line(42, 156, 100, 182, '#8a6540');
        p.line(42, 184, 100, 154, '#a57c50'); p.line(42, 187, 100, 157, '#8a6540');
        p.paper(58, 140, 13, 12);
      } else p.paper(36, 120, 13, 12);
      /* бочка */
      p.box(6, 172, 30, 46, '#2f5a55', '#47847c', '#15302d'); p.r(6, 182, 30, 3, '#8a9bb5'); p.r(6, 206, 30, 3, '#8a9bb5');
      /* щиток грузовой двери */
      p.box(112, 108, 18, 34, '#3d4852', '#62717f', '#1b2128');
      p.r(119, 122, 4, 8, '#0a0d10');
      if (s.flags.d5) { p.line(121, 126, 126, 114, '#c9d6ee'); p.circ(126, 114, 3, '#ff4d6d'); }
      p.r(118, 134, 6, 3, s.flags.d5 ? '#5ff2e0' : '#ff4d6d');
      p.door(138, 70, 46, 114, s.flags.d5);
      if (!s.flags.d5) for (let y = 80; y < 180; y += 10) p.r(138, y, 46, 2, '#121a2d');
      p.lamp(100, 10);
    },
    spots: [
      spot('sticker', [52, 136, 28, 18], 'Наклейка с кодом', 'Code sticker', { glint: true, show: s => !s.flags.boards, act: g => g.note('n5') }),
      spot('sticker2', [32, 116, 22, 20], 'Наклейка с кодом', 'Code sticker', { glint: true, show: s => s.flags.boards, act: g => g.note('n5') }),
      spot('crate', [42, 154, 60, 36], 'Ящик с замком', 'Locked crate', {
        glint: true,
        act: g => {
          if (!g.f('boards')) return g.say(L('Ящик крест-накрест заколочен досками. Голыми руками не оторвать.', 'The crate is boarded up crosswise. Bare hands will not do it.'));
          if (g.f('box5')) return g.say(L('Ящик пуст.', 'The crate is empty.'));
          g.puzzle({ type: 'code', key: 'p5', title: L('Ящик кладовщика', 'Storekeeper\'s crate'), answer: '042', text: L('Три колёсика. Правила на наклейке.', 'Three wheels. The rules are on the sticker.') },
            () => { g.set('box5'); g.give('lever'); g.give('fuse'); if (!g.f('err5')) g.achieve('safe'); g.say(L('Внутри рукоять рычага и тяжёлый предохранитель.', 'Inside: a lever handle and a heavy fuse.')); },
            () => g.set('err5'));
        },
        use: { crowbar: g => { if (g.f('boards')) return; g.set('boards'); g.take('crowbar'); g.sound('door'); g.say(L('Доски трещат и отлетают. Под ними кодовый замок.', 'The boards crack off. There is a combination lock underneath.')); } }
      }),
      spot('barrel', [4, 170, 34, 50], 'Бочка', 'Barrel', { act: g => g.secret('s4', L('За бочкой что-то лежит. Это кассета.', 'Something lies behind the barrel. A tape.')) }),
      spot('panel', [108, 104, 26, 42], 'Щиток двери', 'Door panel', {
        glint: true,
        act: g => (g.f('d5') ? g.say(L('Рычаг поднят.', 'The lever is up.')) : g.say(L('Щиток грузовой двери. Из гнезда выдрана рукоять.', 'The freight door panel. Its handle has been pulled out.'))),
        use: { lever: g => { g.take('lever'); solveDoor(g, 5, L('Рычаг щёлкает, грузовая дверь ползёт вверх.', 'The lever clunks and the freight door rolls up.')); } }
      }),
      door(5, [136, 68, 50, 118], 'Грузовая дверь. Управляется щитком слева.', 'A freight door, run from the panel on the left.')
    ],
    hints: [
      { done: s => s.flags.boards, text: [L('Ящик заколочен. В часах ты кое-что прихватил.', 'The crate is nailed shut. You took something from the clock.'), L('Возьми монтировку в руку и нажми на ящик.', 'Hold the crowbar and tap the crate.')] },
      { done: s => s.flags.box5, text: [L('Начни со строки, где ни одной верной цифры, и вычёркивай.', 'Start with the line where nothing is right and cross those out.'), L('Код: 042.', 'The code is 042.')] },
      { done: s => s.flags.d5, text: [L('Щитку у грузовой двери не хватает детали.', 'The freight door panel lacks a part.'), L('Возьми рукоять в руку и нажми на щиток.', 'Hold the handle and tap the panel.')] }
    ]
  });

  /* 06 — THE MIRROR */
  const BEAM = {
    type: 'mirrors', key: 'p6', size: 5, entry: 3, exit: 1,
    mirrors: [[1, 3, '/', '\\'], [1, 1, '/', '\\'], [3, 1, '\\', '/'], [3, 4, '\\', '/'], [4, 4, '/', '\\'], [4, 1, '/', '\\'], [2, 3, '\\', '\\'], [0, 1, '/', '/'], [2, 0, '/', '/']],
    title: L('Зеркальный стенд', 'Mirror bench'),
    text: L('Нажимай на зеркала, чтобы повернуть. Луч должен войти в приёмник справа.', 'Tap the mirrors to turn them. The beam must reach the receiver on the right.')
  };
  R.push({
    id: 6, name: L('Зеркальная', 'The Mirror'),
    intro: L('Из зеркал на тебя смотрит незнакомец лет тридцати. Он повторяет твои движения с крошечной задержкой.', 'A stranger of about thirty looks out of the mirrors. He copies your moves with a tiny delay.'),
    dark: 0.56,
    paint(p, s, t) {
      p.wall('#221f3d', '#1b1833', '#131128', 'panel');
      p.floor('#1b1930', '#23203c', '#0e0d1a');
      /* большое зеркало */
      p.box(56, 34, 72, 118, '#8a7142', '#c9a86a', '#43351c');
      p.r(61, 39, 62, 108, s.flags.beam6 ? '#2a4a72' : '#090b14');
      if (s.flags.beam6) {
        const sway = Math.round(Math.sin(t / 900));
        p.circ(92 + sway, 108, 9, '#152642'); p.r(80 + sway, 117, 25, 30, '#152642');
        p.line(66, 70, 84, 44, '#4d79ad'); p.line(70, 76, 80, 62, '#4d79ad');
        p.light(92, 92, 56, 0.6);
      }
      if (s.flags.uv6) {
        ['tri', 'circ', 'square', 'cross'].forEach((id, i) => symbol(p, id, 64 + i * 15, 60, '#c4a5ff', 2));
        p.glow(92, 66, 36, '167,123,255', 0.35);
      }
      /* занавешенное зеркало */
      p.box(8, 68, 34, 94, '#6b6478', '#8d85a0', '#2f2b3a');
      for (let x = 13; x < 40; x += 7) p.line(x, 70, x - 2, 160, '#453f55');
      p.r(6, 66, 38, 4, '#8a7142');
      /* малое зеркало с надписью */
      p.box(8, 24, 36, 30, '#8a7142', '#c9a86a', '#43351c'); p.r(11, 27, 30, 24, '#1f3354');
      p.line(14, 34, 34, 33, '#ff4d6d'); p.line(16, 40, 38, 41, '#ff4d6d'); p.line(15, 46, 28, 46, '#ff4d6d');
      /* стенд с лучом */
      p.table(66, 178, 52, 30);
      p.r(70, 166, 8, 12, '#3d5578'); p.r(108, 166, 8, 12, '#3d5578');
      [86, 96].forEach(x => p.line(x, 176, x + 6, 166, '#cfe0ff'));
      p.r(78, 171, s.flags.beam6 ? 30 : 10, 1, '#ff4d6d'); p.glow(80, 171, 12, '255,77,109', 0.45);
      p.door(144, 92, 36, 92, s.flags.d6);
      ['tri', 'circ', 'square', 'cross'].forEach((_, i) => p.r(148 + i * 8, 76, 5, 5, s.flags.d6 ? '#5ff2e0' : '#3d5578'));
      p.lamp(140, 22, '181,140,255');
    },
    spots: [
      spot('lipstick', [6, 22, 40, 34], 'Надпись на зеркале', 'Writing on a mirror', { glint: true, act: g => g.note('n6') }),
      spot('covered', [6, 66, 38, 98], 'Занавешенное зеркало', 'Covered mirror', { act: g => g.secret('s5', L('Под тканью к раме приклеена кассета.', 'A tape is stuck to the frame under the cloth.')) }),
      spot('mirror', [58, 36, 68, 114], 'Большое зеркало', 'Large mirror', {
        glint: true,
        act: g => (g.f('uv6') ? g.say(L('Четыре знака в отражении. А зеркало меняет местами право и лево.', 'Four signs in the reflection. And a mirror swaps left and right.'))
          : g.f('beam6') ? g.say(L('Зеркало ожило. На стекле какие-то бесцветные разводы.', 'The mirror woke up. There are colourless smears on the glass.'))
            : g.say(L('Чёрное стекло. Ни отражения. Ему не хватает света.', 'Black glass, no reflection. It lacks light.'))),
        use: { uvlight: g => { if (!g.f('beam6')) return g.say(L('Стекло мёртвое. Сначала пусти в него свет.', 'The glass is dead. Get light into it first.')); g.set('uv6'); g.sound('success'); g.say(L('В ультрафиолете на стекле проступают четыре знака.', 'Four signs appear on the glass under UV.')); } }
      }),
      spot('bench', [62, 160, 60, 40], 'Стенд с лучом', 'Beam bench', {
        glint: true,
        act: g => (g.f('beam6') ? g.say(L('Луч держится на приёмнике.', 'The beam stays on the receiver.'))
          : g.puzzle(BEAM, () => { g.set('beam6'); g.say(L('Приёмник щёлкает. Большое зеркало наполняется светом.', 'The receiver clicks. The large mirror fills with light.')); }))
      }),
      door(6, [142, 72, 40, 114], '', '', {
        act: g => (g.f('d6') ? g.go(7) : g.puzzle({ type: 'dials', key: 'p6d', title: L('Замок со знаками', 'Sign lock'), options: ['tri', 'circ', 'square', 'cross', 'star', 'moon'], answer: ['cross', 'square', 'circ', 'tri'], text: L('Четыре колеса со знаками.', 'Four wheels of signs.') }, () => solveDoor(g, 6)))
      })
    ],
    hints: [
      { done: s => s.flags.beam6, text: [L('Большому зеркалу нужен свет. Посмотри на стенд внизу.', 'The big mirror needs light. Look at the bench below.'), L('Веди луч змейкой: вверх, вправо, вниз до края, вправо и снова вверх.', 'Snake the beam: up, right, down to the edge, right, then up again.')] },
      { done: s => s.flags.uv6, text: [L('Отражение что-то скрывает. У тебя есть особый свет.', 'The reflection hides something. You have a special light.'), L('Возьми УФ-фонарик и нажми на большое зеркало.', 'Hold the UV flashlight and tap the large mirror.')] },
      { done: s => s.flags.d6, text: [L('Зеркало переворачивает порядок.', 'A mirror reverses the order.'), L('Замок: крест, квадрат, круг, треугольник.', 'Lock: cross, square, circle, triangle.')] }
    ]
  });

  /* 07 — THE ELECTRIC ROOM */
  R.push({
    id: 7, name: L('Щитовая', 'The Electric Room'),
    intro: L('Темно. Гудит трансформатор. На полу мелом: «Свет выключили, чтобы никто не видел, куда её увезли».', 'Dark. A transformer hums. Chalked on the floor: "They cut the lights so no one would see where she was taken."'),
    dark: s => (s.flags.d7 ? 0.36 : s.flags.fused ? 0.58 : 0.72),
    paint(p, s, t) {
      p.wall('#2b2b30', '#232328', '#17171b');
      p.floor('#1c1c20', '#232328', '#0f0f12');
      for (let i = 0; i < 4; i++) { p.line(4 + i * 9, 0, 14 + i * 9, 100, '#101014'); p.line(186 - i * 8, 0, 160 - i * 8, 90, i % 2 ? '#5c2636' : '#1f3b5c'); }
      p.box(52, 72, 82, 100, '#4a5058', '#737c87', '#21252a');
      p.r(58, 80, 70, 84, '#1b1f24');
      const lamps = (s.pz.p7 && s.pz.p7.l) || [];
      for (let i = 0; i < 5; i++) {
        const on = s.flags.d7 || (s.flags.fused && lamps[i]);
        p.circ(66 + i * 13, 92, 4, on ? '#5ff2e0' : '#3a3f4d');
        if (on) p.glow(66 + i * 13, 92, 10, '95,242,224', 0.35);
      }
      for (let i = 0; i < 5; i++) { p.r(63 + i * 13, 114, 6, 30, '#0a0c0f'); p.r(62 + i * 13, s.flags.d7 ? 116 : 130, 8, 10, '#c9d6ee'); }
      p.txt(78, 152, '63A', '#ffc267');
      /* гнездо предохранителя */
      p.box(12, 108, 26, 36, '#4a5058', '#737c87', '#21252a'); p.r(20, 114, 10, 24, '#0a0c0f');
      if (s.flags.fused) { p.r(22, 116, 6, 20, '#eef4ff'); p.r(22, 116, 6, 4, '#8a9bb5'); p.r(22, 132, 6, 4, '#8a9bb5'); }
      p.r(23, 147, 4, 3, s.flags.fused ? '#5ff2e0' : '#ff4d6d'); p.glow(25, 148, 9, s.flags.fused ? '95,242,224' : '255,77,109', 0.6);
      p.paper(16, 62, 18, 24);
      p.box(4, 188, 40, 30, '#3d5578', '#5a7aa8', '#1c2942'); for (let x = 8; x < 40; x += 5) p.r(x, 192, 2, 22, '#1c2942');
      if (!s.flags.fused && Math.floor(t / 90) % 23 === 0) { p.line(44, 188, 52, 176, '#bfe0ff'); p.glow(48, 182, 14, '160,200,255', 0.8); }
      p.door(144, 92, 36, 92, s.flags.d7);
      p.light(30, 130, 46, 0.7); p.light(93, 100, 60, s.flags.fused ? 0.8 : 0.35);
      p.lamp(100, 26, '255,235,190', !!s.flags.d7);
    },
    spots: [
      spot('scheme', [12, 58, 26, 32], 'Схема на стене', 'Diagram on the wall', { glint: true, act: g => g.note('n7') }),
      spot('fusebox', [8, 104, 34, 50], 'Гнездо предохранителя', 'Fuse socket', {
        glint: true,
        act: g => g.say(g.f('fused') ? L('Предохранитель на месте.', 'The fuse is in.') : L('Пустое гнездо с маркировкой 63A.', 'An empty socket marked 63A.')),
        use: { fuse: g => { g.set('fused'); g.take('fuse'); g.sound('mech'); g.say(L('Щит ожил и тихо загудел.', 'The board hums to life.')); } }
      }),
      spot('panel', [52, 72, 82, 100], 'Рубильники', 'Breakers', {
        glint: true,
        act: g => {
          if (g.f('d7')) return g.say(L('Все пять секторов запитаны.', 'All five sectors have power.'));
          if (!g.f('fused')) return g.say(L('Щит мёртв. Чего-то не хватает в цепи.', 'The board is dead. Something is missing from the circuit.'));
          g.puzzle({ type: 'switches', key: 'p7', title: L('Подача питания', 'Power routing'), lamps: 5, switches: [[0, 1], [1, 2, 3], [2, 4], [0, 3], [3, 4]], text: L('Цифры под рубильником показывают, какие лампы он переключает. Зажги все пять.', 'The digits under a breaker show which lamps it flips. Light all five.') },
            () => solveDoor(g, 7, L('Свет заливает комнату. Замок двери получил питание.', 'Light floods the room. The door lock has power.')));
        }
      }),
      spot('transformer', [4, 186, 42, 34], 'Трансформатор', 'Transformer', { act: say('Гудит. Лучше не трогать.', 'It hums. Better not touch.') }),
      door(7, [142, 90, 40, 96], 'Электрозамок без питания.', 'An electric lock with no power.')
    ],
    hints: [
      { done: s => s.flags.fused, text: [L('Щиту не хватает детали. Ты уже нёс что-то керамическое.', 'The board lacks a part. You have been carrying something ceramic.'), L('Возьми предохранитель и нажми на пустое гнездо слева.', 'Hold the fuse and tap the empty socket on the left.')] },
      { done: s => s.flags.d7, text: [L('Каждый рубильник нужно щёлкнуть не больше одного раза. Порядок не важен.', 'No breaker needs more than one flip. Order does not matter.'), L('Сбрось и нажми B, D и E.', 'Reset, then press B, D and E.')] }
    ]
  });

  /* 08 — THE ARCHIVE */
  const PHOTOS = {
    type: 'photos', key: 'p8', title: L('Сейф с фотозамком', 'Photo-lock safe'),
    items: {
      team: { cap: L('Команда', 'The team'), draw: photoArt('team') }, fire: { cap: L('Пожар', 'The fire'), draw: photoArt('fire') },
      pit: { cap: L('Котлован', 'The pit'), draw: photoArt('pit') }, chair: { cap: L('Кресло', 'The chair'), draw: photoArt('chair') },
      open: { cap: L('Открытие', 'Opening'), draw: photoArt('open') }
    },
    start: ['team', 'fire', 'pit', 'chair', 'open'], answer: ['pit', 'open', 'team', 'chair', 'fire'],
    text: L('Пять снимков в прорезях. Нажми на два, чтобы поменять местами. Слева самый ранний.', 'Five photos in slots. Tap two to swap them. Earliest goes first.')
  };
  R.push({
    id: 8, name: L('Архив', 'The Archive'),
    intro: L('Папки, личные дела, фотографии. Институт прикладной памяти, отдел «Мнемозина». На двенадцатой папке сорван ярлык.', 'Folders, personnel files, photos. Institute of Applied Memory, Mnemosyne unit. The label on folder twelve is torn off.'),
    dark: 0.54,
    paint(p, s) {
      p.wall('#2c2a22', '#25231c', '#181711', 'panel');
      p.floor('#201d18', '#28241e', '#110f0c');
      /* картотека */
      for (let c = 0; c < 2; c++) for (let r = 0; r < 5; r++) {
        const x = 4 + c * 29, y = 72 + r * 23;
        p.box(x, y, 28, 22, '#53624f', '#75876f', '#29312a'); p.r(x + 9, y + 6, 10, 4, '#cfd8e6'); p.r(x + 11, y + 14, 6, 2, '#1c221d');
      }
      if (s.secrets.includes('s6')) p.r(34, 143, 26, 18, '#10130f');
      /* доска с фото */
      p.box(68, 30, 66, 52, '#7a5c40', '#9d7a57', '#3d2b1d');
      [[72, 35, 0], [94, 37, -1], [115, 34, 1], [80, 58, 1], [104, 59, 0]].forEach(([x, y]) => { p.r(x, y, 15, 18, '#e8dcc0'); p.r(x + 2, y + 2, 11, 11, '#6a5d48'); p.r(x + 6, y - 1, 2, 3, '#ff4d6d'); });
      p.line(79, 36, 111, 60, '#ff4d6d');
      p.paper(92, 90, 16, 18);
      /* сейф */
      p.box(76, 134, 48, 50, '#3d4a63', '#64769c', '#1b2234');
      if (s.flags.safe8) { p.r(81, 139, 38, 40, '#0a0d16'); p.r(116, 136, 14, 46, '#4a5a78'); }
      else { p.circ(100, 158, 11, '#8a9bb5'); p.circ(100, 158, 7, '#2a3449'); p.r(99, 149, 2, 9, '#eef4ff'); for (let i = 0; i < 5; i++) p.r(85 + i * 7, 173, 4, 3, '#ffc267'); p.glow(100, 158, 18, '255,194,103', 0.14); }
      /* считыватель */
      p.box(131, 116, 10, 18, '#26304a', '#4a5c85', '#10172a'); p.r(134, 119, 4, 2, s.flags.d8 ? '#5ff2e0' : '#ff4d6d'); p.r(133, 125, 6, 6, '#0a0d16');
      p.glow(136, 120, 7, s.flags.d8 ? '95,242,224' : '255,77,109', 0.5);
      p.door(146, 92, 34, 92, s.flags.d8);
      crate(p, 8, 200, 30, 24);
      p.lamp(100, 14);
    },
    spots: [
      spot('board', [68, 30, 66, 54], 'Доска с фотографиями', 'Photo board', { act: say('Лица людей замазаны чёрным. Кроме одного: девушка смеётся и держит две кружки.', 'The faces are blacked out, except one: a young woman laughing, holding two mugs.') }),
      spot('index', [88, 86, 24, 26], 'Опись', 'Index sheet', { glint: true, act: g => g.note('n8') }),
      spot('drawer12', [32, 139, 30, 23], 'Ящик картотеки', 'File drawer', { act: g => g.secret('s6', L('В ящике XII пусто, только кассета за перегородкой.', 'Drawer XII is empty, except for a tape behind the divider.')) }),
      spot('safe', [74, 132, 54, 54], 'Сейф', 'Safe', {
        glint: true,
        act: g => (g.f('safe8') ? g.say(L('Сейф открыт и пуст.', 'The safe is open and empty.'))
          : g.puzzle(PHOTOS, () => { g.set('safe8'); g.give('card'); g.say(L('Внутри пропуск директора.', 'Inside is the director\'s pass.')); }))
      }),
      spot('reader', [126, 110, 20, 30], 'Считыватель карт', 'Card reader', {
        glint: true,
        act: say('Считыватель. Нужен пропуск.', 'A card reader. It wants a pass.'),
        use: { card: g => { if (!g.f('d8')) solveDoor(g, 8); } }
      }),
      door(8, [146, 90, 36, 96], 'Дверь на магнитном замке. Рядом считыватель.', 'A magnetic lock, with a card reader beside it.', {
        use: { card: g => { if (!g.f('d8')) solveDoor(g, 8); } }
      })
    ],
    hints: [
      { done: s => s.flags.safe8, text: [L('Опись под доской говорит, что было раньше, а что позже.', 'The index under the board says what came before what.'), L('Порядок: котлован, открытие, команда, кресло, пожар.', 'Order: pit, opening, team, chair, fire.')] },
      { done: s => s.flags.d8, text: [L('Пропуск открывает двери.', 'A pass opens doors.'), L('Возьми пропуск в руку и нажми на считыватель.', 'Hold the pass and tap the reader.')] }
    ]
  });

  /* 09 — THE OBSERVATORY */
  const SKY = {
    type: 'stars', key: 'p9', stars: STARS, target: [0, 1, 2, 3, 4], decoy: [5, 6, 7, 8, 9],
    title: L('Окуляр телескопа', 'Telescope eyepiece'),
    text: L('Отметь пять звёзд созвездия Лины.', 'Mark the five stars of Lina\'s constellation.')
  };
  R.push({
    id: 9, name: L('Обсерватория', 'The Observatory'),
    intro: L('Купол раскрыт, над головой настоящее небо. Значит, ты не под землёй. Уже что-то.', 'The dome is open to a real sky. So you are not underground. That is something.'),
    dark: 0.46,
    paint(p, s, t) {
      p.r(0, 0, 192, 184, '#141c36');
      p.r(40, 0, 112, 92, '#050a1c');
      STARS.forEach(([x, y], i) => { const b = (Math.floor(t / 300) + i) % 7 === 0; p.r(44 + x, Math.round(y * 0.86), 1, 1, b ? '#5ff2e0' : '#cfe0ff'); });
      p.light(96, 44, 70, 0.7);
      for (let i = 0; i < 6; i++) p.line(40 - i * 8, 92 + i * 6, 40, 0, '#26345c');
      for (let i = 0; i < 6; i++) p.line(152 + i * 8, 92 + i * 6, 152, 0, '#26345c');
      p.r(38, 0, 3, 94, '#4a5c85'); p.r(151, 0, 3, 94, '#4a5c85'); p.r(0, 92, 192, 4, '#3d5578');
      p.floor('#171b2e', '#1f2440', '#0c0e1a');
      /* чертёж созвездия */
      p.paper(6, 44, 44, 40);
      const shape = [[0, 8], [10, 0], [18, 14], [30, 4], [36, 22]];
      shape.forEach(([x, y], i) => { if (i) p.line(10 + shape[i - 1][0], 52 + shape[i - 1][1], 10 + x, 52 + y, '#2f6fbf'); });
      shape.forEach(([x, y]) => p.r(9 + x, 51 + y, 3, 3, '#0b2a55'));
      /* телескоп */
      p.line(104, 150, 82, 196, '#8a9bb5'); p.line(105, 150, 128, 196, '#8a9bb5'); p.line(104, 150, 106, 200, '#8a9bb5');
      for (let i = 0; i < 12; i++) p.line(70 + i, 154 + i, 132 + i, 96 + i, i < 4 ? '#c9a86a' : i < 9 ? '#8a7142' : '#5c4a2a');
      p.circ(141, 106, 8, '#43351c'); p.circ(141, 106, 5, s.flags.lensIn ? '#5ff2e0' : '#0a0d16');
      if (s.flags.lensIn) p.glow(141, 106, 14, '95,242,224', 0.3);
      p.box(68, 156, 14, 10, '#26304a', '#4a5c85', '#10172a');
      /* стол и глобус */
      p.table(6, 164, 40, 34); p.paper(16, 150, 16, 14);
      p.circ(166, 190, 13, '#2f4f7a'); p.ring(166, 190, 16, '#8a7142'); p.line(158, 184, 172, 196, '#5ff2e0'); p.r(164, 206, 4, 12, '#8a7142'); p.r(156, 216, 20, 4, '#8a7142');
      p.door(150, 112, 32, 72, s.flags.d9);
      p.glow(28, 64, 24, '120,170,255', 0.12); p.light(28, 90, 56, 0.8); p.light(100, 170, 66, 0.7);
    },
    spots: [
      spot('chart', [4, 42, 48, 44], 'Чертёж созвездия', 'Constellation chart', { glint: true, act: say('Чертёж: пять звёзд ломаной линией. Подписано: «Брат».', 'A chart: five stars joined in a zigzag, titled "Brother".') }),
      spot('notebook', [12, 146, 26, 22], 'Тетрадь', 'Notebook', { glint: true, act: g => g.note('n9') }),
      spot('scope', [66, 96, 82, 104], 'Телескоп', 'Telescope', {
        glint: true,
        act: g => {
          if (g.f('d9')) return g.say(L('Созвездие «Брат» стоит в окуляре.', 'The constellation "Brother" sits in the eyepiece.'));
          if (!g.f('lensIn')) return g.say(L('В окуляре мутная пустота: нет линзы.', 'Just a blur in the eyepiece: the lens is missing.'));
          g.puzzle(SKY, () => solveDoor(g, 9, L('Механизм купола поворачивается, где-то внизу открывается дверь.', 'The dome mechanism turns and a door opens below.')));
        },
        use: { lens: g => { g.set('lensIn'); g.take('lens'); g.sound('mech'); g.say(L('Линза встала в окуляр. Теперь видно небо.', 'The lens seats in the eyepiece. Now the sky is sharp.')); } }
      }),
      spot('globe', [148, 188, 38, 34], 'Звёздный глобус', 'Star globe', { act: g => g.secret('s7', L('Глобус разнимается пополам. Внутри кассета.', 'The globe splits in two. There is a tape inside.')) }),
      door(9, [148, 108, 36, 76], 'Дверь связана с механизмом телескопа.', 'The door is geared to the telescope.')
    ],
    hints: [
      { done: s => s.flags.lensIn, text: [L('Телескопу нужна одна деталь. Ты читал ею мелкий шрифт.', 'The telescope needs one part. You used it on small print.'), L('Возьми линзу и нажми на телескоп.', 'Hold the lens and tap the telescope.')] },
      { done: s => s.flags.d9, text: [L('Прочитай тетрадь: телескоп всё переворачивает.', 'Read the notebook: the telescope flips everything.'), L('Ищи зигзаг в правой нижней части неба: это чертёж, повёрнутый на 180°.', 'Look for the zigzag at the lower right: the chart turned by 180°.')] }
    ]
  });

  /* 10 — THE CONTROL ROOM */
  R.push({
    id: 10, name: L('Пультовая', 'The Control Room'),
    intro: L('Отсюда управляли всем зданием. На мониторе застыла строка: «Сеанс №13. Испытуемый согласен».', 'The whole building was run from here. A frozen line on a screen: "Session #13. Subject consents."'),
    dark: s => (s.flags.power10 ? 0.44 : 0.64),
    paint(p, s, t) {
      p.wall('#1a2236', '#141b2c', '#0e1322', 'panel');
      p.floor('#161a28', '#1d2233', '#0b0d15');
      const on = s.flags.power10;
      monitor(p, 8, 30, 52, 36, on); monitor(p, 66, 22, 58, 44, on); monitor(p, 130, 30, 54, 36, on);
      monitor(p, 20, 72, 40, 28, on, '255,194,103');
      if (on) p.txt(84, 40, '13', '#eef4ff', 3);
      p.paper(132, 76, 14, 16);
      p.box(6, 126, 128, 58, '#38466a', '#5b6f9e', '#18203a'); p.r(6, 120, 128, 8, '#4a5c85');
      const v = (s.pz.p10 && s.pz.p10.v) || [0, 0, 0];
      [4, 5, 2].forEach((target, i) => {
        const x = 16 + i * 30;
        p.r(x, 132, 22, 30, '#0a0e18');
        for (let k = 0; k < 6; k++) p.r(x + 3, 158 - k * 5, 16, 3, on && k <= v[i] ? '#5ff2e0' : '#1f2a44');
        p.r(x + 20, 158 - target * 5, 2, 3, '#4dff88');
        if (on) p.glow(x + 11, 147, 16, '95,242,224', 0.14);
      });
      for (let i = 0; i < 9; i++) p.r(14 + i * 9, 170, 5, 4, on && (Math.floor(t / 400) + i) % 3 === 0 ? '#ffc267' : '#1f2a44');
      /* картоприёмник */
      p.box(108, 160, 22, 14, '#1b2338', '#4a5c85', '#0a0e18'); p.r(111, 166, 16, 2, '#000');
      p.r(117, 170, 4, 2, on ? '#5ff2e0' : '#ff4d6d'); p.glow(119, 171, 8, on ? '95,242,224' : '255,77,109', 0.5);
      /* главный рычаг */
      p.box(136, 138, 8, 46, '#2a3449', '#4a5c85', '#10172a');
      if (s.flags.d10) { p.line(140, 152, 140, 176, '#c9d6ee'); p.circ(140, 178, 4, '#ff4d6d'); }
      else { p.line(140, 160, 140, 134, '#c9d6ee'); p.circ(140, 132, 4, '#ff4d6d'); }
      p.door(150, 96, 32, 88, s.flags.d10);
      p.light(70, 150, 70, on ? 0.9 : 0.55);
      p.lamp(96, 8, '255,120,130', !on);
    },
    spots: [
      spot('screens', [64, 20, 62, 48], 'Мониторы', 'Monitors', { act: g => g.say(g.f('power10') ? L('Камеры показывают пустые комнаты. Ты узнаёшь каждую.', 'The cameras show empty rooms. You recognise every one.') : L('Экраны чёрные.', 'The screens are black.')) }),
      spot('memo', [128, 72, 22, 24], 'Служебная записка', 'Memo', { glint: true, act: g => g.note('n10') }),
      spot('console', [8, 124, 96, 58], 'Пульт', 'Console', {
        glint: true,
        act: g => {
          if (!g.f('power10')) return g.say(L('Пульт ждёт авторизации.', 'The console is waiting for authorisation.'));
          if (g.f('gauges')) return g.say(L('Все три шкалы на зелёных метках. Остался рычаг.', 'All three gauges are on green. Only the lever is left.'));
          g.puzzle({ type: 'gauges', key: 'p10', title: L('Связанные шкалы', 'Linked gauges'), mod: 6, targets: [4, 5, 2], buttons: [[0, 1], [1, 2], [0]], text: L('Каждая кнопка двигает свои шкалы. После 5 снова идёт 0. Цель отмечена зелёным.', 'Each button moves its own gauges. After 5 comes 0 again. Targets are green.') },
            () => { g.set('gauges'); g.say(L('Шкалы на месте. Рычаг разблокирован.', 'Gauges set. The lever is unlocked.')); });
        }
      }),
      spot('slot', [106, 156, 26, 22], 'Картоприёмник', 'Card slot', {
        glint: true,
        act: g => g.say(g.f('power10') ? L('Карта принята.', 'Card accepted.') : L('Щель для пропуска.', 'A slot for a pass.')),
        use: { card: g => { if (g.f('power10')) return; g.set('power10'); g.take('card'); g.sound('success'); g.say(L('«Добро пожаловать, директор». Пульт включается.', '"Welcome, Director." The console boots up.')); } }
      }),
      spot('lever', [133, 126, 16, 60], 'Главный рычаг', 'Main lever', {
        glint: true,
        act: g => {
          if (g.f('d10')) return g.say(L('Рычаг опущен.', 'The lever is down.'));
          if (!g.f('gauges')) { g.sound('error'); return g.say(L('Рычаг заблокирован, пока шкалы не выставлены.', 'The lever is locked until the gauges are set.')); }
          solveDoor(g, 10, L('Рычаг уходит вниз. По зданию прокатывается гул, дверь открывается.', 'The lever slams down. A rumble rolls through the building and the door opens.'));
        }
      }),
      door(10, [150, 92, 34, 94], 'Заперто системой здания.', 'Locked by the building system.')
    ],
    hints: [
      { done: s => s.flags.power10, text: [L('Пульт не включить без доступа.', 'The console needs access.'), L('Возьми пропуск и нажми на щель справа от пульта.', 'Hold the pass and tap the slot right of the console.')] },
      { done: s => s.flags.gauges, text: [L('Подумай, какие кнопки трогают только одну нужную шкалу. Начни с γ.', 'Think which buttons touch a given gauge. Start with γ.'), L('Сбрось, затем: I три раза, II два раза, III один раз.', 'Reset, then: I three times, II twice, III once.')] },
      { done: s => s.flags.d10, text: [L('Осталось одно движение.', 'One move left.'), L('Нажми на рычаг.', 'Tap the lever.')] }
    ]
  });

  /* 11 — THE HIDDEN ROOM */
  function capsule(g) {
    if (!g.f('heard')) return g.say(L('Стеклянный шкафчик с одной красной капсулой. Пока непонятно, что это.', 'A glass case with a single red capsule. You do not know what it is yet.'));
    if (g.s.memory === true) return g.say(L('Капсула пуста. Ты всё помнишь.', 'The capsule is empty. You remember.'));
    g.choose(L('Антагонист', 'The antagonist'), L('Если принять, память вернётся: и хорошее, и то, что ты натворил. Решение можно не принимать сразу, но дверь ждёт ответа.', 'If you take it, your memory returns: the good and what you did. The door waits for your answer.'), [
      { id: 'take', label: L('Принять и вспомнить', 'Take it and remember'), run: () => { g.s.memory = true; g.give('capsule'); g.achieve('memory'); solveDoor(g, 11, L('Всё возвращается разом: чай, смех Лины, запах дыма и твоя подпись под протоколом. Дверь открыта.', 'It all comes back at once: the tea, Lina laughing, the smell of smoke, and your signature on the protocol. The door is open.')); } },
      { id: 'leave', label: L('Оставить в шкафчике', 'Leave it in the case'), run: () => { g.s.memory = false; solveDoor(g, 11, L('Ты закрываешь стекло. Достаточно знать. Помнить необязательно. Дверь открыта.', 'You close the glass. Knowing is enough; remembering is optional. The door is open.')); } }
    ]);
  }
  R.push({
    id: 11, name: L('Тайная комната', 'The Hidden Room'),
    intro: L('За дверью маленький кабинет, которого нет ни на одной схеме. Две кружки на столе. Здесь кто-то жил.', 'A small study that is on no floor plan. Two mugs on the desk. Someone lived here.'),
    dark: 0.56,
    paint(p, s, t) {
      p.wall('#2a1c2c', '#231724', '#160d18', 'paper');
      p.floor('#1f141a', '#281a21', '#100a0d');
      /* портрет */
      p.box(64, 40, 64, 62, '#8a7142', '#c9a86a', '#43351c');
      p.r(70, 46, 52, 50, '#10172a');
      if (s.flags.portrait) { const c = document.createElement('canvas'); c.width = c.height = 48; portrait(c.getContext('2d')); p.image(c, 72, 47); }
      else for (let i = 0; i < 9; i++) p.r(73 + (i % 3) * 16, 48 + Math.floor(i / 3) * 16, 14, 14, ['#3d8f6e', '#27406b', '#c9425a', '#e8b894', '#3b2c22', '#b0562f'][(i * 5) % 6]);
      p.light(96, 72, 50, 0.6);
      /* стол, магнитофон, кружки */
      p.table(6, 162, 70, 38);
      p.box(14, 140, 40, 22, '#4a5058', '#737c87', '#21252a'); p.circ(24, 149, 5, '#1b1f24'); p.circ(44, 149, 5, '#1b1f24');
      const spin = s.flags.heard ? Math.floor(t / 150) % 4 : 0;
      [24, 44].forEach(x => p.r(x + [0, 3, 0, -3][spin], 149 + [-3, 0, 3, 0][spin], 1, 1, '#eef4ff'));
      p.r(30, 157, 8, 2, s.flags.heard ? '#5ff2e0' : '#ff4d6d'); p.glow(34, 158, 12, s.flags.heard ? '95,242,224' : '255,77,109', 0.35);
      [58, 68].forEach(x => { p.r(x, 154, 6, 8, '#cfd8e6'); p.r(x + 6, 156, 2, 3, '#cfd8e6'); });
      /* шкафчик с капсулой */
      p.box(96, 130, 32, 62, '#3d2b35', '#5f4553', '#1c1218'); p.r(100, 134, 24, 28, '#123946');
      if (s.memory !== true) { p.r(108, 146, 8, 5, '#ff4d6d'); p.r(116, 146, 3, 5, '#eef4ff'); p.glow(113, 148, 17, '255,77,109', 0.4); }
      p.r(102, 136, 2, 22, 'rgba(255,255,255,.2)'); p.light(112, 148, 36, 0.7);
      /* кресло для сна */
      p.box(8, 214, 56, 24, '#4a3347', '#6d4c69', '#22161f'); p.r(10, 206, 14, 10, '#b9c4da');
      p.door(144, 92, 36, 92, s.flags.d11);
      p.lamp(40, 34);
    },
    spots: [
      spot('portrait', [64, 40, 64, 64], 'Картина', 'Picture', {
        glint: true,
        act: g => (g.f('portrait') ? g.say(L('Двое: парень и рыжая девушка с белой кружкой. Парень похож на человека из зеркала.', 'Two people: a young man and a red-haired girl with a white mug. He looks like the man in the mirror.'))
          : g.puzzle({ type: 'slide', key: 'p11', title: L('Рассыпанный портрет', 'Scattered portrait'), draw: portrait, start: [4, 7, 2, 0, 8, 1, 6, 3, 5], text: L('Картина нарезана на девять плиток. Нажми на две, чтобы поменять местами.', 'The picture is cut into nine tiles. Tap two to swap them.') },
            () => { g.set('portrait'); g.sound('success'); g.say(L('Плитки защёлкиваются. В столе открывается ящичек с кассетой, она уже в магнитофоне.', 'The tiles lock. A desk drawer pops open with a tape, and it drops into the recorder.')); }))
      }),
      spot('recorder', [12, 136, 44, 28], 'Магнитофон', 'Tape recorder', {
        glint: true,
        act: g => {
          if (!g.f('portrait')) return g.say(L('Магнитофон без кассеты.', 'A recorder with no tape.'));
          g.set('heard'); g.note('n11');
        }
      }),
      spot('mugs', [55, 148, 22, 18], 'Кружки', 'Mugs', { act: say('Две кружки. В одной чай давно высох.', 'Two mugs. The tea in one dried out long ago.') }),
      spot('capsule', [96, 130, 32, 62], 'Шкафчик с капсулой', 'Capsule case', { glint: true, act: capsule }),
      door(11, [142, 90, 40, 96], 'Дверь не откроется, пока ты не решишь, что делать с капсулой.', 'The door will not open until you decide about the capsule.')
    ],
    hints: [
      { done: s => s.flags.portrait, text: [L('Начни с картины.', 'Start with the picture.'), L('Собери мозаику: меняй плитки по две, начиная с левого верхнего угла (окно).', 'Solve the mosaic by swapping pairs, starting from the top left corner (the window).')] },
      { done: s => s.flags.heard, text: [L('Теперь у магнитофона есть кассета.', 'Now the recorder has a tape.'), L('Нажми на магнитофон.', 'Tap the recorder.')] },
      { done: s => s.flags.d11, text: [L('Решение за тобой.', 'The choice is yours.'), L('Нажми на шкафчик с капсулой и выбери.', 'Tap the capsule case and choose.')] }
    ]
  });

  /* 12 — THE FINAL TEST */
  const testSolved = g => {
    if (g.f('t1') && g.f('t2') && g.f('t3') && !g.f('d12')) solveDoor(g, 12, L('Все три лампы испытания зелёные. Дверь открывается.', 'All three test lamps are green. The door opens.'));
  };
  R.push({
    id: 12, name: L('Последнее испытание', 'The Final Test'),
    intro: L('Три пульта и пять ламп на стене. Голос из динамика: «Проверка сохранности интеллекта. Начинайте».', 'Three consoles and five lamps on the wall. A speaker says: "Cognitive integrity check. Begin."'),
    dark: 0.5,
    paint(p, s) {
      p.wall('#301a28', '#271421', '#190c15', 'panel');
      p.floor('#20151d', '#2a1b26', '#100a0f');
      for (let i = 0; i < 5; i++) { p.circ(44 + i * 26, 40, 5, '#ffc267'); p.ring(44 + i * 26, 40, 8, '#8a7142'); p.glow(44 + i * 26, 40, 14, '255,194,103', 0.35); p.light(44 + i * 26, 46, 24, 0.7); }
      p.paper(88, 62, 16, 20);
      [[8, 't1'], [54, 't2'], [100, 't3']].forEach(([x, f], i) => {
        p.box(x, 116, 40, 68, '#3b4566', '#5d6c9b', '#1a2036');
        p.r(x + 5, 122, 30, 26, '#070a12');
        const col = s.flags[f] ? '#4dff88' : '#5ff2e0';
        if (i === 0) { p.txt(x + 10, 130, 'ABC', col, 2); }
        if (i === 1) { p.line(x + 8, 142, x + 18, 128, col); p.line(x + 18, 128, x + 32, 128, col); p.r(x + 29, 125, 5, 7, col); }
        if (i === 2) { for (let k = 0; k < 4; k++) p.r(x + 8 + k * 7, 130, 4, 10, col); }
        p.glow(x + 20, 135, 20, s.flags[f] ? '77,255,136' : '95,242,224', 0.22);
        p.circ(x + 20, 104, 3, s.flags[f] ? '#4dff88' : '#ff4d6d'); p.glow(x + 20, 104, 9, s.flags[f] ? '77,255,136' : '255,77,109', 0.45);
        p.light(x + 20, 140, 40, 0.7);
        for (let k = 0; k < 5; k++) p.r(x + 6 + k * 6, 156, 4, 3, '#1a2036');
      });
      p.door(148, 92, 34, 92, s.flags.d12);
    },
    spots: [
      spot('plate', [84, 60, 24, 26], 'Табличка', 'Plate', { glint: true, act: g => g.note('n12') }),
      spot('lamps', [34, 30, 124, 22], 'Лампы на стене', 'Lamps on the wall', { act: say('Горят все пять.', 'All five are lit.') }),
      spot('c1', [8, 114, 40, 72], 'Пульт шифра', 'Cipher console', {
        glint: true,
        act: g => (g.f('t1') ? g.say(L('Шифр принят.', 'Cipher accepted.'))
          : g.puzzle({ type: 'letters', key: 'p12a', title: L('Испытание: шифр', 'Test: cipher'), alphabet: ABC, answer: L('ДОМА', 'HOME'), shift: 5, text: L('Расшифруй слово. Сдвиг ты видишь на стене.', 'Decode the word. The shift is on the wall.') }, () => { g.set('t1'); g.say(L('Расшифровано: «ДОМА».', 'Decoded: "HOME".')); testSolved(g); }))
      }),
      spot('c2', [54, 114, 40, 72], 'Пульт зеркал', 'Mirror console', {
        glint: true,
        act: g => (g.f('t2') ? g.say(L('Луч на месте.', 'The beam is in place.'))
          : g.puzzle({ type: 'mirrors', key: 'p12b', size: 4, entry: 0, exit: 3, mirrors: [[1, 0, '\\', '/'], [1, 2, '\\', '/'], [3, 2, '\\', '/'], [3, 3, '\\', '/'], [2, 1, '/', '/'], [0, 3, '\\', '\\']], title: L('Испытание: луч', 'Test: beam'), text: L('Доведи луч до приёмника.', 'Guide the beam to the receiver.') }, () => { g.set('t2'); g.say(L('Приёмник принял луч.', 'The receiver caught the beam.')); testSolved(g); }))
      }),
      spot('c3', [100, 114, 40, 72], 'Пульт питания', 'Power console', {
        glint: true,
        act: g => (g.f('t3') ? g.say(L('Цепь замкнута.', 'Circuit closed.'))
          : g.puzzle({ type: 'switches', key: 'p12c', lamps: 4, switches: [[0, 1], [1, 2], [0, 2, 3], [1, 3]], title: L('Испытание: цепь', 'Test: circuit'), text: L('Зажги все четыре лампы.', 'Light all four lamps.') }, () => { g.set('t3'); g.say(L('Цепь замкнута.', 'Circuit closed.')); testSolved(g); }))
      }),
      door(12, [146, 90, 38, 96], 'Над дверью ждут три зелёных сигнала.', 'The door waits for three green signals.')
    ],
    hints: [
      { done: s => s.flags.t1, text: [L('Сдвиг равен числу горящих ламп. Считай назад по алфавиту.', 'The shift equals the number of lit lamps. Count back through the alphabet.'), L('Ответ: ДОМА.', 'The answer is HOME.')] },
      { done: s => s.flags.t2, text: [L('Луч должен опуститься из верхнего ряда в нижний.', 'The beam has to get from the top row to the bottom.'), L('Зеркала на пути должны стоять как «\\».', 'The mirrors on the path should all be "\\".')] },
      { done: s => s.flags.t3, text: [L('Каждый рубильник нажимается не больше раза.', 'No breaker needs a second press.'), L('Сбрось и нажми A, B и D.', 'Reset, then press A, B and D.')] }
    ]
  });

  /* 13 — THE EXIT */
  const needAnswer = (g, fn) => (g.f('answered') ? fn() : g.say(L('Сначала разберись с дверью. Она хочет знать, кто ты.', 'Deal with the door first. It wants to know who you are.')));
  R.push({
    id: 13, name: L('Выход', 'The Exit'),
    intro: L('Последняя дверь. За ней слышен ветер. Рядом серверы, терминал с выходом наружу и то самое кресло.', 'The last door. You hear wind behind it. Beside it: servers, a terminal with an outside line, and the chair.'),
    dark: 0.5,
    paint(p, s, t) {
      p.wall('#18223a', '#121b2f', '#0c1324', 'panel');
      p.floor('#151a28', '#1c2234', '#0a0c14');
      p.door(70, 66, 52, 118, s.flags.answered);
      p.paper(126, 66, 12, 16);
      /* серверы */
      p.box(8, 62, 42, 122, '#232c42', '#3f4d70', '#0e1322');
      for (let y = 70; y < 178; y += 12) {
        p.r(12, y, 34, 8, '#0a0e18');
        for (let k = 0; k < 5; k++) if ((Math.floor(t / 250) + y + k * 3) % 4) p.r(15 + k * 6, y + 3, 2, 2, k % 2 ? '#5ff2e0' : '#4dff88');
      }
      p.glow(29, 122, 34, '95,242,224', 0.12);
      p.box(52, 140, 12, 22, '#4a1d26', '#7a3040', '#220c11'); p.r(56, 144, 4, 8, '#ff4d6d'); p.glow(58, 148, 11, '255,77,109', 0.45);
      /* терминал */
      p.table(140, 150, 46, 40);
      monitor(p, 146, 116, 36, 30, true); p.r(160, 146, 8, 4, '#2a3652'); p.r(148, 150, 32, 3, '#8a9bb5');
      /* кресло забвения */
      p.box(132, 188, 40, 36, '#394058', '#5a6488', '#181c2a'); p.box(126, 216, 52, 12, '#444c68', '#6a759e', '#181c2a'); p.r(148, 228, 8, 14, '#2a2f42'); p.r(136, 240, 32, 4, '#2a2f42');
      p.r(140, 182, 24, 8, '#8a9bb5'); p.r(144, 188, 16, 3, '#b58cff'); p.glow(152, 190, 24, '181,140,255', 0.3); p.light(152, 204, 40, 0.7);
      p.light(96, 130, 82, 0.7);
      p.lamp(40, 24, '200,225,255');
    },
    spots: [
      spot('engraving', [123, 62, 20, 24], 'Гравировка', 'Engraving', { glint: true, act: g => g.note('n13') }),
      spot('door', [68, 62, 54, 124], 'Выходная дверь', 'Exit door', {
        glint: true,
        act: g => {
          if (!g.f('answered')) {
            return g.puzzle({ type: 'final', key: 'p13', title: L('Кто ты?', 'Who are you?'), time: '0317', name: L('ЛИНА', 'LINA'), count: '12', alphabet: ABC },
              () => { g.set('answered'); g.sound('door'); g.say(L('Замки отщёлкиваются один за другим. Дверь открыта. Но уйти можно не только через неё.', 'The locks snap open one by one. The door is open. But it is not the only way to end this.')); });
          }
          g.confirm(L('Выйти в ночь?', 'Walk out into the night?'), L('Уйти', 'Leave'), () => g.end(g.s.memory ? 'architect' : 'runaway'));
        }
      }),
      spot('servers', [6, 60, 44, 126], 'Серверы', 'Servers', { act: say('Здесь лежит весь протокол «Мнемозина» и записи памяти.', 'The whole Mnemosyne protocol and the memory records live here.') }),
      spot('switch', [50, 134, 18, 32], 'Аварийный рубильник', 'Emergency switch', { glint: true, act: g => needAnswer(g, () => g.confirm(L('Замкнуть проводку и сжечь серверы? Все записи исчезнут.', 'Short the wiring and burn the servers? All records will be gone.'), L('Сжечь', 'Burn it'), () => g.end('ashes'))) }),
      spot('terminal', [142, 112, 44, 44], 'Терминал', 'Terminal', {
        glint: true,
        act: g => needAnswer(g, () => {
          const missing = 7 - g.s.secrets.length;
          if (!g.s.memory) return g.say(L('Терминал просит описать, что произошло. Ты не помнишь. Капсула осталась в тайной комнате (Меню → Комнаты).', 'The terminal asks what happened. You do not remember. The capsule is still in the hidden room (Menu → Rooms).'));
          if (missing > 0) return g.say(L(`Без доказательств тебе не поверят. Не хватает кассет: ${missing}. Вернись в пройденные комнаты через меню.`, `No one will believe you without proof. Tapes missing: ${missing}. Go back through the rooms via the menu.`));
          g.confirm(L('Отправить кассеты, отчёты и признание наружу?', 'Send the tapes, reports and your confession outside?'), L('Отправить', 'Send'), () => g.end('truth'));
        })
      }),
      spot('oblivion', [126, 180, 54, 62], 'Кресло', 'The chair', { glint: true, act: g => needAnswer(g, () => g.confirm(L('Сесть в кресло и забыть всё снова?', 'Sit in the chair and forget everything again?'), L('Сесть', 'Sit down'), () => g.end('loop'))) })
    ],
    hints: [
      { done: s => s.flags.answered, text: [L('Все три ответа ты уже узнал: часовая комната и кассета в тайной комнате. Записи всегда под рукой.', 'You already learned all three: the clock room and the tape in the hidden room. Your notes keep them.'), L('03:17, ЛИНА, 12.', '03:17, LINA, 12.')] },
      { done: () => false, text: [L('Выбор есть не только у двери: осмотри серверы, терминал и кресло.', 'The door is not the only choice: check the servers, the terminal and the chair.'), L('Концовка «Правда»: вернуть память и собрать все 7 кассет, затем терминал.', 'The "Truth" ending: take your memory back, find all 7 tapes, then use the terminal.')] }
    ]
  });

  E13.rooms = R;
  E13.ABC = ABC;
})();
