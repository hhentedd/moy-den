'use strict';
/* Экран, действия, шторки, таймер */
const $ = s => document.querySelector(s);
const view = $('#view'), sheet = $('#sheet');
const ui = { tab: 'today', day: today(), group: 'all', range: 7, month: today().slice(0, 7), seen: today(), more: false };
const GROUPS = [['all', 'Всё'], ['do', 'Дела'], ['body', 'Тело'], ['habit', 'Привычки'], ['mind', 'Учёба']];

/* Меняет только то, что отличается: поля не теряют фокус, а вода и полоски двигаются плавно */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.getAttribute('data-id') !== b.getAttribute('data-id')) return a.replaceWith(b);
  const field = /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  if (field && a.nodeName !== 'SELECT') { if (a !== document.activeElement && a.type !== 'file' && !a.closest('.quick')) a.value = a.nodeName === 'TEXTAREA' ? b.textContent : b.getAttribute('value') ?? ''; return; }
  [...b.childNodes].forEach((n, i) => {
    let cur = a.childNodes[i];
    const id = n.nodeType === 1 && n.getAttribute('data-id');
    if (id) { const m = [...a.children].find(c => c.getAttribute('data-id') === id); if (m && m !== cur) { a.insertBefore(m, cur || null); cur = m; } }
    if (cur) morph(cur, n); else a.append(n);
  });
  while (a.childNodes.length > b.__n) a.lastChild.remove();
  if (field && a !== document.activeElement) a.value = b.value;
}
function countKids(n) { n.__n = n.childNodes.length; n.childNodes.forEach(countKids); }
const parse = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; countKids(e); return e; };

/* Главный экран. На телефоне по умолчанию компактный: плитки, а полный блок открывается касанием */
const NAMES = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const dayName = k => { const t = today(); return k === t ? 'Сегодня' : k === addDays(t, -1) ? 'Вчера' : k === addDays(t, 1) ? 'Завтра' : ''; };
const colCount = () => { const w = view.clientWidth; return w >= 1080 ? 3 : w >= 700 ? 2 : 1; };
const compact = () => colCount() === 1 && S.set.view !== 'full';
const isNight = k => new Date().getHours() < S.set.dayStart && k === today();
const nightNote = k => `Сейчас ночь: до ${pad(S.set.dayStart)}:00 всё отмечается за ${human(k)}.`;
const weekStrip = k => { const t = today(); return `<div class="week">${weekOf(k).map((x, i) => `<button data-act="day" data-arg="${x}" aria-pressed="${x === k}" class="${x === t ? 'now' : ''} ${x > t ? 'later' : ''}" aria-label="${NAMES[i]}, ${human(x)}">${WD[i]}<b>${dparse(x).getDate()}</b><i style="--p:${x > t ? 0 : Math.round(score(x) * 100)}%"></i></button>`).join('')}</div>`; };
/* Данные живут только на телефоне, поэтому раз в две недели напоминаем о копии */
const backupDue = () => { const t = today(), from = addDays(t, -14); return Object.keys(S.days).length >= 7 && (S.backupAt || '') < from && (S.backupAsk || '') < from; };
const backupStrip = () => backupDue() ? `<div class="strip"><span>Пора сохранить копию записей</span><span class="row" style="gap:2px">${btn('export', '', 'Сохранить')}<button class="icon plain" style="width:38px;height:38px" data-act="backup-later" aria-label="Напомнить позже">${ic('x')}</button></span></div>` : '';
/* Что нового: строка под неделей, пока её не откроют или не закроют. При обновлении поменять номер, слова и блок */
const NEWS = { n: 5, text: 'Новое: плашка «Память»', tab: 'setup', block: 'c-mem' };
const newsStrip = () => (S.set.news || 0) < NEWS.n ? `<div class="strip"><span>${NEWS.text}</span><span class="row" style="gap:2px">${btn('news', '1', 'Показать')}<button class="icon plain" style="width:38px;height:38px" data-act="news" aria-label="Скрыть">${ic('x')}</button></span></div>` : '';
const blank = () => { const s = starter(); s.set.news = NEWS.n; return s; };   // кто начинает с чистого листа, тому всё новое

