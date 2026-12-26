/* Общие элементы интерфейса: создание DOM, нижняя панель (sheet) и всплывающие сообщения */
E13.ui = {
  el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
    return n;
  },

  button(label, onclick, cls = '', attrs = {}) {
    return this.el('button', Object.assign({ type: 'button', class: 'btn ' + cls, onclick }, attrs), label);
  },

  sheet(title, body, opts = {}) {
    const root = document.getElementById('sheet');
    const panel = root.querySelector('.panel');
    root.querySelector('h2').textContent = title;
    const content = root.querySelector('.content');
    content.replaceChildren(...[].concat(body));
    content.scrollTop = 0;
    const close = root.querySelector('.x');
    close.hidden = !!opts.sticky;
    close.setAttribute('aria-label', T(E13.text.close));
    panel.dataset.kind = opts.kind || '';
    this.sticky = !!opts.sticky;
    this.onClose = opts.onClose || null;
    root.hidden = false;
  },

  closeSheet() {
    const root = document.getElementById('sheet');
    if (root.hidden) return;
    root.hidden = true;
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  },

  sheetOpen() { return !document.getElementById('sheet').hidden; },

  confirm(text, yesLabel, onYes) {
    this.sheet('ESCAPE 13', [
      this.el('p', { class: 'lead' }, text),
      this.el('div', { class: 'row' },
        this.button(T(E13.text.back), () => this.closeSheet()),
        this.button(yesLabel, () => { this.closeSheet(); onYes(); }, 'primary', { 'data-act': 'yes' }))
    ]);
  },

  toast(text, iconId) {
    const box = document.getElementById('toasts');
    const n = this.el('div', { class: 'toast' }, iconId ? E13.inventory.icon(iconId) : null, this.el('span', {}, text));
    box.append(n);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => n.remove(), 2400);
  },

  clearToasts() {
    document.getElementById('toasts').replaceChildren();
  },

  initSheet() {
    const root = document.getElementById('sheet');
    root.querySelector('.x').addEventListener('click', () => this.closeSheet());
    root.addEventListener('click', e => { if (e.target === root && !this.sticky) this.closeSheet(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !this.sticky) this.closeSheet(); });
  }
};
