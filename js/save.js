/* Сохранение прогресса. Сейв пишется после каждого изменения состояния.
   Достижения и увиденные концовки лежат отдельно и переживают «Новую игру». */
E13.save = {
  KEY: 'escape13.save',
  META: 'escape13.meta',
  VERSION: 1,

  fresh() {
    return {
      v: this.VERSION,
      room: 1,          // где стоит игрок
      max: 1,           // самая дальняя открытая комната
      flags: {},        // что уже сделано
      inv: [],          // предметы
      held: null,       // предмет в руке
      notes: [],        // прочитанные записи
      secrets: [],      // кассеты
      hints: {},        // уровень подсказки по шагам
      hintCount: 0,
      pz: {},           // промежуточное состояние головоломок
      memory: null,     // решение в комнате 11: true / false
      finished: null    // id концовки
    };
  },
  load() {
    const s = E13.storage.get(this.KEY, null);
    if (!s || s.v !== this.VERSION || !s.flags || !Array.isArray(s.inv)) return null;
    return Object.assign(this.fresh(), s);
  },
  write(state) { E13.storage.set(this.KEY, state); },
  exists() { return this.load() !== null; },
  clear() { E13.storage.remove(this.KEY); },

  meta() {
    return Object.assign({ achievements: [], endings: [] }, E13.storage.get(this.META, {}));
  },
  addMeta(list, id) {
    const m = this.meta();
    if (m[list].includes(id)) return false;
    m[list].push(id);
    E13.storage.set(this.META, m);
    return true;
  },
  resetAll() {
    this.clear();
    E13.storage.remove(this.META);
  }
};