function headCompact() {
  const k = ui.day, t = today(), v = Math.round(score(k) * 100), name = dayName(k);
  return `<div id="top" class="compact"><div class="hero" aria-hidden="true">${scene(new Date().getHours(), true)}</div>
    <div class="ch"><div class="cht"><h1><button data-act="pick-day" aria-label="${name || human(k)}. Выбрать другой день">${name || human(k)}${ic('down')}</button></h1><p>${NAMES[dow(k)]}${name ? ', ' + human(k) : ''}</p></div><button class="cring" data-act="card-open" data-arg="progress" aria-label="День выполнен на ${v}%">${dotRing(v / 100)}<b>${v}%</b></button></div>
    ${weekStrip(k)}${isNight(k) ? `<p class="note">${nightNote(k)}</p>` : ''}${k !== t ? `<div class="strip"><span>${k > t ? 'Этот день впереди' : 'Отметки идут в этот день'}</span>${btn('day', t, 'К сегодня')}</div>` : newsStrip() || backupStrip()}</div>`;
}
function headHTML() {
  const k = ui.day, t = today(), d = dparse(k), name = dayName(k) || NAMES[dow(k)][0].toUpperCase() + NAMES[dow(k)].slice(1);
  const left = tasksOn(k).filter(x => !isDone(x, k)).length, wl = S.set.water - waterOn(k), hl = habits().filter(h => due(h, k) && !skipped(h, k) && !tdone(h, k)).length;
  const bits = [left && `${left} ${plural(left, 'задача', 'задачи', 'задач')}`, wl > 0 && !S.hidden.water && `${litres(wl)} л воды`, hl && !S.hidden.habits && `${hl} ${plural(hl, 'привычка', 'привычки', 'привычек')}`].filter(Boolean);
  return `<div id="top"><div class="head"><div><h1>${name}</h1><p>${NAMES[dow(k)]}, ${d.getDate()} ${MON[d.getMonth()]}</p></div><div class="row" style="gap:4px">${k !== t ? btn('day', t, 'Сегодня') : ''}<button class="icon" data-act="pick-day" aria-label="Выбрать день">${ic('calendar')}</button><button class="icon" data-act="week" data-arg="-7" aria-label="Прошлая неделя">${ic('left')}</button><button class="icon" data-act="week" data-arg="7" aria-label="Следующая неделя">${ic('right')}</button></div></div>
    ${weekStrip(k)}${newsStrip() || backupStrip()}
    <p class="note">${isNight(k) ? nightNote(k) + ' ' : ''}${k > t ? 'Этот день впереди, можно планировать задачи.' : bits.length ? 'Осталось: ' + bits.join(', ') + '.' : 'Всё на этот день сделано.'}</p>
    <div class="chips" role="group" aria-label="Какие блоки показать">${GROUPS.map(([id, n]) => `<button class="chip" data-act="group" data-arg="${id}" aria-pressed="${ui.group === id}">${n}</button>`).join('')}</div></div>`;
}
const visible = () => { const c = compact(); return S.order.filter(id => !S.hidden[id] && (c ? id !== 'progress' : ui.group === 'all' || CARDS.find(x => x.id === id).groups.includes(ui.group))); };
const draw = id => compact() ? mini(id, ui.day) : card(id, ui.day);
const WIDE = ['day', 'habits', 'trackers'];
let laid = '';
const layoutKey = () => [compact(), colCount(), ...visible()].join();
function renderToday() {
  const c = compact(), ids = visible(), n = colCount(), key = layoutKey();
  if (!$('#top') || laid !== key) {
    if (c) view.innerHTML = headCompact() + `<div class="grid2">${ids.map(draw).join('')}${ids.filter(id => !WIDE.includes(id)).length % 2 ? `<button class="mini tune" data-act="menu-tab" data-arg="setup">${ic('sliders')}Блоки и стиль</button>` : `<button class="btn ghost tune" data-act="menu-tab" data-arg="setup">${ic('sliders')}Настроить блоки и стиль</button>`}</div>`;
    else {
      view.innerHTML = headHTML() + `<div class="cols">${'<div class="col"></div>'.repeat(n)}</div>`;
      const cols = [...view.querySelectorAll('.col')];
      ids.forEach(id => { const col = n === 1 ? cols[0] : cols.reduce((a, b) => b.offsetHeight < a.offsetHeight - 4 ? b : a); col.append(parse(card(id, ui.day))); });
    }
    laid = key; return;
  }
  morph($('#top'), parse(c ? headCompact() : headHTML()));
  ids.forEach(renderCard);
}
function renderCard(id) { const el = view.querySelector(`[data-card="${id}"]`); if (el) morph(el, parse(draw(id))); }
function refreshSheet() { const el = cardOpen && sheet.querySelector(`[data-card="${cardOpen}"]`); if (el) morph(el, parse(card(cardOpen, ui.day, true))); }
function applyStyle() {
  const r = document.documentElement; if (r.dataset.style === S.set.style && r.dataset.ready) return;
  r.dataset.style = S.set.style; r.dataset.ready = 1;
  $('meta[name="theme-color"]').content = getComputedStyle(r).getPropertyValue('--bg').trim();
}
function renderTabs() {
  const T = [['today', 'Сегодня', 'sun'], ['tasks', 'Задачи', 'tasks'], ['add', '', 'plus'], ['stats', 'Итоги', 'chart'], ['setup', 'Настройка', 'sliders']];
  $('#tabs').innerHTML = T.map(([id, n, i]) => id === 'add' ? `<button class="add" data-act="add" aria-label="Добавить">${ic(i)}</button>` : `<button data-act="tab" data-arg="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic(i)}${n}</button>`).join('');
}
function render() {
  applyStyle();
  if (ui.tab === 'today') { renderToday(); return refreshSheet(); }
  laid = '';
  const html = `<div id="page" data-id="${ui.tab}">${{ tasks: tasksPage, stats: statsPage, setup: setupPage }[ui.tab]()}</div>`, el = $('#page');
  if (el && el.dataset.id === ui.tab) morph(el, parse(html)); else view.innerHTML = html;
  refreshSheet();
  if (ui.tab === 'setup') weigh();
}
/* Место меряется в фоне: плашка «Память» обновится, когда числа будут готовы */
let weighT;
async function weigh() {
  if (ui.tab !== 'setup') return;
  const m = await self.measure?.().catch(() => null);
  if (!m) return;
  if (!m.app) { clearTimeout(weighT); weighT = setTimeout(weigh, 2000); }   // файлы ещё скачиваются
  if (JSON.stringify(m) !== JSON.stringify(ui.mem)) { ui.mem = m; if (ui.tab === 'setup') render(); }
}
function go(tab) { ui.tab = tab; renderTabs(); view.innerHTML = ''; laid = ''; render(); scrollTo(0, 0); }

/* Любое изменение: сохранить, перерисовать, дать отменить */
function change(fn, msg) {
  const prev = JSON.stringify(S);
  fn(S);
  if (!persist()) toast('Память телефона заполнена, запись не сохранилась');
  else if (msg) toast(msg, () => { S = normalize(JSON.parse(prev)); persist(); render(); });
  render();
}
let toastT, undoFn;
function toast(msg, undo, label = 'Отменить') {
  const el = $('#toast'); undoFn = undo;
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-act="undo">${label}</button>` : ''}`;
  (sheet.open ? sheet : document.body).append(el); void el.offsetWidth;
  el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), undo ? 6000 : 3500);
}

