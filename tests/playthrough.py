"""Автопрохождение ESCAPE 13 настоящими нажатиями в мобильном Chromium.

Запуск:  pip install playwright && playwright install chromium
         python3 tests/playthrough.py          (скриншоты: tests/shots/)
"""
import functools, http.server, os, pathlib, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(os.environ.get('SHOTS', ROOT / 'tests' / 'shots'))
SHOTS.mkdir(parents=True, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/index.html'

errors, checks = [], []


def check(name, ok):
    checks.append((name, bool(ok)))
    print(('  OK  ' if ok else ' FAIL ') + name)


class Player:
    def __init__(self, page):
        self.p = page

    def js(self, expr):
        return self.p.evaluate(expr)

    def click(self, sel):
        self.p.locator(sel).first.click(timeout=4000)

    def close(self):
        if not self.js('document.getElementById("sheet").hidden'):
            self.click('#sheet .x')

    def spot(self, name):
        self.close()
        self.click(f'[data-spot="{name}"]')

    def hold(self, item):
        self.close()
        self.click('#btnInv')
        self.click(f'[data-item="{item}"]')
        self.click('[data-act="hold"]')

    def use(self, item, spot):
        self.hold(item)
        self.spot(spot)

    def flag(self, f):
        return self.js(f'!!E13.game.s.flags["{f}"]')

    def room(self):
        return self.js('E13.game.s.room')

    def has(self, item):
        return self.js(f'E13.game.s.inv.includes("{item}")')

    def shot(self, name):
        self.p.wait_for_timeout(150)
        self.p.screenshot(path=str(SHOTS / f'{name}.png'))

    def fits(self):
        """Ничего не вылезает за экран по горизонтали, панель кнопок видна целиком."""
        return self.js('''(() => {
          const W = innerWidth, H = innerHeight;
          const els = [...document.querySelectorAll('#game:not([hidden]) .btn, #game:not([hidden]) #scene, #sheet:not([hidden]) .panel, #sheet:not([hidden]) .puzzle *')];
          const bad = els.filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1); });
          const bar = document.querySelector('.bar').getBoundingClientRect();
          return !bad.length && (document.getElementById('game').hidden || bar.bottom <= H + 1);
        })()''')

    def dial(self, key, values, target):
        for i, ch in enumerate(target):
            box = f'[data-dial="{key}{i}"]'
            for _ in range(len(values)):
                if self.p.locator(f'{box} .val').get_attribute('data-val') == ch:
                    break
                self.click(f'{box} [data-dir="up"]')

    def check_btn(self):
        self.click('#sheet [data-act="check"]')

    def next_room(self, n):
        self.spot('door')
        self.p.wait_for_function(f'E13.game.s.room === {n}', timeout=3000)
        self.p.wait_for_timeout(500)
        check(f'переход в комнату {n:02d}', self.room() == n)
        check(f'комната {n:02d}: интерфейс в границах экрана', self.fits())
        self.shot(f'room{n:02d}')


ABC = {'ru': 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ', 'en': 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'}
WORDS = {'ru': {'owl': 'СОВА', 'home': 'ДОМА', 'lina': 'ЛИНА'}, 'en': {'owl': 'OWL', 'home': 'HOME', 'lina': 'LINA'}}


def solve_mirrors(pl, indexes):
    for k in indexes:
        pl.click(f'[data-mirror="{k}"]')


def play(pl, lang):
    w = WORDS[lang]
    abc = ABC[lang]
    print(f'\n=== Прохождение ({lang}) ===')
    check('комната 01 открыта', pl.room() == 1)
    pl.shot('room01')

    # 01
    pl.spot('door'); check('01: дверь заперта без ключа', pl.room() == 1)
    pl.spot('paper'); check('01: записка открылась и сохранилась', pl.js('E13.game.s.notes.includes("n1")'))
    pl.spot('pillow'); pl.spot('drawer')
    pl.js('E13.game.s.inv.push("key1"); E13.game.commit()'); pl.use('key1', 'door')
    check('01: без УФ-фонарика из комнаты не выйти', not pl.flag('d1'))
    pl.js('E13.game.take("key1"); E13.game.commit()')
    check('01: предметы в инвентаре', pl.has('battery') and pl.has('flashlight'))
    pl.hold('battery'); pl.click('#btnInv'); pl.click('[data-item="flashlight"]'); pl.click('[data-act="combine"]')
    check('01: соединение предметов', pl.has('uvlight') and not pl.has('battery'))
    pl.shot('inventory')
    pl.use('uvlight', 'wall'); check('01: УФ открывает код', pl.flag('uv1'))
    pl.spot('plank'); pl.spot('box')
    pl.dial('d', '0123456789', '111'); pl.check_btn()
    check('01: неверный код не принимается', not pl.flag('box1'))
    pl.shot('puzzle_code')
    pl.dial('d', '0123456789', '417'); pl.check_btn()
    check('01: код 417 открывает шкатулку', pl.has('key1'))
    pl.use('key1', 'door'); check('01: ключ открывает дверь', pl.flag('d1'))
    pl.next_room(2)

    # 02
    pl.spot('diary'); pl.spot('stack'); pl.spot('owl')
    check('02: сова молчит до расшифровки', not pl.has('lens'))
    pl.spot('shelf'); check('02: без подсказки порядка книги не открыть', pl.js('document.getElementById("sheet").hidden'))
    pl.spot('lectern'); check('02: шифр помещается на экран', pl.fits()); pl.shot('puzzle_cipher')
    pl.dial('w' + lang, abc, w['owl']); pl.check_btn()
    check('02: шифр расшифрован', pl.flag('cipher2'))
    pl.spot('owl'); check('02: линза получена', pl.has('lens'))
    pl.use('lens', 'inscription'); check('02: надпись прочитана', pl.flag('read2'))
    pl.spot('shelf'); pl.click('[data-item="sun"]')
    check('02: неверная книга сбрасывает ряд', pl.js('E13.game.s.pz.p2b.seq.length') == 0)
    pl.shot('puzzle_books')
    for b in ['moon', 'eye', 'star', 'sun']:
        pl.click(f'[data-item="{b}"]')
    check('02: порядок книг открывает дверь', pl.flag('d2'))
    pl.next_room(3)

    # 03
    pl.spot('poster'); pl.spot('vent'); pl.spot('cabinet'); pl.use('matches', 'burner')
    check('03: горелка зажжена', pl.flag('burner'))
    pl.spot('reactor')
    for n in range(1, 5):
        pl.click(f'[data-heat="{n}"]')
    for sock, v in zip(['Na', 'K', 'Li', 'Cu'], [4, 3, 2, 1]):
        for _ in range(v):
            pl.click(f'[data-socket="{sock}"]')
    check('03: реактор помещается на экран', pl.fits()); pl.shot('puzzle_chem')
    pl.check_btn(); check('03: реактор запущен', pl.flag('d3'))
    pl.next_room(4)

    # 04
    pl.spot('slip'); pl.spot('rug'); pl.use('hand', 'tall'); pl.spot('tall')
    for s in ['60'] * 3 + ['10'] + ['1'] * 7:
        pl.click(f'[data-step="{s}"]')
    check('04: часы показывают 03:17', pl.p.locator('.digital').get_attribute('data-time') == '03:17')
    pl.shot('puzzle_clock'); pl.check_btn()
    check('04: время принято, монтировка получена', pl.flag('d4') and pl.has('crowbar'))
    pl.next_room(5)

    # 05
    pl.spot('sticker'); pl.spot('barrel'); pl.use('crowbar', 'crate'); pl.spot('crate')
    pl.dial('d', '0123456789', '042'); pl.check_btn()
    check('05: код 042, получены рукоять и предохранитель', pl.has('lever') and pl.has('fuse'))
    pl.use('lever', 'panel'); check('05: грузовая дверь поднята', pl.flag('d5'))
    pl.next_room(6)

    # 06
    pl.spot('lipstick'); pl.spot('covered'); pl.spot('bench')
    solve_mirrors(pl, [0, 1, 2]); pl.shot('puzzle_mirrors'); solve_mirrors(pl, [3, 4, 5])
    pl.p.wait_for_function('E13.game.s.flags.beam6 === true', timeout=3000)
    check('06: луч доведён', pl.flag('beam6'))
    pl.use('uvlight', 'mirror'); check('06: знаки проявлены', pl.flag('uv6'))
    pl.spot('door')
    opts = ['tri', 'circ', 'square', 'cross', 'star', 'moon']
    for i, t in enumerate(['cross', 'square', 'circ', 'tri']):
        for _ in range(len(opts)):
            if pl.p.locator(f'[data-dial="d{i}"] .val').get_attribute('data-val') == t:
                break
            pl.click(f'[data-dial="d{i}"] [data-dir="up"]')
    pl.shot('puzzle_signs'); pl.check_btn(); check('06: замок со знаками открыт', pl.flag('d6'))
    pl.next_room(7)

    # 07
    pl.spot('scheme'); pl.spot('panel'); check('07: щит мёртв без предохранителя', pl.js('document.getElementById("sheet").hidden'))
    pl.use('fuse', 'fusebox'); pl.spot('panel')
    pl.click('[data-switch="1"]'); pl.shot('puzzle_switches')
    pl.click('[data-switch="3"]'); pl.click('[data-switch="4"]')
    pl.p.wait_for_function('E13.game.s.flags.d7 === true', timeout=3000)
    check('07: все пять ламп горят', pl.flag('d7'))
    pl.next_room(8)

    # 08
    pl.spot('index'); pl.spot('drawer12'); pl.spot('safe')
    want = ['pit', 'open', 'team', 'chair', 'fire']
    for i, ph in enumerate(want):
        order = pl.js('E13.game.s.pz.p8.order')
        j = order.index(ph)
        if j != i:
            pl.click(f'[data-photo="{order[i]}"]'); pl.click(f'[data-photo="{ph}"]')
    check('08: фото помещаются на экран', pl.fits()); pl.shot('puzzle_photos')
    pl.check_btn(); check('08: сейф открыт, пропуск получен', pl.has('card'))
    pl.use('card', 'reader'); check('08: пропуск открывает дверь', pl.flag('d8') and pl.has('card'))
    pl.next_room(9)

    # 09
    pl.spot('notebook'); pl.spot('globe'); pl.use('lens', 'scope'); pl.spot('scope')
    for i in [5, 6, 7, 8, 9]:
        pl.click(f'[data-star="{i}"]')
    check('09: обманка не засчитывается', not pl.flag('d9'))
    for i in [0, 1, 2, 3]:
        pl.click(f'[data-star="{i}"]')
    pl.shot('puzzle_stars'); pl.click('[data-star="4"]')
    check('09: созвездие найдено', pl.flag('d9'))
    pl.next_room(10)

    # 10
    pl.spot('memo'); pl.spot('lever'); check('10: рычаг заблокирован', not pl.flag('d10'))
    pl.use('card', 'slot'); pl.spot('console')
    for knob, times in [(0, 3), (1, 2), (2, 1)]:
        if knob == 2:
            pl.shot('puzzle_gauges')
        for _ in range(times):
            pl.click(f'[data-knob="{knob}"]')
    pl.p.wait_for_function('E13.game.s.flags.gauges === true', timeout=3000)
    pl.spot('lever'); check('10: шкалы и рычаг открывают дверь', pl.flag('d10'))
    pl.next_room(11)

    # 11
    pl.spot('capsule'); check('11: капсула недоступна до записи', pl.js('E13.game.s.memory') is None)
    pl.spot('portrait'); pl.shot('puzzle_slide')
    for i in range(9):
        state = pl.js('E13.game.s.pz.p11.p')
        if not state or state[i] == i:
            continue
        pl.click(f'[data-tile="{state[i]}"]'); pl.click(f'[data-tile="{i}"]')
    pl.p.wait_for_function('E13.game.s.flags.portrait === true', timeout=3000)
    pl.spot('recorder'); check('11: кассета Армана прослушана', pl.flag('heard'))
    pl.spot('capsule'); pl.shot('choice_capsule')
    return w, abc


def finish_rooms_12_13(pl, lang, w, abc):
    pl.next_room(12)
    pl.spot('plate'); pl.spot('c1')
    pl.dial('w' + lang, abc, w['home']); pl.check_btn(); check('12: шифр', pl.flag('t1'))
    pl.spot('c2'); solve_mirrors(pl, [0, 1, 2, 3])
    pl.p.wait_for_function('E13.game.s.flags.t2 === true', timeout=3000)
    check('12: зеркала', pl.flag('t2'))
    pl.spot('c3')
    for k in [0, 1, 3]:
        pl.click(f'[data-switch="{k}"]')
    pl.p.wait_for_function('E13.game.s.flags.d12 === true', timeout=3000)
    check('12: все испытания пройдены', pl.flag('d12'))
    pl.next_room(13)

    pl.spot('engraving'); pl.spot('switch')
    check('13: концовки закрыты до ответа двери', pl.js('document.getElementById("sheet").hidden'))
    pl.spot('door')
    pl.dial('t', '0123456789', '0317'); pl.dial('n' + lang, abc, w['lina']); pl.dial('c', '0123456789', '12')
    check('13: финальная загадка помещается', pl.fits()); pl.shot('puzzle_final')
    pl.check_btn(); check('13: финальная загадка решена', pl.flag('answered'))
    pl.shot('room13_open')


def ending(pl, spot, expect):
    pl.spot(spot); pl.click('#sheet [data-act="yes"]')
    pl.p.wait_for_selector(f'#ending:not([hidden]) [data-ending="{expect}"]', timeout=3000)
    check(f'концовка «{expect}»', True)
    pl.p.wait_for_timeout(1600)
    pl.shot(f'ending_{expect}')
    pl.click('#ending [data-act="other"]')
    pl.p.wait_for_function('E13.game.s.room === 13 && !document.getElementById("game").hidden')


with sync_playwright() as pw:
    browser = pw.chromium.launch()

    def new_page(locale, size=(390, 844)):
        ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale=locale, reduced_motion='reduce')
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        page.goto(URL)
        page.wait_for_selector('#btnNew')
        return ctx, Player(page)

    # --- прохождение на русском, память возвращаем ---
    ctx, pl = new_page('ru-RU')
    check('русский язык выбран автоматически', pl.js('E13.settings.data.lang') == 'ru')
    check('«Продолжить» неактивна без сохранения', pl.p.locator('#btnContinue').is_disabled())
    pl.p.wait_for_timeout(400); pl.shot('menu_ru')
    pl.click('#btnCredits'); check('авторы: указан the_rslway', 'the_rslway' in pl.p.locator('#author').inner_text()); pl.shot('credits'); pl.close(); pl.click('#btnAch'); pl.close()
    pl.click('#btnSettings'); pl.shot('settings')
    pl.p.locator('[data-set="music"]').fill('30'); pl.click('[data-act="sound"]')
    check('настройки: громкость и выключение звука', pl.js('E13.settings.data.music === 0.3 && E13.settings.data.sound === false'))
    pl.click('[data-act="sound"]'); pl.close()
    pl.click('#btnNew')

    # перезагрузка посреди комнаты 1
    pl.spot('pillow')
    pl.p.reload(); pl.p.wait_for_selector('#btnContinue:not([disabled])')
    pl.click('#btnContinue')
    check('после перезагрузки прогресс на месте', pl.has('battery') and pl.room() == 1)
    pl.p.evaluate('E13.save.clear()'); pl.p.reload(); pl.p.wait_for_selector('#btnNew'); pl.click('#btnNew')

    pl.click('#btnHint'); pl.click('[data-act="more"]'); check('подсказки: два уровня', pl.js('E13.game.s.hintCount') == 2); pl.shot('hint'); pl.close()
    w, abc = play(pl, 'ru')
    pl.click('[data-choice="take"]'); check('11: память возвращена', pl.js('E13.game.s.memory') is True)
    finish_rooms_12_13(pl, 'ru', w, abc)
    check('найдены все 7 кассет', pl.js('E13.game.s.secrets.length') == 7)
    pl.click('#btnNotes'); pl.shot('notes'); pl.close()
    ending(pl, 'door', 'architect')
    ending(pl, 'switch', 'ashes')
    ending(pl, 'oblivion', 'loop')
    ending(pl, 'terminal', 'truth')
    pl.spot('door'); pl.click('#sheet [data-act="yes"]')
    check('«Все пути» не выдаётся после 4 концовок из 5', not pl.js('E13.save.meta().achievements.includes("all")'))
    pl.click('#ending [data-act="new"]')
    check('NEW GAME с экрана концовки начинает заново', pl.room() == 1 and pl.js('E13.game.s.inv.length') == 0)
    check('концовки и достижения пережили новую игру', pl.js('E13.save.meta().endings.length') == 4)

    # --- офлайн ---
    pl.p.evaluate('navigator.serviceWorker.ready')
    pl.p.wait_for_timeout(1500)
    ctx.set_offline(True)
    pl.p.reload()
    pl.p.wait_for_selector('#btnContinue:not([disabled])', timeout=5000)
    pl.click('#btnContinue')
    check('офлайн-режим: игра открывается без сети', pl.room() == 1)
    ctx.set_offline(False)

    # --- сброс прогресса ---
    pl.click('#btnMenu'); pl.shot('game_menu'); pl.click('#sheet .stack .btn >> nth=0'); pl.click('[data-act="reset"]'); pl.click('#sheet [data-act="yes"]')
    check('сброс прогресса с подтверждением', not pl.js('E13.save.exists()') and pl.js('E13.save.meta().endings.length') == 0)
    ctx.close()

    # --- прохождение на английском, память оставляем ---
    ctx, pl = new_page('en-US')
    check('английский язык выбран автоматически', pl.js('E13.settings.data.lang') == 'en')
    pl.p.wait_for_timeout(400); pl.shot('menu_en')
    pl.click('#langSwitch [data-lang="ru"]')
    check('переключатель RU в меню', 'Новая игра' in pl.p.locator('#btnNew').inner_text())
    pl.click('#langSwitch [data-lang="en"]')
    check('переключатель EN в меню', 'New game' in pl.p.locator('#btnNew').inner_text())
    pl.click('#btnNew')
    # смена языка посреди игры
    pl.click('#btnMenu'); pl.click('#sheet .stack .btn >> nth=0'); pl.click('#sheet [data-lang="ru"]'); pl.close()
    check('смена языка в игре: интерфейс русский', 'Комната' in pl.p.locator('#roomNo').inner_text())
    pl.click('#btnMenu'); pl.click('#sheet .stack .btn >> nth=0'); pl.click('#sheet [data-lang="en"]'); pl.close()
    check('смена языка в игре: обратно английский', 'Room' in pl.p.locator('#roomNo').inner_text())
    w, abc = play(pl, 'en')
    pl.click('[data-choice="leave"]'); check('11: капсула оставлена', pl.js('E13.game.s.memory') is False)
    finish_rooms_12_13(pl, 'en', w, abc)
    pl.spot('terminal'); check('13: «Правда» закрыта без памяти', pl.js('!document.getElementById("game").hidden'))
    # возврат за капсулой через карту этажей
    pl.click('#btnMenu'); pl.click('[data-floor="11"]'); pl.p.wait_for_function('E13.game.s.room === 11'); pl.p.wait_for_timeout(500)
    check('возврат в пройденную комнату', pl.room() == 11)
    pl.click('#btnMenu'); pl.click('[data-floor="13"]'); pl.p.wait_for_function('E13.game.s.room === 13'); pl.p.wait_for_timeout(500)
    ending(pl, 'door', 'runaway')
    pl.js('["architect","ashes","loop","truth"].forEach(e => E13.save.addMeta("endings", e))')
    ending(pl, 'door', 'runaway')
    check('«Все пути» выдаётся после пяти концовок', pl.js('E13.save.meta().achievements.includes("all")'))
    ctx.close()

    # --- разные экраны ---
    print('\n=== Размеры экранов ===')
    for name, size in [('iPhone SE', (320, 568)), ('Android', (360, 740)), ('планшет', (820, 1180)), ('компьютер', (1366, 768))]:
        ctx, pl = new_page('ru-RU', size)
        pl.shot(f'size_{size[0]}_menu')
        ok_menu = pl.js('[...document.querySelectorAll("#menu .btn")].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= document.getElementById("menu").scrollHeight + 1 })')
        pl.click('#btnNew')
        ok = pl.fits()
        pl.shot(f'size_{size[0]}_game')
        pl.click('[data-spot="box"]'); ok = ok and pl.fits()
        check(f'{name} {size[0]}×{size[1]}: меню, игра и головоломка помещаются', ok and ok_menu)
        ctx.close()

    # --- запуск двойным кликом по index.html ---
    ctx = browser.new_context(viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((ROOT / 'index.html').as_uri())
    page.click('#btnNew')
    check('работает без сервера (file://)', page.evaluate('E13.game.s.room') == 1)
    ctx.close()
    browser.close()

check('нет ошибок и предупреждений в консоли', not errors)
for e in errors[:10]:
    print('     ', e)
failed = [n for n, ok in checks if not ok]
print(f'\nИтого: {len(checks) - len(failed)}/{len(checks)} проверок пройдено')
sys.exit(1 if failed else 0)
