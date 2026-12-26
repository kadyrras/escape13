/* Предметы: описания, пиксельные иконки 12×12 и рецепты соединения */
E13.items = {
  flashlight: {
    name: L('Фонарик без батарейки', 'Flashlight without a battery'),
    desc: L('Странная лампа с фиолетовым стеклом. Внутри пусто: нужна батарейка.', 'An odd lamp with purple glass. It is empty: it needs a battery.'),
    icon: ['............', '.........vv.', '........vvvv', '.......gvvv.', '......gggv..', '.....gggg...', '....ssgg....', '...ssss.....', '..ssss......', '.ssss.......', '.sss........', '............']
  },
  battery: {
    name: L('Батарейка', 'Battery'),
    desc: L('Заряженная. Кто-то спрятал её под подушкой.', 'Charged. Someone hid it under the pillow.'),
    icon: ['............', '.....gg.....', '...gggggg...', '...gaaaag...', '...gaaaag...', '...gaaaag...', '...gssssg...', '...gssssg...', '...gssssg...', '...gssssg...', '...gggggg...', '............']
  },
  uvlight: {
    name: L('УФ-фонарик', 'UV flashlight'),
    desc: L('Светит фиолетовым. Показывает то, что написано невидимыми чернилами.', 'Glows violet. Reveals invisible ink.'),
    icon: ['.......v..v.', '........v...', '.........vvv', '.......gvv..', '......ggg.v.', '.....gggg..v', '....ssgg....', '...ssss.....', '..ssss......', '.ssss.......', '.sss........', '............']
  },
  key1: {
    name: L('Железный ключ', 'Iron key'),
    desc: L('На бирке выцарапано «01».', 'The tag is scratched with "01".'),
    icon: ['............', '..aaaa......', '.a....a.....', '.a....a.....', '.a....a.....', '..aaaaa.....', '.......a....', '........a...', '.........a..', '........a.a.', '.........a..', '............']
  },
  lens: {
    name: L('Линза', 'Lens'),
    desc: L('Толстое стекло в латунной оправе. Увеличивает мелкий текст. Подошла бы и для телескопа.', 'Thick glass in a brass rim. Magnifies small print. It might fit a telescope.'),
    icon: ['............', '...aaaa.....', '..acccca....', '.acwwccca...', '.acwccccca..', '.accccccca..', '.acccccca...', '..acccca....', '...aaaaaa...', '........aa..', '.........aa.', '............']
  },
  matches: {
    name: L('Спички', 'Matches'),
    desc: L('В коробке осталось несколько штук. Хватит, чтобы зажечь горелку.', 'A few left. Enough to light a burner.'),
    icon: ['............', '..r..r..r...', '..r..r..r...', '..a..a..a...', '..a..a..a...', '.gggggggggg.', '.gssssssssg.', '.gsrrrrrrsg.', '.gssssssssg.', '.gggggggggg.', '............', '............']
  },
  hand: {
    name: L('Минутная стрелка', 'Minute hand'),
    desc: L('Длинная стрелка от больших напольных часов.', 'A long hand from the tall floor clock.'),
    icon: ['..........ww', '.........www', '........ww..', '.......ww...', '......ww....', '.....ww.....', '....ww......', '...aa.......', '..a..a......', '..a..a......', '...aa.......', '............']
  },
  crowbar: {
    name: L('Монтировка', 'Crowbar'),
    desc: L('Открывает то, что приколочено, и не только.', 'Opens things that are nailed shut, and more.'),
    icon: ['......rrr...', '.....r...r..', '.........r..', '........rr..', '.......rr...', '......rr....', '.....rr.....', '....rr......', '...rr.......', '..rr........', '.rr.........', '............']
  },
  lever: {
    name: L('Рукоять рычага', 'Lever handle'),
    desc: L('От щитка грузовой двери.', 'Belongs to the freight door panel.'),
    icon: ['........rr..', '.......rrrr.', '.......rrrr.', '......ggrr..', '.....gg.....', '....gg......', '...gg.......', '..gg........', '.ssss.......', '.ssss.......', '............', '............']
  },
  fuse: {
    name: L('Предохранитель', 'Fuse'),
    desc: L('Керамический, на 63 ампера. Где-то без него нет света.', 'A ceramic 63 amp fuse. Somewhere is dark without it.'),
    icon: ['............', '....gggg....', '....gggg....', '...wwwwww...', '...wwaaww...', '...wwaaww...', '...wwaaww...', '...wwwwww...', '....gggg....', '....gggg....', '............', '............']
  },
  card: {
    name: L('Пропуск директора', "Director's pass"),
    desc: L('Магнитная карта. Фото затёрто, должность читается: «директор».', 'A magnetic card. The photo is scratched off, the title reads "Director".'),
    icon: ['............', '............', '.cccccccccc.', '.csssscwwwc.', '.cswwscccc..', '.cswwscwwwc.', '.csssscccc..', '.cccccccccc.', '.aaaaaaaaaa.', '.cccccccccc.', '............', '............']
  },
  capsule: {
    name: L('Память вернулась', 'Restored memory'),
    desc: L('Пустая капсула антагониста. Теперь ты помнишь всё.', 'An empty antagonist capsule. Now you remember everything.'),
    icon: ['............', '........rr..', '.......rrrr.', '......rrrrr.', '.....wrrrr..', '....wwwrr...', '...wwwww....', '..wwwww.....', '.wwwww......', '.wwww.......', '..ww........', '............']
  }
};

E13.recipes = [{ a: 'flashlight', b: 'battery', result: 'uvlight' }];

E13.inventory = {
  colors: { v: '#a77bff', g: '#8a9bb5', s: '#47587a', a: '#ffc267', c: '#5ff2e0', w: '#eef4ff', r: '#ff5d73' },

  has(state, id) { return state.inv.includes(id); },
  add(state, id) {
    if (state.inv.includes(id)) return false;
    state.inv.push(id);
    return true;
  },
  remove(state, id) {
    state.inv = state.inv.filter(x => x !== id);
    if (state.held === id) state.held = null;
  },
  /* Возвращает id нового предмета или null, если рецепта нет */
  combine(state, x, y) {
    const r = E13.recipes.find(q => (q.a === x && q.b === y) || (q.a === y && q.b === x));
    if (!r) return null;
    this.remove(state, r.a);
    this.remove(state, r.b);
    this.add(state, r.result);
    return r.result;
  },
  icon(id) {
    const c = document.createElement('canvas');
    c.width = c.height = 12;
    c.className = 'icon';
    c.setAttribute('aria-hidden', 'true');
    const ctx = c.getContext('2d');
    E13.items[id].icon.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (this.colors[ch]) { ctx.fillStyle = this.colors[ch]; ctx.fillRect(x, y, 1, 1); }
      });
    });
    return c;
  }
};