/* Шторка. cardOpen — блок, открытый целиком; cardBack — куда вернуться после формы */
let cardOpen = null, cardBack = null;
function parkNotes() { document.body.append($('#toast'), $('#tip')); }
const openSheet = (title, body) => showSheet(`<header><h2 id="sheetTitle">${esc(title)}</h2>${CLOSE}</header>${body}`);
function showSheet(html) {
  if (cardOpen) { cardBack = cardOpen; cardOpen = null; }
  parkNotes();
  sheet.innerHTML = `<div class="sheet">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  if ($('#toast').classList.contains('on')) sheet.append($('#toast'));
  sheet.scrollTop = 0; document.activeElement?.blur?.();
}
function openCard(id) { cardOpen = cardBack = null; showSheet(card(id, ui.day, true)); cardOpen = id; }
const closeSheet = () => { formDef = cardOpen = cardBack = null; if (sheet.open) sheet.close(); };
const stepBack = () => { if (!cardBack) return closeSheet(); formDef = null; openCard(cardBack); };
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
sheet.addEventListener('close', () => { if (sheet.open) return; formDef = cardOpen = cardBack = null; parkNotes(); sheet.innerHTML = ''; });
const menu = items => `<div class="menu">${items.map(([i, t, act, arg = '']) => `<button data-act="${act}" data-arg="${esc(arg)}">${ic(i)}${t}</button>`).join('')}</div>`;

const calHTML = () => `<div class="between" style="align-items:center;margin-bottom:12px"><b>${monthName()}</b>${monthNav()}</div>${monthGrid(ui.day)}<p class="muted" style="margin-top:12px">Чем заметнее цвет, тем больше сделано.</p>`;

/* Одна форма на все случаи: поля описаны списком */
let formDef = null;
function form(def) { formDef = { ...def, vals: Object.fromEntries(def.fields.map(f => [f.k, f.v ?? ''])) }; drawForm(); }
function drawForm(err) {
  const { title, fields, vals, del, ok = 'Сохранить' } = formDef;
  const one = f => {
    const v = vals[f.k], id = 'f-' + f.k;
    if (f.t === 'seg') return `<span>${f.label}</span><div class="seg" style="flex-wrap:wrap" role="group" aria-label="${f.label}">${f.opts.map(([x, n]) => `<button type="button" data-pick="${f.k}" data-v="${x}" aria-pressed="${String(v) === String(x)}">${n}</button>`).join('')}</div>`;
    if (f.t === 'days') return `<span>${f.label}</span><div class="seg" role="group" aria-label="${f.label}">${WD.map((n, i) => `<button type="button" data-toggle="${f.k}" data-v="${i}" aria-pressed="${v.includes(i)}">${n}</button>`).join('')}</div>`;
    if (f.t === 'area') return `<label for="${id}">${f.label}</label><textarea id="${id}" name="${f.k}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>`;
    if (f.t === 'icon') return `<span>${f.label}</span><div class="pal">${TRACKER_ICONS.map(x => `<button type="button" data-pick="${f.k}" data-v="${x}" aria-pressed="${v === x}" aria-label="Значок ${x}">${ic(x)}</button>`).join('')}</div>`;
    if (f.t === 'color') return `<span>${f.label}</span><div class="pal col">${Object.entries(COLORS).map(([x, c]) => `<button type="button" style="--c:${c}" data-pick="${f.k}" data-v="${x}" aria-pressed="${v === x}" aria-label="Цвет ${x}"></button>`).join('')}</div>`;
    if (f.t === 'select') return `<label for="${id}">${f.label}</label><select id="${id}" name="${f.k}">${f.opts.map(([x, n]) => opt(x, n, v)).join('')}</select>`;
    const n = f.t === 'num';
    return `<label for="${id}">${f.label}</label><input id="${id}" name="${f.k}" type="${n ? 'text' : f.t || 'text'}" ${n ? 'inputmode="decimal"' : ''} value="${esc(n && v !== '' ? String(v).replace('.', ',') : v)}" placeholder="${esc(f.ph || '')}" autocomplete="off" maxlength="200" ${f.list ? `list="${id}-l"` : ''}>${f.list ? `<datalist id="${id}-l">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
  };
  const top = sheet.scrollTop;
  openSheet(title, `<form class="fields" data-form="sheet" novalidate>${fields.filter(f => !f.when || f.when(vals)).map(f => `<div class="field ${f.half ? 'half' : ''}">${one(f)}</div>`).join('')}</form>${err ? `<p class="err" role="alert">${err}</p>` : ''}<button class="btn main wide save" data-act="form-ok">${ok}</button>${del ? `<button class="btn ghost bad wide" data-act="form-del">${ic('trash')}Удалить</button>` : ''}`);
  if (err || formDef.drawn) sheet.scrollTop = top;
  formDef.drawn = true;
}
function readForm() { sheet.querySelectorAll('[name]').forEach(i => formDef.vals[i.name] = i.value.trim()); }
function submitForm() {
  if (!formDef) return;
  readForm();
  const all = { ...formDef.vals }, out = { ...all };
  for (const f of formDef.fields) {
    if (f.when && !f.when(all)) { delete out[f.k]; continue; }
    if (f.t === 'num') { const n = num(out[f.k]); if (out[f.k] !== '' && n === null) return drawForm(`Поле «${f.label}»: нужно число.`); out[f.k] = n; }
    if (f.req && (out[f.k] === '' || out[f.k] == null || (f.t === 'num' && (f.min ?? 0) > out[f.k]) || (f.t === 'num' && f.pos && out[f.k] <= 0))) return drawForm(`Заполни поле «${f.label}»${f.pos ? ' числом больше нуля' : ''}.`);
  }
  const { save, msg } = formDef; finish(() => change(() => save(out), msg));
}

/* После формы возвращаемся в блок, из которого её открыли */
function finish(run) { const back = cardBack; if (back) { formDef = null; run(); openCard(back); } else { closeSheet(); run(); } }

