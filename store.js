'use strict';
/* Данные приложения: лежат в памяти этого устройства (записи в localStorage, запасные копии в IndexedDB), наружу не отправляются. */
const KEY = 'moy-den-v1';
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dparse = k => { const [a, b, c] = k.split('-').map(Number); return new Date(a, b - 1, c, 12); };
const addDays = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const dow = k => (dparse(k).getDay() + 6) % 7;            // 0 = понедельник
const monday = k => addDays(k, -dow(k));
const weekOf = k => Array.from({ length: 7 }, (_, i) => addDays(monday(k), i));
const lastDays = (n, k = today()) => Array.from({ length: n }, (_, i) => addDays(k, i - n + 1));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
const clock = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const nowHM = () => clock(Date.now());
const sum = a => a.reduce((x, y) => x + y, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

/* Цвета трекеров: сами значения задаёт выбранный стиль в themes.css */
const COLORS = Object.fromEntries(['mint', 'sky', 'lilac', 'rose', 'peach', 'sand', 'lime'].map(c => [c, `var(--${c})`]));
const STYLES = [['emerald', 'Изумруд', 'Тёмно-зелёное стекло, твой цвет'], ['berry', 'Ягода', 'Розовое стекло, как в ролике'], ['paper', 'Бумага', 'Светлый ежедневник в точку'],
  ['midnight', 'Полночь', 'Чистый чёрный и тонкие цифры'], ['terminal', 'Терминал', 'Старый зелёный монитор'], ['mosaic', 'Мозаика', 'У каждого блока свой цвет']];

/* Блоки главного экрана */
const CARDS = [
  ['day', 'План дня', 'sun', 'do'], ['progress', 'Прогресс дня', 'ring', 'do'],
  ['water', 'Вода', 'drop', 'body'], ['sleep', 'Сон', 'moon', 'body'],
  ['habits', 'Привычки', 'calendar', 'habit'], ['trackers', 'Мои трекеры', 'chart', 'habit'], ['morning', 'Утренний ритуал', 'rise', 'habit'],
  ['focus', 'Фокус', 'timer', 'do mind'], ['inbox', 'Без даты', 'inbox', 'do'],
  ['vitamins', 'Витамины', 'pill', 'body habit'], ['workouts', 'Тренировки', 'dumbbell', 'body'],
  ['weight', 'Вес', 'scale', 'body'], ['food', 'Питание', 'fork', 'body'],
  ['week', 'Цель недели', 'flag', 'do body'], ['book', 'Чтение', 'book', 'mind'],
  ['study', 'Обучение', 'cap', 'mind'], ['ritual', 'Вечерний ритуал', 'moon', 'habit'],
  ['journal', 'Итоги дня', 'pen', 'habit mind'], ['goals', 'Цели года', 'mountain', 'do'],
].map(([id, name, icon, g]) => ({ id, name, icon, groups: g.split(' '), short: { morning: 'Утро', ritual: 'Вечер' }[id] }));

/* Готовые трекеры, которые можно добавить одним касанием */
const PRESETS = [
  { name: 'Шаги', icon: 'walk', color: 'mint', type: 'count', unit: 'шагов', goal: 8000, step: 1000, dir: 'min' },
  { name: 'Кофе', icon: 'cup', color: 'peach', type: 'count', unit: '', goal: 2, step: 1, dir: 'max' },
  { name: 'Экранное время', icon: 'phone', color: 'lilac', type: 'time', unit: 'мин', goal: 180, step: 15, dir: 'max' },
  { name: 'Энергия', icon: 'bolt', color: 'sand', type: 'rating' },
  { name: 'Отжимания', icon: 'dumbbell', color: 'rose', type: 'count', unit: 'раз', goal: 50, step: 10, dir: 'min' },
  { name: 'Расходы', icon: 'wallet', color: 'lime', type: 'count', unit: '₽', goal: 1500, step: 100, dir: 'max' },
  { name: 'Овощи и фрукты', icon: 'apple', color: 'lime', type: 'count', unit: 'порц.', goal: 5, step: 1, dir: 'min' },
  { name: 'На свежем воздухе', icon: 'leaf', color: 'mint', type: 'time', unit: 'мин', goal: 60, step: 15, dir: 'min' },
  { name: 'Пульс утром', icon: 'heart', color: 'rose', type: 'number', unit: 'уд/мин' },
  { name: 'Без сигарет', icon: 'snow', color: 'mint', type: 'quit' },
  { name: 'Без фастфуда', icon: 'fork', color: 'peach', type: 'quit' },
  { name: 'Без сладкого', icon: 'candy', color: 'rose', type: 'check' },
  { name: 'Холодный душ', icon: 'snow', color: 'sky', type: 'check' },
  { name: 'Уборка 10 минут', icon: 'home', color: 'sand', type: 'check' },
  { name: 'Без телефона утром', icon: 'phone', color: 'lilac', type: 'check' },
  { name: 'Связаться с близкими', icon: 'heart', color: 'peach', type: 'check' },
];

const starter = () => {
  const t = (name, icon, color) => ({ id: uid(), name, icon, color, type: 'check' });
  return {
    v: 1,
    set: { water: 2000, bed: '00:00', wake: '09:00', dayStart: 4, focus: 25, weightDays: 30, style: 'emerald', view: 'compact' },
    order: CARDS.map(c => c.id), hidden: {},
    tasks: [],
    trackers: [t('Прогулка', 'walk', 'mint'), t('Растяжка', 'stretch', 'sky'), t('Медитация', 'lotus', 'lilac'),
      ...PRESETS.slice(0, 4).map(p => ({ id: uid(), ...p }))],
    vitamins: [],
    rituals: [...['Стакан воды', 'Проветрить комнату', 'Выбрать главное на день'].map(name => ({ id: uid(), name, am: 1 })),
      ...['Убрать телефон', 'Подготовить одежду', 'Записать итоги дня'].map(name => ({ id: uid(), name }))],
    books: [], book: null, subjects: [], subject: null, week: null, goals: [],
    days: {}, bedAt: null, timer: null, backupAt: null,
  };
};

/* Почему запись пришлось начать заново: 'empty' — её нет, 'broken' — не читается. Пока не пусто, rescue() ищет запасную копию */
let lost = '';
let S = load();

/* Приводит сохранённое или загруженное из копии к нужному виду */
function normalize(raw) {
  const base = starter();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const out = { ...base, ...raw, set: { ...base.set, ...(raw.set || {}) } };
  for (const k of ['tasks', 'trackers', 'vitamins', 'rituals', 'books', 'subjects', 'goals', 'order'])
    if (!Array.isArray(out[k])) out[k] = base[k];
  for (const k of ['days', 'hidden']) if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
  if (!STYLES.some(s => s[0] === out.set.style)) out.set.style = 'emerald';
  for (const k of ['bed', 'wake']) if (!/^\d\d:\d\d$/.test(out.set[k])) out.set[k] = base.set[k];
  for (const k of ['water', 'dayStart', 'focus', 'weightDays']) if (!Number.isFinite(out.set[k])) out.set[k] = base.set[k];
  const ids = CARDS.map(c => c.id);
  out.order = [...new Set(out.order.filter(i => ids.includes(i)))];
  ids.forEach(i => { if (!out.order.includes(i)) out.order.push(i); });
  return out;
}
function readable(text) { const d = JSON.parse(text); if (!d?.days) throw new Error('Это не запись «Моего дня»'); return normalize(d); }
function load() {
  let t = null;
  try { t = localStorage.getItem(KEY); if (t) return readable(t); lost = 'empty'; }
  catch (e) { lost = 'broken'; try { if (t) localStorage.setItem(KEY + '-broken', t); } catch (x) {} }
  if (document.readyState !== 'loading') rescue();   // при запуске её позовёт DOMContentLoaded
  return starter();
}
function persist() {
  if (lost) return true;
  copySoon();
  const text = JSON.stringify(S);
  try { localStorage.setItem(KEY, text); return true; } catch (e) {}
  try { localStorage.removeItem(KEY + '-broken'); localStorage.setItem(KEY, text); return true; }   // место могла занять отложенная нечитаемая запись
  catch (e) { return false; }
}

/* Запасные копии: по одной на день, последние 7. Лежат отдельно от основной записи (IndexedDB) и сжаты.
   Если основная запись пропадёт или не прочитается, приложение само вернёт последнюю целую копию */
const KEEP = 7;
const inCopies = (mode, run) => new Promise((ok, no) => {
  const o = indexedDB.open('moy-den', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('copies');
  o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const db = o.result, tx = db.transaction('copies', mode), r = run(tx.objectStore('copies'));
    tx.oncomplete = () => { db.close(); ok(r?.result); };
    tx.onabort = () => { db.close(); no(tx.error); };
  };
});
const through = (data, Way) => new Response(new Blob([data]).stream().pipeThrough(new Way('gzip'))).arrayBuffer();
async function pack(text) { return self.CompressionStream ? through(text, CompressionStream) : text; }
async function unpack(data) { return typeof data === 'string' ? data : new TextDecoder().decode(await through(data, DecompressionStream)); }
async function copies() { return (await inCopies('readonly', s => s.getAll())).sort((a, b) => a.day < b.day ? 1 : -1); }   // сначала новые
function listCopies(ms = 3000) { return Promise.race([copies().catch(() => []), new Promise(done => setTimeout(done, ms, []))]); }   // не ждёт дольше ms
function wipeCopies() { copied = ''; try { localStorage.removeItem(KEY + '-broken'); } catch (e) {} return inCopies('readwrite', s => s.clear()).catch(() => {}); }

let copyT, copied = '', copyJob = Promise.resolve();
function copySoon() { clearTimeout(copyT); copyT = setTimeout(copyNow, 4000); }
function copyNow() { clearTimeout(copyT); return copyJob = copyJob.then(makeCopy).catch(() => {}); }   // не вышло — не беда, основная запись уже сохранена
async function makeCopy() {
  const text = JSON.stringify(S), day = today();
  if (lost || text === copied) return;
  const data = await pack(text);
  await inCopies('readwrite', s => {
    s.put({ day, at: Date.now(), data }, day);
    const q = s.getAllKeys();
    q.onsuccess = () => { const past = q.result.filter(k => k <= day); q.result.filter(k => k > day).concat(past.slice(0, -KEEP)).forEach(k => s.delete(k)); };
  });
  copied = text;
  self.weigh?.();
}
async function rescue() {
  const why = lost;
  for (const c of await listCopies(5000)) {
    try { S = readable(await unpack(c.data)); lost = ''; persist(); render(); return toast(`Записи не открылись. Вернул копию: ${relDay(c.day).toLowerCase()}, ${clock(c.at)}`); }
    catch (e) {}
  }
  lost = ''; persist();
  if (why === 'broken') toast('Записи не прочитались, начал заново. Старые сохранил отдельно');
}
document.addEventListener('DOMContentLoaded', () => { if (lost) rescue(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) copyNow(); });

/* Сколько места занято, в байтах: файлы приложения (лежат на телефоне, чтобы открываться без интернета) и запасные копии */
async function measure() {
  let app = 0, version = 0;
  for (const name of self.caches ? (await caches.keys()).filter(n => n.startsWith('moy-den-')) : []) {
    version = Math.max(version, +name.slice(8));
    for (const r of await (await caches.open(name)).matchAll()) app += (await r.blob()).size;
  }
  const list = await listCopies();
  return { app, version, copies: sum(list.map(c => c.data.byteLength ?? c.data.length * 2)), days: list.length };
}

/* День начинается не в полночь, а в S.set.dayStart: отметка в 01:30 идёт в прошедший день */
function today() { return dkey(new Date(Date.now() - (S?.set?.dayStart ?? 4) * 36e5)); }
const day = k => S.days[k] || {};
const dayw = k => S.days[k] ||= {};

/* Задачи */
function occurs(t, k) {
  if (!t.date) return false;
  if (!t.repeat) return t.date === k;
  if (k < t.date) return false;
  return t.repeat === 'day' || (t.repeat === 'work' && dow(k) < 5) || (t.repeat === 'week' && dow(k) === dow(t.date));
}
const isDone = (t, k) => t.repeat ? !!t.log?.[k] : !!t.done;
const byTime = (a, b) => (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0;
const tasksOn = k => S.tasks.filter(t => occurs(t, k)).sort(byTime);
const overdue = () => { const k = today(); return S.tasks.filter(t => t.date && !t.repeat && !t.done && t.date < k).sort((a, b) => a.date < b.date ? -1 : 1); };

/* Вода, привычки, трекеры */
const waterOn = k => sum((day(k).water || []).map(w => w.ml));
const habits = () => S.trackers.filter(t => t.type === 'check');
const gauges = () => S.trackers.filter(t => t.type !== 'check');
const tval = (t, k) => day(k).tr?.[t.id];
const tdone = (t, k) => {
  const v = tval(t, k);
  if (v == null) return false;
  if (t.type === 'check') return v === 1;
  if (!t.goal || t.type === 'rating' || t.type === 'number') return true;
  return t.dir === 'max' ? v <= t.goal : v >= t.goal;
};
/* График привычки: каждый день, по дням недели (days) или несколько раз в неделю (per) */
const skipped = (t, k) => tval(t, k) === 's';
const weekCount = (t, k) => weekOf(k).filter(d => tdone(t, d)).length;
const due = (t, k) => t.sched === 'days' ? (t.days || []).includes(dow(k)) : t.sched === 'per' ? tdone(t, k) : true;
const firstDay = t => Object.keys(S.days).filter(k => tval(t, k) != null).sort()[0];
/* Серия: дни вне графика и пропуски по уважительной причине её не рвут. Для «N раз в неделю» считаются недели */
function streak(t) {
  const start = firstDay(t); if (!start) return 0;
  let k = today(), n = 0;
  if (t.sched === 'per') {
    if (weekCount(t, k) < t.per) k = addDays(k, -7);
    while (weekCount(t, k) >= t.per) { n++; k = addDays(k, -7); }
    return n;
  }
  if (!tdone(t, k)) k = addDays(k, -1);
  for (; k >= start; k = addDays(k, -1)) { if (tdone(t, k)) n++; else if (due(t, k) && !skipped(t, k)) break; }
  return n;
}
/* Сила привычки, 0…1: каждый повтор прибавляет, каждый пропуск понемногу убавляет, но не обнуляет */
function strength(t) {
  const start = firstDay(t); if (!start) return 0;
  let s = 0; const end = today();
  if (t.sched === 'per') { for (let k = monday(start); k <= end; k = addDays(k, 7)) { const r = Math.min(1, weekCount(t, k) / t.per); if (r || monday(end) !== k) s = s * .7 + r * .3; } return s; }
  for (let k = start; k <= end; k = addDays(k, 1)) {
    if (skipped(t, k) || (!due(t, k) && !tdone(t, k)) || (k === end && !tdone(t, k))) continue;
    s = s * .95 + (tdone(t, k) ? .05 : 0);
  }
  return s;
}
const cleanDays = t => Math.max(0, Math.round((dparse(today()) - dparse(t.since || today())) / 864e5));

/* Что совпадает с хорошим настроением: сравнение дней, когда фактор был и когда его не было */
function moodLinks() {
  const keys = lastDays(90).filter(k => day(k).mood);
  const f = [['Сон от 7 часов', k => day(k).sleep ? sleepLen(day(k).sleep) >= 420 : null], ['Вода по цели', k => waterOn(k) >= S.set.water], ['Тренировка', k => !!day(k).workouts?.length],
    ['Фокус от 25 минут', k => sum((day(k).focus || []).map(x => x.min)) >= 25],
    ...S.trackers.filter(t => t.type === 'check' || (t.goal && t.type !== 'number')).map(t => [t.type === 'check' ? t.name : t.name + ' по цели', k => t.type === 'check' ? (skipped(t, k) ? null : tdone(t, k)) : tval(t, k) == null ? null : tdone(t, k)])];
  const avg = a => sum(a.map(k => day(k).mood)) / a.length;
  return f.map(([name, test]) => { const y = keys.filter(k => test(k) === true), n = keys.filter(k => test(k) === false); return y.length < 3 || n.length < 3 ? null : { name, yes: avg(y), no: avg(n), n: y.length }; })
    .filter(x => x && Math.abs(x.yes - x.no) >= .2).sort((a, b) => Math.abs(b.yes - b.no) - Math.abs(a.yes - a.no)).slice(0, 6);
}

/* Сон: запись дня — это ночь, которая закончилась в этот день */
const sleepLen = s => (mins(s.wake) - mins(s.bed) + 1440) % 1440;
const drift = (a, b) => ((mins(a) - mins(b) + 720 + 1440) % 1440) - 720;   // насколько a позже b, в минутах
function sleepTip() {
  const rec = lastDays(7).map(k => day(k).sleep).filter(Boolean).slice(-3);
  if (rec.length < 2) return '';
  const d = Math.round(sum(rec.map(s => drift(s.bed, S.set.bed))) / rec.length);
  if (d <= 30) return d >= -45 ? 'Режим держится: ложишься почти по плану.' : '';
  const goal = mins(S.set.bed) + Math.max(0, d - 30);
  return `В среднем ложишься в ${hhmm(mins(S.set.bed) + d)}. Сегодня попробуй в ${hhmm(Math.round(goal / 5) * 5)}, так режим сдвинется без рывка.`;
}

/* Прогресс дня: части, из которых складывается процент */
function parts(k) {
  const d = day(k), p = [];
  const t = tasksOn(k); if (t.length) p.push(['Задачи', t.filter(x => isDone(x, k)).length, t.length]);
  const h = habits().filter(x => due(x, k) && !skipped(x, k)); if (h.length && !S.hidden.habits) p.push(['Привычки', h.filter(x => tdone(x, k)).length, h.length]);
  if (!S.hidden.water) p.push(['Вода', Math.min(waterOn(k), S.set.water) / 1000, S.set.water / 1000]);
  const c = [...(S.hidden.vitamins ? [] : S.vitamins.map(v => d.vit?.[v.id])), ...S.rituals.filter(r => !S.hidden[r.am ? 'morning' : 'ritual']).map(r => d.rit?.[r.id])];
  if (c.length) p.push(['Ритуалы', c.filter(Boolean).length, c.length]);
  return p;
}
const score = k => { const p = parts(k); return p.length ? sum(p.map(([, a, b]) => b ? a / b : 0)) / p.length : 0; };
