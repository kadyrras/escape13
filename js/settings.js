/* Настройки и локализация. Все модули живут в общем пространстве имён E13
   (обычные скрипты, а не ES-модули, чтобы игра открывалась и с file://). */
window.E13 = window.E13 || {};

/* L('по-русски', 'in English') — двуязычная строка, T(x) — выбрать язык */
function L(ru, en) { return { ru, en }; }
function T(x) { return x && typeof x === 'object' ? (x[E13.settings.data.lang] || x.ru) : x; }

E13.storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* приватный режим */ }
  }
};

E13.settings = {
  KEY: 'escape13.settings',
  data: { music: 0.5, sfx: 0.8, sound: true, lang: 'ru' },
  load() {
    /* первый запуск: язык берётся из браузера (ru/kk → русский, иначе английский) */
    this.data.lang = /^(ru|kk)/i.test(navigator.language || 'ru') ? 'ru' : 'en';
    Object.assign(this.data, E13.storage.get(this.KEY, {}));
    document.documentElement.lang = this.data.lang;
  },
  set(key, value) {
    this.data[key] = value;
    E13.storage.set(this.KEY, this.data);
    if (key === 'lang') document.documentElement.lang = value;
    if (E13.audio) E13.audio.applyVolume();
  }
};

E13.text = {
  newGame: L('Новая игра', 'New game'),
  cont: L('Продолжить', 'Continue'),
  settings: L('Настройки', 'Settings'),
  credits: L('Авторы', 'Credits'),
  achievements: L('Достижения', 'Achievements'),
  tagline: L('Тринадцать комнат. Ни одного воспоминания.', 'Thirteen rooms. Not a single memory.'),
  inventory: L('Вещи', 'Inventory'),
  hint: L('Подсказка', 'Hint'),
  notes: L('Записи', 'Notes'),
  menu: L('Меню', 'Menu'),
  close: L('Закрыть', 'Close'),
  back: L('Назад', 'Back'),
  room: L('Комната', 'Room'),
  music: L('Музыка', 'Music'),
  sfx: L('Эффекты', 'Effects'),
  sound: L('Звук', 'Sound'),
  on: L('Включён', 'On'),
  off: L('Выключен', 'Off'),
  language: L('Язык', 'Language'),
  reset: L('Сбросить прогресс', 'Reset progress'),
  resetAsk: L('Удалить сохранение, достижения и секреты? Вернуть их будет нельзя.',
    'Delete your save, achievements and secrets? This cannot be undone.'),
  resetYes: L('Да, удалить', 'Yes, delete'),
  resetDone: L('Прогресс удалён', 'Progress deleted'),
  overwriteAsk: L('Есть сохранённая игра. Начать заново и стереть её? Достижения останутся.',
    'You have a saved game. Start over and erase it? Achievements are kept.'),
  overwriteYes: L('Начать заново', 'Start over'),
  emptyInv: L('Пока пусто. Осмотри комнату: нажимай на предметы.', 'Nothing yet. Look around: tap on things.'),
  select: L('Взять в руку', 'Hold item'),
  unselect: L('Убрать из руки', 'Put away'),
  combine: L('Соединить с тем, что в руке', 'Combine with held item'),
  holding: L('В руке', 'Holding'),
  cantCombine: L('Эти вещи не соединяются.', 'These do not fit together.'),
  noUse: L('Здесь это не работает.', 'That does nothing here.'),
  got: L('Получено', 'You got'),
  newNote: L('Новая запись', 'New note'),
  secretFound: L('Найдена кассета', 'Tape found'),
  achieved: L('Достижение', 'Achievement'),
  moreHint: L('Ещё подсказка', 'Stronger hint'),
  emptyNotes: L('Записей пока нет.', 'No notes yet.'),
  tapes: L('Кассеты Лины', "Lina's tapes"),
  floors: L('Комнаты', 'Rooms'),
  toMenu: L('В главное меню', 'Main menu'),
  goRoom: L('Переход между открытыми комнатами', 'Move between opened rooms'),
  locked: L('Заперто', 'Locked'),
  opened: L('Дверь открыта. Нажми на неё ещё раз, чтобы идти дальше.', 'The door is open. Tap it to go on.'),
  wrong: L('Не то. Ничего не произошло.', 'Not it. Nothing happens.'),
  solved: L('Получилось!', 'It worked!'),
  check: L('Проверить', 'Check'),
  restart: L('Сбросить', 'Reset'),
  secretsCount: L('Кассет найдено', 'Tapes found'),
  endingsSeen: L('Концовок открыто', 'Endings seen'),
  hintsUsed: L('Подсказок использовано', 'Hints used'),
  otherEnding: L('Выбрать другую концовку', 'Choose another ending'),
  inHand: L('Убрать', 'Drop')
};