/* Формы */
const F = {
  task(t = {}, date) {
    form({ title: t.id ? 'Задача' : 'Новая задача', del: t.id && (() => S.tasks = S.tasks.filter(x => x !== find('tasks', t.id))), fields: [
      { k: 'title', label: 'Что сделать', v: t.title, req: 1, ph: 'Например, забрать посылку' },
      { k: 'date', label: 'Дата', t: 'date', v: t.date ?? date ?? '', half: 1 }, { k: 'time', label: 'Время', t: 'time', v: t.time, half: 1 },
      { k: 'repeat', label: 'Повтор', t: 'select', v: t.repeat || '', opts: Object.entries(REPEAT) },
      { k: 'steps', label: 'Шаги, каждый с новой строки', t: 'area', v: (t.subs || []).map(s => s.t).join('\n'), ph: 'Можно оставить пустым' },
      { k: 'star', label: 'Важность', t: 'seg', v: t.star ? 1 : 0, opts: [[0, 'Обычная'], [1, 'Важная']] }],
      save: v => { v.star = v.star == 1; v.subs = v.steps.split('\n').map(s => s.trim()).filter(Boolean).map(s => (t.subs || []).find(o => o.t === s) || { t: s }); delete v.steps; if (v.repeat && !v.date) v.date = today(); if (t.id) Object.assign(find('tasks', t.id), v); else S.tasks.push({ id: uid(), done: false, ...v }); }, msg: t.id ? '' : 'Задача добавлена' });
  },
  tracker(t = {}, preset) {
    const has = (...a) => v => a.includes(v.type);
    form({ title: t.id ? 'Трекер' : 'Новый трекер', del: t.id && (() => S.trackers = S.trackers.filter(x => x.id !== t.id)), fields: [
      { k: 'name', label: 'Название', v: t.name, req: 1, ph: 'Например, гитара' },
      { k: 'type', label: 'Что отмечаем', t: 'seg', v: t.type || preset || 'count', opts: [['check', 'Да / нет'], ['count', 'Счётчик'], ['time', 'Минуты'], ['rating', 'Оценка'], ['number', 'Число'], ['quit', 'Бросаю']], when: () => !t.id },
      { k: 'sched', label: 'Как часто', t: 'seg', v: t.sched || 'all', opts: [['all', 'Каждый день'], ['days', 'По дням'], ['per', 'Раз в неделю']], when: has('check') },
      { k: 'days', label: 'В какие дни', t: 'days', v: t.days || [0, 1, 2, 3, 4], when: v => v.type === 'check' && v.sched === 'days' },
      { k: 'per', label: 'Сколько раз в неделю', t: 'seg', v: t.per || 3, opts: [1, 2, 3, 4, 5, 6].map(n => [n, n]), when: v => v.type === 'check' && v.sched === 'per' },
      { k: 'since', label: 'Держусь с', t: 'date', v: t.since || today(), req: 1, when: has('quit') },
      { k: 'unit', label: 'Единица', v: t.unit, ph: 'раз, км, ₽', half: 1, when: has('count', 'number') },
      { k: 'step', label: 'Шаг кнопки', t: 'num', v: t.step ?? 1, half: 1, req: 1, pos: 1, when: has('count', 'time') },
      { k: 'goal', label: 'Цель на день', t: 'num', v: t.goal, half: 1, ph: 'можно пусто', when: has('count', 'time') },
      { k: 'dir', label: 'Цель', t: 'seg', v: t.dir || 'min', opts: [['min', 'Не меньше'], ['max', 'Не больше']], when: has('count', 'time') },
      { k: 'icon', label: 'Значок', t: 'icon', v: t.icon || 'star' }, { k: 'color', label: 'Цвет', t: 'color', v: t.color || 'mint' }],
      save: v => { if (v.type === 'time') v.unit = 'мин'; if (v.per) v.per = +v.per; if (v.since > today()) v.since = today(); if (t.id) Object.assign(find('trackers', t.id), v); else S.trackers.push({ id: uid(), ...v }); }, msg: t.id ? '' : 'Трекер добавлен' });
  },
  simple(list, item, title, fields, after) {
    form({ title, fields: fields.map(f => ({ ...f, v: item?.[f.k] ?? f.v })), del: item && (() => S[list] = S[list].filter(x => x.id !== item.id)), save: v => { if (item) Object.assign(find(list, item.id), v); else { const o = { id: uid(), ...v }; S[list].push(o); after?.(o); } } });
  },
  dayItem(key, id, title, fields) {
    const k = ui.day, item = (day(k)[key] || []).find(x => x.id === id);
    form({ title, fields: fields.map(f => ({ ...f, v: item?.[f.k] ?? f.v })), del: item && (() => dayw(k)[key] = day(k)[key].filter(x => x.id !== id)), save: v => { const l = dayw(k)[key] ||= []; item ? Object.assign(l.find(x => x.id === id), v) : l.push({ id: uid(), ...v }); } });
  },
  one(title, f, save) { form({ title, fields: [{ k: 'v', req: 1, t: 'num', pos: 1, ...f }], save: v => save(v.v) }); },
};
const setSleep = p => { const d = dayw(ui.day); d.sleep = { bed: S.set.bed, wake: S.set.wake, ...d.sleep, ...p }; };
const curBook = () => find('books', S.book) || S.books[0], curSub = () => find('subjects', S.subject) || S.subjects[0];
const flip = (key, arg) => { const [id, k] = arg.split('|'); change(() => { const o = dayw(k)[key] ||= {}; o[id] ? delete o[id] : o[id] = 1; }); };

/* Действия по кнопкам */
const A = {
  tab: go, undo: () => { $('#toast').classList.remove('on'); undoFn?.(); }, close: stepBack, 'form-ok': submitForm, 'card-open': openCard,
  style: id => change(() => S.set.style = id), view: v => change(() => S.set.view = v), 'backup-later': () => change(() => S.backupAsk = today()),
  news: show => { change(() => S.set.news = NEWS.n); if (show) { go(NEWS.tab); view.querySelector(`[data-id="${NEWS.block}"]`)?.scrollIntoView({ block: 'center' }); } },
  'pick-day': () => { ui.month = ui.day.slice(0, 7); openSheet('Выбери день', `<div id="cal">${calHTML()}</div>`); }, subs: id => { ui.open = ui.open === id ? '' : id; render(); }, 'more-tasks': () => { ui.more = !ui.more; render(); },
  'form-del': () => { const d = formDef.del; finish(() => change(d, 'Удалено')); },
  day: k => { ui.day = k; ui.more = false; render(); }, week: n => { ui.day = addDays(ui.day, +n); ui.more = false; render(); }, 'open-day': k => { closeSheet(); ui.day = k; ui.group = 'all'; ui.more = false; go('today'); },
  group: g => { ui.group = g; render(); }, range: n => { ui.range = +n; render(); },
  month: n => { const [y, m] = ui.month.split('-').map(Number), d = new Date(y, m - 1 + +n, 1); ui.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; const cal = $('#cal'); if (cal) cal.innerHTML = calHTML(); else render(); },
  add: () => openSheet('Добавить', `<div class="addgrid">${[['Задача', 'tasks', 'mint', 'task-edit'], ['Вода', 'drop', 'sky', 'water-form'], ['Свой трекер', 'chart', 'lilac', 'tracker-gallery'], ['Приём пищи', 'fork', 'lime', 'food-edit'], ['Тренировка', 'dumbbell', 'rose', 'workout-edit'], ['Вес', 'scale', 'sand', 'weight'], ['Книга', 'book', 'peach', 'book-edit'], ['Предмет', 'cap', 'lilac', 'subject-edit'], ['Цель года', 'mountain', 'mint', 'goal-edit']].map(([n, i, c, a]) => `<button data-act="${a}">${orb(i, c)}${n}</button>`).join('')}</div>`),
  'card-menu': id => {
    const c = CARDS.find(x => x.id === id), own = {
      day: [['plus', 'Задача со временем', 'task-edit'], ['tasks', 'Все задачи', 'menu-tab', 'tasks']], inbox: [['tasks', 'Все задачи', 'menu-tab', 'tasks']], water: [['drop', 'Другой объём', 'water-form'], ['flag', 'Изменить цель', 'water-goal']],
      sleep: [['flag', 'Изменить план сна', 'sleep-goal'], ['chart', 'Режим за неделю', 'menu-tab', 'stats'], ...(day(ui.day).sleep ? [['trash', 'Убрать запись', 'sleep-clear']] : [])], habits: [['plus', 'Новая привычка', 'tracker-new', 'check'], ['chart', 'Итоги', 'menu-tab', 'stats']], trackers: [['plus', 'Добавить трекер', 'tracker-gallery'], ['sliders', 'Изменить трекеры', 'menu-tab', 'setup']],
      focus: [['timer', 'Длительность', 'focus-len']], vitamins: [['plus', 'Добавить', 'vit-edit']], ritual: [['plus', 'Добавить шаг', 'rit-new']], morning: [['plus', 'Добавить шаг', 'rit-new', 1]], workouts: [['plus', 'Записать тренировку', 'workout-edit']], weight: [['pen', 'Записать вес', 'weight']], food: [['plus', 'Приём пищи', 'food-edit']], week: [['flag', S.week ? 'Изменить цель' : 'Поставить цель', 'week-edit']],
      book: [...(curBook() ? [['pen', 'Изменить книгу', 'book-edit', curBook().id]] : []), ['plus', 'Новая книга', 'book-edit']], study: [...(curSub() ? [['pen', 'Изменить предмет', 'subject-edit', curSub().id]] : []), ['plus', 'Новый предмет', 'subject-edit']], goals: [['plus', 'Новая цель', 'goal-edit']] }[id] || [];
    openSheet(cardTitle(c), menu([...own, ['up', 'Поднять выше', 'block-shift', id + '|-1'], ['down', 'Опустить ниже', 'block-shift', id + '|1'], ['eye', 'Скрыть блок', 'block-hide', id]]));
  },
  'menu-tab': t => { closeSheet(); go(t); },
  'block-shift': a => { closeSheet(); const [id, d] = a.split('|'), vis = visible(), to = vis[vis.indexOf(id) + +d]; if (!to) return; change(() => { const o = S.order; o.splice(o.indexOf(id), 1); o.splice(o.indexOf(to) + (+d > 0 ? 1 : 0), 0, id); }); view.querySelector(`[data-card="${id}"]`)?.scrollIntoView({ block: 'center' }); },
  'block-move': a => { const [id, d] = a.split('|'); change(() => { const o = S.order, i = o.indexOf(id); o.splice(i, 1); o.splice(i + +d, 0, id); }); },
  'block-hide': id => { closeSheet(); change(() => S.hidden[id] = 1, 'Блок скрыт'); }, 'block-toggle': id => change(() => S.hidden[id] ? delete S.hidden[id] : S.hidden[id] = 1),

  'task-toggle': a => { const [id, k] = a.split('|'); change(() => { const t = find('tasks', id); if (t.repeat) { t.log ||= {}; t.log[k] ? delete t.log[k] : t.log[k] = 1; } else { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; } }); },
  'inbox-new': () => F.task({}, ''), 'task-edit': id => F.task(find('tasks', id), ui.tab === 'today' ? ui.day : today()), sub: a => { const [id, i, k] = a.split('|'); change(() => { const t = find('tasks', id), s = t.subs[i]; s.d = t.repeat ? (s.d === k ? '' : k) : !s.d; }); },
  'late-all': () => change(() => overdue().forEach(t => t.date = today()), 'Просроченное перенесено'), 'task-today': id => change(() => find('tasks', id).date = today(), 'Перенесено на сегодня'),

  water: ml => change(() => (dayw(ui.day).water ||= []).push({ ml: +ml, t: nowHM() }), `+${ml} мл воды`), 'water-undo': () => change(() => dayw(ui.day).water.pop(), 'Последняя запись убрана'),
  'water-form': () => F.one('Сколько выпил', { label: 'Миллилитры', v: 300 }, v => (dayw(ui.day).water ||= []).push({ ml: Math.round(v), t: nowHM() })),
  'water-goal': () => F.one('Цель по воде', { label: 'Литров в день', v: S.set.water / 1000 }, v => S.set.water = Math.round(v > 20 ? v : v * 1000)),

  'sleep-plan': () => change(() => setSleep({})), 'sleep-mood': m => change(() => setSleep({ mood: +m })), 'sleep-clear': () => { closeSheet(); change(() => delete dayw(ui.day).sleep, 'Запись сна убрана'); },
  'bed-now': () => change(() => S.bedAt = nowHM(), 'Доброй ночи'), 'bed-cancel': () => change(() => S.bedAt = null),
  'wake-now': () => { ui.day = today(); change(() => { setSleep({ bed: S.bedAt, wake: nowHM() }); S.bedAt = null; }, 'Доброе утро, сон записан'); },
  'sleep-goal': () => form({ title: 'План сна', fields: [{ k: 'bed', label: 'Ложиться', t: 'time', v: S.set.bed, half: 1, req: 1 }, { k: 'wake', label: 'Вставать', t: 'time', v: S.set.wake, half: 1, req: 1 }], save: v => Object.assign(S.set, v) }),
  'day-start': () => form({ title: 'Когда начинается новый день', fields: [{ k: 'h', label: 'Час', t: 'seg', v: S.set.dayStart, opts: [0, 2, 3, 4, 5, 6].map(h => [h, pad(h) + ':00']) }], save: v => { S.set.dayStart = +v.h; ui.day = today(); } }),

  habit: a => {
    const [id, k] = a.split('|'), t = find('trackers', id), was = streak(t);
    change(() => { const o = dayw(k).tr ||= {}; o[id] === 1 ? delete o[id] : o[id] = 1; });
    const n = streak(t); if (n > was && MILES.includes(n)) toast(`${t.name}: ${n} ${t.sched === 'per' ? plural(n, 'неделя', 'недели', 'недель') : plural(n, 'день', 'дня', 'дней')} подряд!`);
  },
  skip: id => { closeSheet(); const k = ui.day; change(() => { const o = dayw(k).tr ||= {}; o[id] === 's' ? delete o[id] : o[id] = 's'; }, 'Готово, серия не прервётся'); },
  'quit-fall': id => change(() => { const t = find('trackers', id); t.best = Math.max(t.best || 0, cleanDays(t)); t.falls = (t.falls || 0) + 1; t.since = today(); }, 'Бывает. Начинаем заново с сегодняшнего дня'), vit: a => flip('vit', a), rit: a => flip('rit', a), mood: m => change(() => { const d = dayw(ui.day); d.mood = d.mood === +m ? null : +m; }),
  'tracker-step': a => { const [id, d] = a.split('|'), t = find('trackers', id); change(() => { const o = dayw(ui.day).tr ||= {}; o[id] = Math.max(0, Math.round(((o[id] || 0) + d * (t.step || 1)) * 100) / 100); }); },
  'tracker-set': a => { const [id, v] = a.split('|'); change(() => { const o = dayw(ui.day).tr ||= {}; if (o[id] === +v) delete o[id]; else o[id] = +v; }); },
  'tracker-value': id => { const t = find('trackers', id), k = ui.day; F.one(t.name, { label: `${relDay(k)}${t.unit ? ', ' + t.unit : ''}`, v: tval(t, k), pos: 0, min: -1e9 }, v => (dayw(k).tr ||= {})[id] = v); },
  'tracker-open': id => {
    const t = find('trackers', id), keys = lastDays(14), n = keys.filter(k => tdone(t, k)).length;
    const kpi = l => `<div class="kpis" style="grid-template-columns:repeat(3,1fr)">${l.map(([a, b]) => `<div><span class="muted">${a}</span><b class="big">${b}</b></div>`).join('')}</div>`;
    if (t.type === 'quit') return openSheet(t.name, kpi([['Держусь', cleanDays(t)], ['Рекорд', Math.max(t.best || 0, cleanDays(t))], ['Срывов', t.falls || 0]]) + `<p class="muted">Отсчёт с ${human(t.since)}. Срыв не стирает рекорд.</p><div class="btns">${btn('tracker-edit', id, 'Изменить', '', 'sliders')}</div>`);
    openSheet(t.name, (t.type === 'check' ? `${kpi([['Подряд', streak(t)], ['Сила', Math.round(strength(t) * 100) + '%'], ['Всего', Object.keys(S.days).filter(k => tdone(t, k)).length]])}<p class="muted">За 14 дней: ${n}. Сила растёт с каждым повтором и не обнуляется от одного пропуска.</p><div class="grid7">${keys.map(k => `<div><span>${WD[dow(k)]}</span><div class="cell ${tdone(t, k) ? 'on' : ''}" style="--c:${COLORS[t.color]}"></div></div>`).join('')}</div>` : `<p class="muted">Последние 14 дней</p>${trackerChart(t, keys)}`)
      + `<div class="btns">${t.type === 'check' ? btn('skip', id, skipped(t, ui.day) ? 'Убрать пропуск' : 'Пропуск', '', 'snow') : t.type === 'rating' ? '' : btn('tracker-value', id, 'Ввести число', '', 'pen')}${btn('tracker-edit', id, 'Изменить', '', 'sliders')}</div>`);
  },
  'tracker-edit': id => F.tracker(find('trackers', id)), 'tracker-new': type => F.tracker({}, type), 'tracker-up': i => change(() => { const l = S.trackers; [l[i - 1], l[i]] = [l[i], l[i - 1]]; }),
  'tracker-preset': i => { closeSheet(); change(() => S.trackers.push({ id: uid(), ...PRESETS[i], ...(PRESETS[i].type === 'quit' ? { since: today() } : {}) }), `«${PRESETS[i].name}» добавлен`); },
  'tracker-gallery': () => { const have = new Set(S.trackers.map(t => t.name)); openSheet('Свой трекер', btn('tracker-new', '', 'Создать с нуля', 'main wide', 'plus') + `<p class="muted">Или возьми готовый, его тоже можно изменить:</p><div class="presets">${PRESETS.map((p, i) => have.has(p.name) ? '' : `<button data-act="tracker-preset" data-arg="${i}">${orb(p.icon, p.color)}<span>${p.name}</span></button>`).join('')}</div>`); },

  'vit-edit': id => F.simple('vitamins', find('vitamins', id), id ? 'Витамин' : 'Что принимаешь', [{ k: 'name', label: 'Название', req: 1, ph: 'Например, магний' }, { k: 'time', label: 'Время', t: 'time', v: '09:00' }, { k: 'color', label: 'Цвет', t: 'color', v: 'lilac' }]),
  'rit-edit': (id, am) => F.simple('rituals', find('rituals', id), id ? 'Шаг ритуала' : 'Новый шаг', [{ k: 'name', label: 'Название', req: 1, ph: 'Например, проветрить комнату' }], r => r.am = am ? 1 : 0), 'rit-new': am => A['rit-edit']('', am),
  'workout-edit': id => F.dayItem('workouts', id, 'Тренировка', [{ k: 'name', label: 'Вид', req: 1, ph: 'Бег, зал, плавание', list: [...new Set(Object.values(S.days).flatMap(d => (d.workouts || []).map(w => w.name)))] }, { k: 'min', label: 'Минут', t: 'num', v: 45, req: 1, pos: 1 }]),
  'food-edit': id => { const h = new Date().getHours(); F.dayItem('food', id, 'Приём пищи', [{ k: 'name', label: 'Что ел', req: 1, v: h < 11 ? 'Завтрак' : h < 16 ? 'Обед' : h < 18 ? 'Перекус' : 'Ужин' }, { k: 'time', label: 'Время', t: 'time', v: nowHM(), half: 1, req: 1 }, { k: 'kcal', label: 'Калории', t: 'num', half: 1, ph: 'можно пусто' }]); },
  weight: () => { const k = ui.day; F.one('Вес', { label: `${relDay(k)}, кг`, v: day(k).weight ?? '', ph: 'Например, 72,4' }, v => dayw(k).weight = v); }, 'weight-days': n => change(() => S.set.weightDays = +n),
  'week-edit': () => { const w = S.week || {}; form({ title: 'Цель недели', del: S.week && (() => S.week = null), fields: [{ k: 'name', label: 'Название', v: w.name, req: 1, ph: 'Например, бег' }, { k: 'target', label: 'Сколько', t: 'num', v: w.target ?? '', half: 1, req: 1, pos: 1, ph: '15' }, { k: 'unit', label: 'Единица', v: w.unit, half: 1, ph: 'км' }, { k: 'step', label: 'Шаг кнопки', t: 'num', v: w.step ?? 1, req: 1, pos: 1 }], save: v => S.week = { log: {}, ...S.week, ...v } }); },
  'week-add': n => change(() => { const l = S.week.log ||= {}, m = monday(ui.day); l[m] = Math.round(((l[m] || 0) + +n) * 100) / 100; }, 'Записано'),
  'week-form': () => F.one(S.week.name, { label: 'Всего за неделю' + (S.week.unit ? ', ' + S.week.unit : ''), v: S.week.log?.[monday(ui.day)] ?? 0, pos: 0 }, v => (S.week.log ||= {})[monday(ui.day)] = v),
  'book-edit': id => F.simple('books', find('books', id), id ? 'Книга' : 'Новая книга', [{ k: 'title', label: 'Название', req: 1 }, { k: 'author', label: 'Автор', ph: 'можно пусто' }, { k: 'total', label: 'Всего страниц', t: 'num', half: 1, req: 1, pos: 1 }, { k: 'goal', label: 'Страниц в день', t: 'num', v: 20, half: 1 }, { k: 'page', label: 'Сейчас на странице', t: 'num', v: 0, req: 1 }], b => S.book = b.id),
  pages: n => { const b = curBook(); change(() => { const add = Math.min(+n, b.total - b.page); if (add > 0) { const p = dayw(ui.day).pages ||= {}; b.page += add; p[b.id] = (p[b.id] || 0) + add; } }, b.page + +n >= b.total ? 'Книга дочитана' : `+${n} стр.`); },
  'book-page': () => { const b = curBook(); F.one(b.title, { label: 'Я на странице', v: b.page, pos: 0 }, v => { v = Math.min(v, b.total); const p = dayw(ui.day).pages ||= {}; p[b.id] = Math.max(0, (p[b.id] || 0) + v - b.page); find('books', b.id).page = v; }); },
  'subject-edit': id => { const s = find('subjects', id); F.simple('subjects', s, id ? 'Предмет' : 'Новый предмет', [{ k: 'name', label: 'Название', req: 1, ph: 'Например, английский' }, { k: 'goal', label: 'Цель на неделю, минут', t: 'num', v: 120 }], x => S.subject = x.id); },
  study: n => change(() => { const p = dayw(ui.day).study ||= {}, id = curSub().id; p[id] = (p[id] || 0) + +n; }, `+${n} мин`),
  'study-form': () => { const s = curSub(), k = ui.day; F.one(s.name, { label: `${relDay(k)}, минут`, v: day(k).study?.[s.id] ?? '', pos: 0 }, v => (dayw(k).study ||= {})[s.id] = v); },
  'goal-edit': id => F.simple('goals', find('goals', id), id ? 'Цель' : 'Новая цель', [{ k: 'name', label: 'Название', req: 1, ph: 'Например, прочитать книги' }, { k: 'target', label: 'Сколько всего', t: 'num', half: 1, req: 1, pos: 1, ph: '12' }, { k: 'unit', label: 'Единица', half: 1, ph: 'книг' }, { k: 'cur', label: 'Уже есть', t: 'num', v: 0, half: 1 }, { k: 'step', label: 'Шаг кнопки', t: 'num', v: 1, half: 1, req: 1, pos: 1 }]),
  'goal-add': id => change(() => { const g = find('goals', id); g.cur = Math.round(((g.cur || 0) + (g.step || 1)) * 100) / 100; }, 'Записано'),

  'focus-len': () => form({ title: 'Длительность фокуса', fields: [{ k: 'm', label: 'Минут', t: 'num', v: S.set.focus, req: 1, pos: 1 }], save: v => S.set.focus = clamp(Math.round(v.m), 1, 180) }),
  'focus-go': () => { beepInit(); change(() => { S.timer ||= { t: S.set.focusTask || '', total: S.set.focus * 60, left: S.set.focus * 60 }; S.timer.endAt = Date.now() + S.timer.left * 1000; }); awake(true); },
  'focus-pause': () => { change(() => { S.timer.left = timerLeft(); S.timer.endAt = null; }); awake(false); },
  'focus-stop': () => { const T = S.timer, m = Math.floor((T.total - timerLeft()) / 60); change(() => { if (!T.rest && m) (dayw(today()).focus ||= []).push({ t: T.t, min: m }); S.timer = null; }, T.rest ? '' : m ? `Записано ${dur(m)}` : 'Меньше минуты, не записал'); awake(false); },

  export: exportData, import: () => $('#file').click(),
  reset: () => openSheet('Стереть всё?', `<p>Удалятся все задачи, отметки, трекеры и запасные копии на этом устройстве. Сначала лучше сохранить копию в «Файлы».</p>${btn('export', '', 'Сохранить копию', 'wide', 'save')}${btn('reset-yes', '', 'Стереть', 'bad wide', 'trash')}`),
  'reset-yes': () => { closeSheet(); wipeCopies(); change(() => S = blank(), 'Всё стёрто'); },

  copies: async () => {
    const l = await listCopies();
    openSheet('Запасные копии', l.length ? `<p class="muted">Приложение делает их само, по одной на день. Выбери, к какому дню вернуться.</p>${l.map(c => `<div class="set"><span class="grow">${relDay(c.day)}<small class="muted" style="display:block">сделана в ${clock(c.at)}</small></span>${btn('copy-ask', c.day, 'Вернуть')}</div>`).join('')}` : '<p class="muted">Копий пока нет. Первая появится через несколько секунд после любой отметки.</p>');
  },
  'copy-ask': k => openSheet('Вернуть эти записи?', `<p>${relDay(k)}: всё станет таким, каким было в этой копии. Отметки, сделанные позже, пропадут.</p>${btn('copy-back', k, 'Вернуть', 'main wide', 'repeat')}${btn('copies', '', 'К списку копий', 'ghost wide')}`),
  'copy-back': async k => {
    try { const c = (await copies()).find(x => x.day === k), d = readable(await unpack(c.data)); closeSheet(); change(() => S = d, 'Записи возвращены'); }
    catch (e) { toast('Эта копия не читается, выбери другую'); }
  },
};

/* Поля, которые сохраняются сразу */
const C = {
  'sleep-bed': v => v && change(() => setSleep({ bed: v })), 'sleep-wake': v => v && change(() => setSleep({ wake: v })),
  'focus-task': v => change(() => S.set.focusTask = v), 'book-pick': v => change(() => S.book = v), 'subject-pick': v => change(() => S.subject = v),
  'import-file': (v, el) => { const f = el.files[0]; el.value = ''; if (f) f.text().then(t => { const d = JSON.parse(t); if (!d || !d.days || !Array.isArray(d.trackers)) throw 0; change(() => S = normalize(d), 'Копия загружена'); }).catch(() => toast('Это не копия «Моего дня», ничего не изменил')); },
};
document.addEventListener('click', e => {
  const p = e.target.closest('[data-pick]');
  if (p && formDef) { readForm(); formDef.vals[p.dataset.pick] = p.dataset.v; return drawForm(); }
  const g = e.target.closest('[data-toggle]');
  if (g && formDef) { readForm(); const k = g.dataset.toggle, v = +g.dataset.v, l = formDef.vals[k]; formDef.vals[k] = l.includes(v) ? l.filter(x => x !== v) : [...l, v].sort(); return drawForm(); }
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) A[b.dataset.act]?.(b.dataset.arg || '');
});
document.addEventListener('change', e => { const c = e.target.dataset?.change; if (c) C[c](e.target.value, e.target); });
let noteT;
document.addEventListener('input', e => { if (e.target.dataset?.input === 'note') { dayw(e.target.dataset.key).note = e.target.value; clearTimeout(noteT); noteT = setTimeout(persist, 250); } });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.dataset.form === 'sheet') return submitForm();
  const i = e.target.elements.title, title = i.value.trim(); if (!title) return i.focus();
  i.value = ''; change(() => S.tasks.push({ id: uid(), title, date: e.target.dataset.arg, time: '', repeat: '', done: false }));
});

/* Подсказка со значением у столбиков */
const tipEl = $('#tip'); let tipT;
const showTip = el => { (el.closest('dialog') || document.body).append(tipEl); const r = el.getBoundingClientRect(); tipEl.textContent = el.dataset.tip; const w = tipEl.offsetWidth / 2 + 8; tipEl.style.left = clamp(r.left + r.width / 2, w, innerWidth - w) + 'px'; tipEl.style.top = Math.max(46, r.top - 6) + 'px'; tipEl.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tipEl.classList.remove('on'), 2500); };
for (const ev of ['pointerover', 'focusin', 'click']) document.addEventListener(ev, e => { const t = e.target.closest?.('[data-tip]'); if (t) showTip(t); else if (ev !== 'focusin') tipEl.classList.remove('on'); });

/* Дуга сна: тянем правую точку */
let drag = null;
document.addEventListener('pointerdown', e => { if (e.target.id !== 'hWake') return; const s = day(ui.day).sleep || S.set; drag = { svg: e.target.ownerSVGElement, bed: s.bed, len: sleepLen(s) }; try { e.target.setPointerCapture(e.pointerId); } catch (x) {} });
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const r = drag.svg.getBoundingClientRect(), k = 300 / r.width, x = (e.clientX - r.left) * k - ARC.cx, y = ARC.cy - (e.clientY - r.top) * k;
  let an = Math.atan2(y, x) * 180 / Math.PI; if (an < -90) an += 360;
  drag.len = clamp(Math.round((ARC.from - an) / ARC.sweep * ARC.max / 5) * 5, 5, ARC.max);
  const a = arcPaths(drag.len), box = drag.svg.parentNode;
  box.classList.remove('plan');
  box.querySelector('.on').setAttribute('d', a.on); box.querySelector('.off').setAttribute('d', a.off);
  for (const id of ['#kWake', '#hWake']) { const c = box.querySelector(id); c.setAttribute('cx', a.b[0]); c.setAttribute('cy', a.b[1]); }
  box.querySelector('.mid').innerHTML = dots(`${Math.floor(drag.len / 60)} ч ${pad(drag.len % 60)} мин`);
  $('#sWake').value = hhmm(mins(drag.bed) + drag.len);
});
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { if (!drag) return; const d = drag; drag = null; change(() => setSleep({ bed: d.bed, wake: hhmm(mins(d.bed) + d.len) })); });

/* Таймер: считает от времени окончания, поэтому не сбивается, если свернуть приложение */
function timerLeft() { const T = S.timer; return !T ? S.set.focus * 60 : T.endAt ? Math.max(0, Math.round((T.endAt - Date.now()) / 1000)) : T.left; }
let audio, lock;
function beepInit() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} }
function beep() { if (!audio) return; [0, .35, .7].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 660 + t * 300; g.gain.setValueAtTime(.0001, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + t + .03); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + t + .3); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .32); }); }
async function awake(on) { try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch (e) {} }
setInterval(() => {
  const T = S.timer;
  if (!T?.endAt) return;
  if (Date.now() >= T.endAt) {
    const k = dkey(new Date(T.endAt - S.set.dayStart * 36e5));
    change(() => { if (T.rest) S.timer = null; else { (dayw(k).focus ||= []).push({ t: T.t, min: Math.round(T.total / 60) }); S.timer = { rest: 1, t: '', total: 300, left: 300, endAt: null }; } });
    beep(); awake(false); toast(T.rest ? 'Перерыв закончился' : `Фокус ${dur(T.total / 60)} записан. Можно отдохнуть 5 минут`);
  } else if (!document.hidden) { if (ui.tab === 'today') renderCard('focus'); if (cardOpen === 'focus') refreshSheet(); }
}, 1000);

/* Копия данных */
async function exportData() {
  const name = `moy-den-${today()}.json`, prev = S.backupAt; S.backupAt = today();
  const file = new File([JSON.stringify(S, null, 1)], name, { type: 'application/json' });
  try {
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    persist(); toast('Копия готова');
  } catch (e) { S.backupAt = prev; if (e.name !== 'AbortError') toast('Не удалось сохранить копию'); }
  render();
}

/* Под часами и «островом» контент затемняется, только когда экран прокручен */
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 6), { passive: true });

/* Свайпы: неделя листается пальцем, шторка закрывается движением вниз за шапку */
let swipe = null;
document.addEventListener('touchstart', e => { const t = e.touches[0], on = e.target.closest('.week') ? 'week' : e.target.closest('.sheet>header,.sheet>.card>header') ? 'sheet' : ''; swipe = on && e.touches.length === 1 ? { on, x: t.clientX, y: t.clientY } : null; }, { passive: true });
document.addEventListener('touchend', e => {
  if (!swipe) return;
  const t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, on = swipe.on; swipe = null;
  if (on === 'week' && Math.abs(dx) > 50 && Math.abs(dy) < 40) { e.preventDefault(); A.week(dx < 0 ? 7 : -7); }
  if (on === 'sheet' && dy > 60 && Math.abs(dx) < 60) { e.preventDefault(); stepBack(); }
});

/* Возврат в приложение: новый день, экран, клавиатура */
function wakeUp() { const t = today(); if (ui.seen !== t) { if (ui.day === ui.seen) ui.day = t; ui.seen = t; } if (!sheet.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render(); if (S.timer?.endAt) awake(true); lookForNew(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); if (outdated && !busy()) renew(); } else wakeUp(); });
addEventListener('storage', e => { if (e.key === KEY && e.newValue && !sheet.open) { S = load(); render(); } });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => ui.tab === 'today' && laid !== layoutKey() && render(), 150); });
/* Клавиатура iPhone перекрывает низ экрана: поднимаем шторку ровно на её высоту */
for (const ev of ['resize', 'scroll']) visualViewport?.addEventListener(ev, () => { const v = visualViewport, h = v.scale > 1.05 ? 0 : innerHeight - v.height - v.offsetTop; sheet.style.setProperty('--kb', innerWidth < 760 && h > 120 ? Math.round(h) + 'px' : '0px'); });
/* Новый день наступает и в открытом приложении */
setInterval(() => { if (!document.hidden && ui.seen !== today()) wakeUp(); }, 30000);

/* Новая версия скачивается в фоне, потом sw.js пишет сюда. Экран только открыли и ещё не трогали — переходим сразу,
   иначе предлагаем кнопкой и переходим, когда приложение свернут. Во время ввода и фокуса не мешаем */
const sw = location.protocol.startsWith('http') ? navigator.serviceWorker : null;
let installed = !!sw?.controller, outdated = false, touched = false, looked = Date.now();
const busy = () => sheet.open || !!S.timer?.endAt || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
function renew() { outdated = false; persist(); location.reload(); }
function lookForNew() { if (sw && Date.now() - looked > 36e5) { looked = Date.now(); sw.getRegistration().then(r => r?.update()).catch(() => {}); } }
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => touched = true, { capture: true, passive: true });
sw?.addEventListener('message', e => {
  if (e.data !== 'new-version') return;
  e.ports[0]?.postMessage(1);
  if (!installed) { installed = true; return; }   // это самая первая установка
  outdated = true;
  if (!touched && !busy()) renew(); else toast('Вышла новая версия', renew, 'Обновить');
});

if (typeof lost !== 'undefined' && lost) S = blank();
persist(); renderTabs(); render();
navigator.storage?.persist?.();
sw?.register('sw.js').catch(() => {});
