'use strict';
/* Содержимое блоков. Каждая функция возвращает HTML; любые введённые слова проходят через esc(). */
const WD = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTH = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const human = k => { const d = dparse(k); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const relDay = k => { const t = today(); return k === t ? 'Сегодня' : k === addDays(t, 1) ? 'Завтра' : k === addDays(t, -1) ? 'Вчера' : `${WD[dow(k)]}, ${human(k)}`; };
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('ru-RU').replace(/\u00a0|\u202f/g, ' ');
const plural = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
const dur = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h} ч${m % 60 ? ' ' + pad(m % 60) + ' мин' : ''}` : `${m} мин`; };
const litres = ml => fmt(ml / 1000);

const tick = (act, arg, on, label, dis) => `<button class="tick" data-act="${act}" data-arg="${esc(arg)}" aria-pressed="${!!on}" aria-label="${esc(label)}" ${dis ? 'disabled' : ''}>${ic('check')}</button>`;
const bar = (v, label = '') => `<div class="bar" role="img" aria-label="${esc(label)} ${Math.round(v * 100)}%"><i style="--v:${clamp(v * 100, 0, 100).toFixed(1)}"></i></div>`;
const btn = (act, arg, text, cls = '', icon = '') => `<button class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${icon ? ic(icon) : ''}${text}</button>`;
const orb = (icon, color) => `<span class="orb" style="--c:${COLORS[color] || COLORS.mint}">${ic(icon)}</span>`;
const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
const find = (list, id) => S[list].find(x => x.id === id);

/* Столбики: одна серия, цель пунктиром, значение по касанию */
function bars(keys, vals, { goal, color, show = fmt, labels } = {}) {
  const top = Math.max(...vals.map(v => v || 0), goal || 0, 1) * 1.080, n = keys.length, t = today();
  return `<div class="chart"><div class="bars">${keys.map((k, i) => `<button class="${vals[i] ? '' : 'z'} ${k === t ? 'now' : ''}" data-tip="${esc(relDay(k))}: ${vals[i] == null ? 'нет записи' : esc(show(vals[i]))}" aria-label="${esc(relDay(k))}: ${vals[i] == null ? 'нет записи' : esc(show(vals[i]))}"><i style="--v:${vals[i] ? (vals[i] / top * 100).toFixed(1) : 0};${color ? `--c:${color}` : ''}"></i></button>`).join('')}</div>
    ${goal ? `<div class="goal" style="top:${(112 * (1 - goal / top)).toFixed(1)}px"><span>цель ${esc(show(goal))}</span></div>` : ''}${axis(keys, labels)}</div>`;
}
const axis = keys => `<div class="axis" aria-hidden="true">${keys.map((k, i) => `<span>${keys.length <= 7 ? WD[dow(k)] : (keys.length - 1 - i) % 7 === 0 ? dparse(k).getDate() : ''}</span>`).join('')}</div>`;

function spark(pts, show) {
  if (pts.length < 2) return '';
  const v = pts.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * .15 || 1, x0 = +dparse(pts[0][0]), x1 = +dparse(pts.at(-1)[0]);
  const P = pts.map(([k, y]) => [((+dparse(k) - x0) / (x1 - x0 || 1) * 300).toFixed(1), (92 - (y - lo + pad) / (hi - lo + pad * 2) * 92).toFixed(1)]);
  const line = 'M' + P.map(p => p.join(' ')).join('L');
  return `<div class="chart"><svg class="spark" viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="График: от ${esc(show(v[0]))} до ${esc(show(v.at(-1)))}"><path class="area" d="${line}L300 92L0 92z"/><path d="${line}"/>${P.map((p, i) => `<path d="M${p[0]} ${p[1]}h.01" style="stroke-width:${i === P.length - 1 ? 9 : 5}"/>`).join('')}</svg><div class="between muted" style="margin-top:6px"><span>${human(pts[0][0])}: ${show(v[0])}</span><span>${human(pts.at(-1)[0])}: ${show(v.at(-1))}</span></div></div>`;
}

const taskRow = (t, k, opts = {}) => {
  const done = isDone(t, k);
  const subOn = s => t.repeat ? s.d === k : !!s.d, subs = t.subs || [], fold = opts.fold && subs.length && !done, open = !fold || ui.open === t.id;
  return `<div class="task" data-id="${esc(t.id)}"><div class="item ${done ? 'done' : ''}">${opts.noTime ? '' : `<time>${esc(t.time || '')}</time>`}<button class="txt" data-act="task-edit" data-arg="${esc(t.id)}">${t.star ? ic('star', 's star') : ''}<span>${esc(t.title)} </span>${t.repeat ? ic('repeat', 's') : ''}${opts.sub ? `<small>${opts.sub}</small>` : ''}</button>${opts.extra || ''}${fold ? `<button class="cnt" data-act="subs" data-arg="${esc(t.id)}" aria-expanded="${open}" aria-label="Шаги: ${subs.filter(subOn).length} из ${subs.length}">${subs.filter(subOn).length}/${subs.length}${ic(open ? 'up' : 'down')}</button>` : ''}${tick('task-toggle', t.id + '|' + k, done, 'Готово: ' + t.title)}</div>${subs.length && !done && open ? `<div class="subs">${subs.map((s, i) => `<button data-act="sub" data-arg="${esc(t.id)}|${i}|${k}" aria-pressed="${subOn(s)}">${ic('check')}<span>${esc(s.t)}</span></button>`).join('')}</div>` : ''}</div>`;
};
const quick = (id, date, ph) => `<form class="quick" data-form="quick-task" data-arg="${date}"><input id="${id}" name="title" placeholder="${ph}" aria-label="${ph}" autocomplete="off" enterkeyhint="done" maxlength="200"><button aria-label="Добавить">${ic('plus')}</button></form>`;

const V = {
  day(k) {
    const list = tasksOn(k), late = k === today() ? overdue() : [];
    const timed = list.some(t => t.time);
    return [`<span class="muted">${list.length ? `${list.filter(t => isDone(t, k)).length} из ${list.length}` : ''}</span>`,
      scene(new Date().getHours()) +
      (late.length ? `<div class="list">${late.map(t => taskRow(t, k, { noTime: true, sub: `<span class="tag">с ${human(t.date)}</span>`, extra: `<button class="btn ghost" data-act="task-today" data-arg="${esc(t.id)}">на сегодня</button>` })).join('')}</div>${late.length > 1 ? btn('late-all', '', `Перенести все ${late.length} на сегодня`, 'wide gap', 'sun') : ''}` : '') +
      (list.length ? `<div class="list" ${late.length ? 'style="border-top:1px solid var(--line)"' : ''}>${list.map(t => taskRow(t, k, { noTime: !timed })).join('')}</div>` : late.length ? '' : `<p class="empty" style="margin-top:8px">На этот день задач нет. Напиши первую ниже, а время и повтор можно добавить касанием по задаче.</p>`) +
      quick('q-day', k, 'Новая задача')];
  },
  progress(k) {
    const p = parts(k), c = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)'], N = [44, 36, 28, 20];
    const ring = p.slice(0, 4).map(([, a, b], i) => {
      const r = 56 - i * 9, n = N[i], f = b ? Math.round(a / b * n) : 0; let on = '', off = '';
      for (let j = 0; j < n; j++) { const an = j / n * Math.PI * 2 - Math.PI / 2, s = `M${(64 + r * Math.cos(an)).toFixed(1)} ${(64 + r * Math.sin(an)).toFixed(1)}h.01`; if (j < f) on += s; else off += s; }
      return `<path d="${off}" stroke="var(--track)"/><path d="${on}" stroke="${c[i]}"/>`;
    }).join('');
    const small = p.length > 3;
    return ['', `<div class="rings"><svg viewBox="0 0 128 128" role="img" aria-label="День выполнен на ${Math.round(score(k) * 100)}%"><g stroke-width="5" stroke-linecap="round">${ring}</g>${small ? '' : `<text x="64" y="73">${Math.round(score(k) * 100)}</text>`}</svg>
      <div class="legend"><div class="big">${Math.round(score(k) * 100)}%</div>${p.map(([n, a, b], i) => `<div><i style="--c:${c[i]}"></i>${n}<b>${fmt(a)} из ${fmt(b)}</b></div>`).join('')}</div></div>`];
  },
  water(k) {
    const ml = waterOn(k), g = S.set.water, n = Math.min(12, Math.ceil(g / 250)), last = day(k).water?.at(-1);
    return ['', `<div class="water">${glass(ml / g)}<div>${dots(litres(ml) + ' л')}<p class="muted" style="margin-top:8px">${ml >= g ? 'цель ' + litres(g) + ' л выполнена' : 'из ' + litres(g) + ' л'}</p>
      <div class="cups">${Array.from({ length: n }, (_, i) => `<i class="${ml >= (i + 1) * g / n - 1 ? 'on' : ''}"></i>`).join('')}</div>
      <div class="btns tight">${btn('water', 250, '+250 мл')}${btn('water', 500, '+500 мл')}<button class="icon" data-act="water-form" aria-label="Другой объём">${ic('pen')}</button></div>
      <div class="under">${last ? `<span class="row">${ic('timer')}${esc(last.t)}</span><button class="btn ghost" data-act="water-undo">${ic('undo')}Убрать</button>` : '<span>ещё ни глотка</span>'}</div></div></div>`];
  },
  sleep(k) {
    const s = day(k).sleep, cur = s || { bed: S.set.bed, wake: S.set.wake }, len = sleepLen(cur), a = arcPaths(len), plan = sleepLen(S.set);
    const diff = s ? len - plan : 0, isToday = k === today();
    const st = !s ? 'план' : Math.abs(diff) <= 30 ? 'по плану' : diff < 0 ? `меньше плана на ${dur(-diff)}` : `больше плана на ${dur(diff)}`;
    const h = Math.floor(len / 60);
    return [`<span class="muted">${st}</span>`, `<div class="arcbox ${s ? '' : 'plan'}"><svg class="arc" viewBox="0 0 300 176"><path class="off" d="${a.off}"/><path class="on" d="${a.on}"/><circle class="knob" id="kBed" cx="${a.a[0].toFixed(1)}" cy="${a.a[1].toFixed(1)}" r="10"/><circle class="knob" id="kWake" cx="${a.b[0].toFixed(1)}" cy="${a.b[1].toFixed(1)}" r="12"/><circle class="hit" id="hWake" cx="${a.b[0].toFixed(1)}" cy="${a.b[1].toFixed(1)}" r="28"/></svg>
      <div class="mid">${dots(`${h} ч ${pad(len % 60)} мин`)}</div>
      <div class="times"><label class="time">${ic('moon')}<input id="sBed" type="time" value="${esc(cur.bed)}" data-change="sleep-bed" aria-label="Лёг спать"></label><label class="time">${ic('rise')}<input id="sWake" type="time" value="${esc(cur.wake)}" data-change="sleep-wake" aria-label="Проснулся"></label></div></div>
      ${s ? faces('sleep-mood', s.mood, 'Как выспался') : ''}
      ${isToday && S.bedAt ? `<div class="btns">${btn('wake-now', '', 'Я проснулся', 'main', 'rise')}${btn('bed-cancel', '', 'Отменить')}</div><p class="hint">Лёг в ${esc(S.bedAt)}. Утром нажми кнопку, и сон запишется сам.</p>`
        : s ? (isToday ? `<div class="btns">${btn('bed-now', '', 'Ложусь спать', '', 'moon')}</div>` : '') : `<div class="btns">${btn('sleep-plan', '', 'Спал по плану')}${isToday ? btn('bed-now', '', 'Ложусь спать', '', 'moon') : ''}</div>`}
      ${isToday && sleepTip() && !S.bedAt ? `<p class="hint">${sleepTip()}</p>` : ''}`];
  },
  habits(k) {
    const w = weekOf(k), t = today(), h = habits();
    return [`<button class="icon plain" style="margin:-6px -8px -6px 0" data-act="tracker-new" data-arg="check" aria-label="Новая привычка">${ic('plus')}</button>`,
      h.length ? `<div class="hab top" aria-hidden="true"><span></span>${w.map(d => `<span class="${d === t ? 'now' : ''}">${dparse(d).getDate()}</span>`).join('')}</div>` + h.map(x => {
        const n = streak(x);
        return `<div class="hab" data-id="${esc(x.id)}"><button class="name" data-act="tracker-open" data-arg="${esc(x.id)}">${orb(x.icon, x.color)}<span lang="ru">${esc(x.name)}${n > 1 ? `<small class="muted">${n} ${x.sched === 'per' ? plural(n, 'неделя', 'недели', 'недель') : plural(n, 'день', 'дня', 'дней')} подряд</small>` : x.sched === 'per' ? `<small class="muted">${weekCount(x, k)} из ${esc(x.per)} за неделю</small>` : ''}</span></button>${w.map(d => tick('habit', x.id + '|' + d, tval(x, d) === 1, `${x.name}, ${human(d)}`, d > t).replace('class="tick"', `class="tick ${skipped(x, d) ? 'skip' : x.sched === 'days' && !due(x, d) ? 'free' : ''}"`)).join('')}</div>`;
      }).join('') : `<p class="empty">Привычек пока нет. Нажми «+» и добавь первую.</p>`];
  },
  trackers(k) {
    return ['', `<div class="tiles">${gauges().map(x => {
      const id = esc(x.id);
      if (x.type === 'quit') { const n = cleanDays(x); return `<div class="tile" data-id="${id}"><button class="name" data-act="tracker-open" data-arg="${id}">${orb(x.icon, x.color)}<span>${esc(x.name)}</span></button><div class="val">${dots(n)}<span class="muted">${plural(n, 'день', 'дня', 'дней')}</span></div>${bar(n / nextMile(n), x.name)}<span class="muted" style="font-size:13px">до вехи ${nextMile(n)} ${plural(nextMile(n), 'день', 'дня', 'дней')}</span><button class="btn wide" data-act="quit-fall" data-arg="${id}">Сорвался</button></div>`; }
      const v = tval(x, k), over = x.goal && x.dir === 'max' && v > x.goal;
      const body = x.type === 'rating' ? stars(x, v)
        : x.type === 'number' ? btn('tracker-value', x.id, v == null ? 'Записать' : 'Изменить', 'wide')
          : `<div class="pm">${pm(x)}</div>`;
      const goal = x.goal && x.type !== 'number' ? `${x.dir === 'max' ? 'не больше' : 'из'} ${x.type === 'time' ? dur(x.goal) : fmt(x.goal) + ' ' + esc(x.unit || '')}` : x.type === 'rating' ? 'из 5' : esc(x.unit || '');
      const val = x.type === 'time' ? `<b class="big" style="font-size:22px">${dur(v || 0)}</b>` : x.type === 'number' ? `<b class="big" style="font-size:22px">${v == null ? '–' : fmt(v)}</b>` : dots(fmt(v || 0));
      return `<div class="tile" data-id="${id}"><button class="name" data-act="tracker-open" data-arg="${id}">${orb(x.icon, x.color)}<span>${esc(x.name)}</span></button><div class="val">${val}<span class="muted ${over ? 'over' : ''}">${goal}</span></div>${x.goal && x.type !== 'number' && x.type !== 'rating' ? bar((v || 0) / x.goal, x.name) : ''}${body}</div>`;
    }).join('')}<button class="tile new" data-id="new" data-act="tracker-gallery">${ic('plus')}Свой трекер</button></div>`];
  },
  focus(k) {
    const T = S.timer, left = timerLeft(), run = !!T?.endAt, total = T ? T.total : S.set.focus * 60, f = day(k).focus || [], all = sum(f.map(x => x.min));
    const by = {}; f.forEach(x => by[x.t] = (by[x.t] || 0) + x.min);
    const list = tasksOn(k).filter(t => !isDone(t, k)).concat(S.tasks.filter(t => !t.date && !t.done)), cur = T?.t || S.set.focusTask || '';
    return [`<button class="btn" style="min-height:36px;font-size:14px" data-act="focus-len" ${T ? 'disabled' : ''}>${ic('timer')}${T?.rest ? 'перерыв' : S.set.focus + ' мин'}</button>`, `<div class="focus">${hourglass(total ? left / total : 1, run)}<div>
      ${T ? `<h3>${esc(T.rest ? 'Перерыв' : T.t || 'Свободный фокус')}</h3>` : `<select class="pick" id="focusTask" data-change="focus-task" aria-label="Над чем работаем">${opt('', 'Свободный фокус', cur)}${list.map(t => opt(t.title, t.title, cur)).join('')}</select>`}
      ${dots(pad(Math.floor(left / 60)) + ':' + pad(left % 60))}
      <div class="row">${T ? btn(run ? 'focus-pause' : 'focus-go', '', run ? 'Пауза' : 'Дальше', 'grow', run ? 'pause' : 'play') + `<button class="icon" data-act="focus-stop" aria-label="Закончить">${ic('stop')}</button>` : btn('focus-go', '', 'Начать', 'main wide', 'play')}</div></div></div>
      ${all ? `<div class="sub"><div class="between"><span class="muted">В фокусе за день</span><b>${dur(all)}</b></div>${Object.entries(by).map(([t, m]) => `<div class="line"><span>${esc(t || 'Свободный фокус')}</span><span class="muted">${dur(m)}</span></div>`).join('')}</div>` : ''}`];
  },
  inbox() {
    const l = S.tasks.filter(t => !t.date && !t.done);
    return [`<span class="muted">${l.length || ''}</span>`, (l.length ? `<div class="list">${l.map(t => taskRow(t, today(), { noTime: true, extra: `<button class="icon plain" data-act="task-today" data-arg="${esc(t.id)}" aria-label="Перенести на сегодня">${ic('sun')}</button>` })).join('')}</div>` : `<p class="empty">Сюда складывай мысли и дела без срока. Кнопка с солнцем перенесёт дело на сегодня.</p>`) + quick('q-inbox', '', 'Записать мысль или дело')];
  },
  vitamins(k) {
    const l = [...S.vitamins].sort(byTime), n = l.filter(v => day(k).vit?.[v.id]).length;
    return ['', l.length ? `<div class="list">${l.map(v => `<div class="item" data-id="${esc(v.id)}">${capsule(v.color)}<button class="txt" data-act="vit-edit" data-arg="${esc(v.id)}"><span>${esc(v.name)}</span><small>${esc(v.time || 'в любое время')}</small></button>${tick('vit', v.id + '|' + k, day(k).vit?.[v.id], 'Принято: ' + v.name)}</div>`).join('')}</div><div class="sub"><div class="row"><span class="muted">${n} из ${l.length}</span><div class="grow">${bar(n / l.length, 'Принято')}</div><button class="btn ghost" data-act="vit-edit">${ic('plus')}Добавить</button></div></div>`
      : `<p class="empty">Добавь то, что принимаешь: название и время. Здесь появятся отметки на каждый день.</p><div class="btns">${btn('vit-edit', '', 'Добавить', '', 'plus')}</div>`];
  },
  workouts(k) {
    const start = addDays(monday(k), -21), keys = Array.from({ length: 28 }, (_, i) => addDays(start, i)), at = d => day(d).workouts || [];
    const all = sum(keys.flatMap(at).map(w => w.min || 0)), l = at(k), cols = [COLORS.mint, COLORS.lilac, COLORS.peach];
    return ['', `<div class="between"><span class="muted">За 4 недели</span><b class="big" style="font-size:21px">${dur(all)}</b></div><div class="grid7">${WD.map(d => `<span aria-hidden="true">${d}</span>`).join('')}${keys.map(d => { const w = at(d), m = sum(w.map(x => x.min || 0)); return `<button class="cell ${w.length ? 'on' : ''} ${d === k ? 'now' : ''}" style="--c:${cols[w.length ? Math.floor(rng(w[0].name)() * 3) : 0]}" data-tip="${esc(relDay(d))}: ${w.length ? esc(w.map(x => x.name).join(', ')) + ', ' + dur(m) : 'отдых'}" aria-label="${esc(relDay(d))}: ${w.length ? dur(m) : 'отдых'}"></button>`; }).join('')}</div>
      ${l.length ? `<div class="list" style="margin-top:8px">${l.map(w => `<div class="item" data-id="${esc(w.id)}"><button class="txt" data-act="workout-edit" data-arg="${esc(w.id)}"><span>${esc(w.name)}</span></button><span class="muted">${dur(w.min || 0)}</span></div>`).join('')}</div>` : ''}<div class="btns">${btn('workout-edit', '', 'Записать тренировку', '', 'plus')}</div>`];
  },
  weight(k) {
    const n = S.set.weightDays, all = Object.keys(S.days).filter(d => S.days[d].weight && d <= k).sort(), pts = all.filter(d => d > addDays(k, -n)).map(d => [d, S.days[d].weight]);
    const last = all.at(-1), v = last && S.days[last].weight, d = pts.length > 1 ? pts.at(-1)[1] - pts[0][1] : 0;
    return [v ? `<span class="muted">${d ? (d > 0 ? '+' : '–') + fmt(Math.abs(d)) + ' кг за период' : ''}</span>` : '', v ? `<div class="row wrap"><div class="grow">${dots(fmt(v) + ' кг')}<p class="muted" style="margin-top:8px">${relDay(last)}</p></div><div class="seg">${[7, 30, 90].map(x => `<button data-act="weight-days" data-arg="${x}" aria-pressed="${x === n}">${x} дн.</button>`).join('')}</div></div>${pts.length > 1 ? spark(pts, x => fmt(x) + ' кг') : `<p class="muted" style="margin-top:10px">График появится после второй записи.</p>`}<div class="btns">${btn('weight', '', day(k).weight ? 'Изменить' : 'Записать вес', '', 'pen')}</div>`
      : `<p class="empty">Взвешивайся утром, когда удобно. График построится сам.</p><div class="btns">${btn('weight', '', 'Записать вес', '', 'pen')}</div>`];
  },
  food(k) {
    const l = [...(day(k).food || [])].sort(byTime), kcal = sum(l.map(f => f.kcal || 0));
    return [kcal ? `<b>${fmt(kcal)} ккал</b>` : '', (l.length ? `<div class="meals">${l.map(f => `<div class="item" data-id="${esc(f.id)}"><time>${esc(f.time)}</time><button class="txt" data-act="food-edit" data-arg="${esc(f.id)}"><span>${esc(f.name)}</span></button>${f.kcal ? `<span class="muted">${fmt(f.kcal)} ккал</span>` : ''}</div>`).join('')}</div>` : `<p class="empty">Записывай, что и когда ешь. Калории указывать не обязательно.</p>`) + `<div class="btns">${btn('food-edit', '', 'Приём пищи', '', 'plus')}</div>`];
  },
  week(k) {
    const w = S.week; if (!w) return ['', `<p class="empty">Одна цель на неделю: пробежать 15 км, выучить 50 слов, сделать 3 тренировки.</p><div class="btns">${btn('week-edit', '', 'Поставить цель', '', 'flag')}</div>`];
    const v = w.log?.[monday(k)] || 0, left = w.target - v;
    return ['', `<h3>${esc(w.name)}</h3><div class="big" style="margin:4px 0 12px">${fmt(v)} ${esc(w.unit)} <small>из ${fmt(w.target)} ${esc(w.unit)}</small></div>${bar(v / w.target, w.name)}<p class="muted" style="margin-top:10px">${left > 0 ? `Осталось ${fmt(left)} ${esc(w.unit)} до воскресенья` : 'Цель недели выполнена'}</p><div class="btns">${btn('week-add', w.step, `+${fmt(w.step)} ${esc(w.unit)}`)}${btn('week-form', '', 'Другое')}</div>`];
  },
  book(k) {
    const b = find('books', S.book) || S.books[0]; if (!b) return ['', `<p class="empty">Добавь книгу и число страниц, дальше отмечай прочитанное одним касанием.</p><div class="btns">${btn('book-edit', '', 'Добавить книгу', '', 'plus')}</div>`];
    const td = day(k).pages?.[b.id] || 0;
    return ['', `<div class="book">${cover(b)}<div>${S.books.length > 1 ? `<select class="pick" id="bookSel" data-change="book-pick" aria-label="Книга">${S.books.map(x => opt(x.id, x.title, b.id)).join('')}</select>` : `<b style="font-size:18px">${esc(b.title)}</b>${b.author ? `<p class="muted">${esc(b.author)}</p>` : ''}`}<p style="margin:10px 0 8px">${fmt(b.page)} из ${fmt(b.total)} страниц</p>${bar(b.page / b.total, b.title)}<div class="between" style="margin-top:12px"><span class="muted">За день</span><b>${fmt(td)}${b.goal ? ` из ${fmt(b.goal)}` : ''} стр.</b></div></div></div><div class="btns">${[1, 5, 10].map(n => btn('pages', n, `+${n} стр.`)).join('')}<button class="icon" data-act="book-page" aria-label="Указать страницу">${ic('pen')}</button></div>`];
  },
  study(k) {
    const s = find('subjects', S.subject) || S.subjects[0]; if (!s) return ['', `<p class="empty">Язык, программирование, гитара: добавь предмет и копи минуты занятий.</p><div class="btns">${btn('subject-edit', '', 'Добавить предмет', '', 'plus')}</div>`];
    const w = weekOf(k), v = w.map(d => day(d).study?.[s.id] || 0), all = sum(v);
    return ['', `${S.subjects.length > 1 ? `<select class="pick" id="subSel" data-change="subject-pick" aria-label="Предмет">${S.subjects.map(x => opt(x.id, x.name, s.id)).join('')}</select>` : `<h3>${esc(s.name)}</h3>`}<div class="big" style="margin-top:6px">${dur(all)} <small>${s.goal ? `из ${dur(s.goal)} за неделю` : 'за неделю'}</small></div>${bars(w, v, { show: dur })}<div class="btns">${btn('study', 15, '+15 мин')}${btn('study', 30, '+30 мин')}<button class="icon" data-act="study-form" aria-label="Другое время">${ic('pen')}</button></div>`];
  },
  morning: k => ritualCard(k, 1),
  ritual: k => ritualCard(k, 0),
  journal(k) {
    const d = day(k);
    return ['', `<h3 style="text-align:center">Как прошёл день?</h3>${faces('mood', d.mood, 'Настроение')}<textarea id="note" data-input="note" data-key="${k}" placeholder="Что получилось? Что было лишним? За что спасибо?" aria-label="Запись дня" style="margin-top:14px">${esc(d.note || '')}</textarea>`];
  },
  goals() {
    return ['', (S.goals.length ? `<div class="list">${S.goals.map(g => { const v = g.cur || 0; return `<div class="item" data-id="${esc(g.id)}" style="padding:10px 0"><button class="txt" data-act="goal-edit" data-arg="${esc(g.id)}"><span>${esc(g.name)}</span><small style="margin:2px 0 8px">${fmt(v)} из ${fmt(g.target)} ${esc(g.unit || '')}</small>${bar(v / g.target, g.name)}</button><button class="icon" data-act="goal-add" data-arg="${esc(g.id)}" aria-label="Прибавить ${fmt(g.step || 1)}: ${esc(g.name)}">${ic('plus')}</button></div>`; }).join('')}</div>` : `<p class="empty">Большие цели с числом: прочитать 12 книг, пробежать 300 км, накопить на отпуск.</p>`) + `<div class="btns">${btn('goal-edit', '', 'Новая цель', '', 'plus')}</div>`];
  },
};
const CLOSE = `<button class="icon" data-act="close" aria-label="Закрыть">${ic('x')}</button>`;
const MILES = [3, 7, 14, 21, 30, 50, 66, 100, 150, 200, 365, 500, 730, 1000];
const nextMile = n => MILES.find(m => m > n) || n + 100;
function ritualCard(k, am) {
  const l = S.rituals.filter(r => !!r.am === !!am), n = l.filter(r => day(k).rit?.[r.id]).length;
  return ['', (l.length ? `<div class="list">${l.map(r => `<div class="item ${day(k).rit?.[r.id] ? 'done' : ''}" data-id="${esc(r.id)}"><button class="txt" data-act="rit-edit" data-arg="${esc(r.id)}"><span>${esc(r.name)}</span></button>${tick('rit', r.id + '|' + k, day(k).rit?.[r.id], r.name)}</div>`).join('')}</div>` : `<p class="empty">Собери ритуал из двух-трёх простых шагов.</p>`) + `<div class="sub"><div class="row"><span class="muted">${n} из ${l.length}</span><div class="grow">${bar(l.length ? n / l.length : 0, 'Ритуал')}</div><button class="btn ghost" data-act="rit-new" data-arg="${am ? 1 : ''}">${ic('plus')}Шаг</button></div></div>`];
}
const stars = (x, v) => `<div class="stars" style="--c:${COLORS[x.color] || COLORS.mint}" role="group" aria-label="${esc(x.name)}">${[1, 2, 3, 4, 5].map(i => `<button class="${v >= i ? 'on' : ''}" data-act="tracker-set" data-arg="${esc(x.id)}|${i}" aria-label="${i} из 5" aria-pressed="${v === i}"></button>`).join('')}</div>`;
const pm = x => `<button class="icon" data-act="tracker-step" data-arg="${esc(x.id)}|-1" aria-label="Меньше: ${esc(x.name)}">${ic('minus')}</button><button class="icon" data-act="tracker-step" data-arg="${esc(x.id)}|1" aria-label="Больше: ${esc(x.name)}">${ic('plus')}</button>`;
const cardTitle = c => c.id === 'goals' ? `Цели на ${dparse(today()).getMonth() === 11 ? dparse(today()).getFullYear() + 1 : dparse(today()).getFullYear()}` : c.name;
function card(id, k, inSheet) {
  const c = CARDS.find(x => x.id === id), [right, body] = V[id](k);
  return `<section class="card" data-card="${id}" aria-label="${esc(cardTitle(c))}"><header>${ic(c.icon)}<h2 ${inSheet ? 'id="sheetTitle"' : ''}>${cardTitle(c)}</h2>${right}<button class="more" data-act="card-menu" data-arg="${id}" aria-label="Меню блока ${esc(cardTitle(c))}">${ic('dots')}</button>${inSheet ? CLOSE : ''}</header>${body}</section>`;
}

/* Компактный вид для телефона: плитка показывает главное и одну кнопку, касание открывает блок целиком */
const goBtn = (act, arg, label, inner, cls = '') => `<button class="go ${cls}" data-act="${act}" data-arg="${esc(arg)}" aria-label="${esc(label)}">${inner}</button>`;
const wide = (c, right, body) => `<section class="card" data-card="${c.id}" aria-label="${esc(cardTitle(c))}"><header><h2 class="th"><button class="ttl" data-act="${c.id === 'day' ? 'menu-tab' : 'card-open'}" data-arg="${c.id === 'day' ? 'tasks' : c.id}">${ic(c.icon)}<span>${cardTitle(c)}</span>${ic('right')}</button></h2>${right}</header>${body}</section>`;
const steps = (id, k, l, isOn, act, sub, add, hint) => {
  const next = l.find(x => !isOn(x)), n = l.filter(isOn).length;
  return !l.length ? { main: 'Пусто', sub: hint, go: goBtn(...add, 'Добавить', ic('plus')) }
    : { main: `${n} из ${l.length}`, sub: next ? sub(next) : 'всё сделано', v: n / l.length, go: next ? goBtn(act, next.id + '|' + k, 'Готово: ' + next.name, ic('check')) : goBtn('card-open', id, 'Открыть', ic('check'), 'on') };
};
const M = {
  day(k, c) {
    const list = tasksOn(k), late = k === today() ? overdue() : [], done = list.filter(t => isDone(t, k)), cut = list.length > 6 && !ui.more;
    const show = cut ? [...list.filter(t => !isDone(t, k)), ...done].slice(0, 5) : list, timed = show.some(t => t.time);
    return wide(c, `${list.length ? `<span class="muted">${done.length} из ${list.length}</span>` : ''}<button class="more" data-act="card-menu" data-arg="day" aria-label="Меню блока План дня">${ic('dots')}</button>`,
      (late.length ? `<div class="late"><button data-act="menu-tab" data-arg="tasks">${late.length === 1 ? `${esc(late[0].title)}, с ${human(late[0].date)}` : `Просрочено: ${late.length}`}</button><button class="btn" data-act="late-all">На сегодня</button></div>` : '')
      + (show.length ? `<div class="list">${show.map(t => taskRow(t, k, { noTime: !timed, fold: true })).join('')}</div>` : '')
      + (list.length > 6 ? `<button class="btn ghost wide" data-act="more-tasks">${cut ? `Ещё ${list.length - 5}` : 'Свернуть'}</button>` : '')
      + quick('q-day', k, list.length ? 'Новая задача' : 'Первая задача на день'));
  },
  habits(k, c) {
    const h = habits(), need = h.filter(x => due(x, k) && !skipped(x, k)), main = h.filter(x => x.sched === 'per' || due(x, k)), rest = h.filter(x => !main.includes(x));
    return wide(c, `${need.length ? `<span class="muted">${need.filter(x => tdone(x, k)).length} из ${need.length}</span>` : ''}<button class="more" data-act="tracker-new" data-arg="check" aria-label="Новая привычка">${ic('plus')}</button>`,
      h.length ? `<div class="circles">${[...main, ...rest].map(x => {
        const n = streak(x), sk = skipped(x, k), sub = sk ? 'пропуск' : x.sched === 'per' ? `${weekCount(x, k)} из ${esc(x.per)}` : n > 1 ? `${n} ${plural(n, 'день', 'дня', 'дней')}` : '';
        return `<button class="hc ${rest.includes(x) ? 'dim' : ''} ${sk ? 'skip' : ''}" data-id="${esc(x.id)}" data-act="habit" data-arg="${esc(x.id)}|${k}" aria-pressed="${tdone(x, k)}" aria-label="${esc(x.name)}${sub ? ', ' + sub : ''}" ${k > today() ? 'disabled' : ''} style="--c:${COLORS[x.color] || COLORS.mint};--s:${Math.round(strength(x) * 100)}"><span class="ci">${ic(x.icon)}</span><b lang="ru">${esc(x.name)}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
      }).join('')}</div>` : `<p class="empty">Привычек пока нет. Нажми «+» и добавь первую.</p>`);
  },
  trackers(k, c) {
    const l = gauges();
    return wide(c, `<button class="more" data-act="tracker-gallery" aria-label="Добавить трекер">${ic('plus')}</button>`, l.length ? `<div class="rows">${l.map(x => {
      const id = esc(x.id), v = tval(x, k), over = x.goal && x.dir === 'max' && v > x.goal, one = n => x.type === 'time' ? dur(n) : fmt(n), unit = x.type === 'time' || !x.unit ? '' : ' ' + esc(x.unit);
      let sub, ctl, p = null;
      if (x.type === 'quit') { const n = cleanDays(x), m = nextMile(n); sub = `до вехи ${m} ${plural(m, 'день', 'дня', 'дней')}`; p = n / m; ctl = `<span class="row" style="gap:6px">${dots(n)}<span class="muted">${plural(n, 'день', 'дня', 'дней')}</span></span>`; }
      else if (x.type === 'rating') { sub = v ? `${fmt(v)} из 5` : 'оцени день'; ctl = stars(x, v); }
      else if (x.type === 'number') { sub = v == null ? 'нет записи' : esc(tshow(x)(v)); ctl = `<button class="icon" data-act="tracker-value" data-arg="${id}" aria-label="Записать: ${esc(x.name)}">${ic('pen')}</button>`; }
      else { sub = !x.goal ? one(v || 0) + unit : x.dir === 'max' ? `${one(v || 0)}${unit}, не больше ${one(x.goal)}` : `${one(v || 0)} из ${one(x.goal)}${unit}`; p = x.goal ? (v || 0) / x.goal : null; ctl = pm(x); }
      return `<div class="trow" data-id="${id}"><button class="name" data-act="tracker-open" data-arg="${id}">${orb(x.icon, x.color)}<span><b>${esc(x.name)}</b><small class="${over ? 'over' : ''}">${sub}</small>${p == null ? '' : bar(p, x.name)}</span></button>${ctl}</div>`;
    }).join('')}</div>` : `<p class="empty">Нажми «+»: можно взять готовый трекер или сделать свой.</p>`);
  },
  water(k) {
    const ml = waterOn(k), g = S.set.water;
    return { body: `<div class="mw">${glass(ml / g)}<div>${dots(litres(ml) + ' л')}<p>${ml >= g ? 'цель выполнена' : 'из ' + litres(g) + ' л'}</p></div></div><div class="pair">${btn('water', 250, '+250')}${btn('water', 500, '+500')}</div>` };
  },
  sleep(k) {
    const s = day(k).sleep, cur = s || S.set, len = sleepLen(cur), a = arcPaths(len), now = k === today(), h = new Date().getHours(), eve = h >= 20 || h < S.set.dayStart;
    return { right: s || (now && S.bedAt) ? '' : '<small>план</small>', body: `<div class="ma ${s ? '' : 'plan'}"><svg class="arc" viewBox="24 6 252 158" aria-hidden="true"><path class="off" d="${a.off}"/><path class="on" d="${a.on}"/><circle class="knob" cx="${a.a[0].toFixed(1)}" cy="${a.a[1].toFixed(1)}" r="11"/><circle class="knob" cx="${a.b[0].toFixed(1)}" cy="${a.b[1].toFixed(1)}" r="11"/></svg><div class="mid">${dots(`${Math.floor(len / 60)} ч ${pad(len % 60)}`)}</div><p>${now && S.bedAt ? 'лёг в ' + esc(S.bedAt) : `${esc(cur.bed)} – ${esc(cur.wake)}`}</p></div>
      <div class="pair">${now && S.bedAt ? btn('wake-now', '', 'Я проснулся', 'main') : now && eve ? btn('bed-now', '', 'Ложусь спать') : btn('card-open', 'sleep', s ? 'Изменить' : 'Отметить')}</div>` };
  },
  morning: k => ritualMini('morning', k, 1), ritual: k => ritualMini('ritual', k, 0),
  vitamins: k => steps('vitamins', k, [...S.vitamins].sort(byTime), v => day(k).vit?.[v.id], 'vit', v => `${esc(v.name)}${v.time ? ', ' + esc(v.time) : ''}`, ['vit-edit', ''], 'добавь свои'),
  focus(k) {
    const T = S.timer, left = timerLeft(), all = sum((day(k).focus || []).map(x => x.min));
    return { main: `${pad(Math.floor(left / 60))}:${pad(left % 60)}`, sub: T ? esc(T.rest ? 'перерыв' : T.t || 'свободный фокус') : all ? `${all} мин за день` : 'без отвлечений', v: T ? 1 - left / T.total : null, go: T?.endAt ? goBtn('focus-pause', '', 'Пауза', ic('pause'), 'on') : goBtn('focus-go', '', 'Начать фокус', ic('play')) };
  },
  inbox() {
    const l = S.tasks.filter(t => !t.date && !t.done), n = l.length;
    return { main: n ? `${n} ${plural(n, 'дело', 'дела', 'дел')}` : 'Пусто', sub: n ? esc(l[0].title) : 'идеи и мысли', go: goBtn('inbox-new', '', 'Записать дело без даты', ic('plus')) };
  },
  workouts(k) {
    const l = weekOf(k).flatMap(d => day(d).workouts || []), n = l.length;
    return { main: n ? dur(sum(l.map(w => w.min || 0))) : '0 мин', sub: n ? `${n} ${plural(n, 'раз', 'раза', 'раз')} за неделю` : 'на этой неделе', go: goBtn('workout-edit', '', 'Записать тренировку', ic('plus')) };
  },
  weight(k) {
    const all = Object.keys(S.days).filter(d => S.days[d].weight && d <= k).sort(), last = all.at(-1), old = all.find(d => d > addDays(k, -30)), v = last && S.days[last].weight, d = last && old && old !== last ? v - S.days[old].weight : 0;
    return { main: v ? fmt(v) + ' кг' : '– кг', sub: !v ? 'взвесься утром' : d ? `${d > 0 ? '+' : '–'}${fmt(Math.abs(d))} за месяц` : relDay(last).toLowerCase(), go: goBtn('weight', '', 'Записать вес', ic('pen')) };
  },
  food(k) {
    const l = [...(day(k).food || [])].sort(byTime), kcal = sum(l.map(f => f.kcal || 0)), n = l.length, f = l.at(-1);
    return { main: kcal ? fmt(kcal) + ' ккал' : n ? `${n} ${plural(n, 'приём', 'приёма', 'приёмов')}` : 'Пусто', sub: f ? `${esc(f.name)}, ${esc(f.time)}` : 'что и когда ел', go: goBtn('food-edit', '', 'Записать приём пищи', ic('plus')) };
  },
  week(k) {
    const w = S.week, v = w?.log?.[monday(k)] || 0;
    return w ? { main: `${fmt(v)} из ${fmt(w.target)} ${esc(w.unit)}`, sub: esc(w.name), v: v / w.target, go: goBtn('week-add', w.step, `Прибавить ${fmt(w.step)} ${w.unit}`, '+' + fmt(w.step)) } : { main: 'Нет цели', sub: 'одна на 7 дней', go: goBtn('week-edit', '', 'Поставить цель', ic('plus')) };
  },
  book() {
    const b = curBook();
    return b ? { main: esc(b.title), sub: `${fmt(b.page)} из ${fmt(b.total)} стр.`, v: b.page / b.total, go: goBtn('pages', 5, 'Прочитал 5 страниц', '+5') } : { main: 'Нет книги', sub: 'что читаешь?', go: goBtn('book-edit', '', 'Добавить книгу', ic('plus')) };
  },
  study(k) {
    const s = curSub(), all = s ? sum(weekOf(k).map(d => day(d).study?.[s.id] || 0)) : 0;
    return s ? { main: dur(all), sub: esc(s.name), v: s.goal ? all / s.goal : null, go: goBtn('study', 15, 'Занимался 15 минут', '+15') } : { main: 'Пусто', sub: 'что учишь?', go: goBtn('subject-edit', '', 'Добавить предмет', ic('plus')) };
  },
  journal(k) {
    const d = day(k);
    return { main: d.mood ? FACE[d.mood - 1][2][0].toUpperCase() + FACE[d.mood - 1][2].slice(1) : 'Как день?', sub: d.note?.trim() ? esc(d.note.trim()) : 'запиши итоги', go: goBtn('card-open', 'journal', 'Записать итоги', d.mood ? face(d.mood - 1) : ic('pen'), d.mood ? 'bare' : '') };
  },
  goals() {
    const g = S.goals.find(x => (x.cur || 0) < x.target) || S.goals[0];
    return g ? { main: `${fmt(g.cur || 0)} из ${fmt(g.target)}`, sub: esc(g.name) + (S.goals.length > 1 ? ` и ещё ${S.goals.length - 1}` : ''), v: (g.cur || 0) / g.target, go: goBtn('goal-add', g.id, 'Прибавить: ' + g.name, '+' + fmt(g.step || 1)) } : { main: 'Нет целей', sub: 'что хочешь?', go: goBtn('goal-edit', '', 'Новая цель', ic('plus')) };
  },
};
const ritualMini = (id, k, am) => steps(id, k, S.rituals.filter(r => !!r.am === !!am), r => day(k).rit?.[r.id], 'rit', r => esc(r.name), ['rit-new', am ? 1 : ''], 'добавь шаги');
function mini(id, k) {
  const c = CARDS.find(x => x.id === id), m = M[id](k, c), t = cardTitle(c);
  if (typeof m === 'string') return m;
  return `<section class="mini" data-card="${id}" aria-label="${esc(t)}"><button class="hit" data-act="card-open" data-arg="${id}" aria-label="Открыть: ${esc(t)}"></button><header>${ic(c.icon)}<h2>${c.short || t}</h2>${m.right || ''}</header>${m.body || `<div class="mm"><div><b class="mv">${m.main}</b><p>${m.sub}</p></div>${m.go}</div>${m.v == null ? '' : bar(m.v, t)}`}</section>`;
}

/* Месяц: чем насыщеннее клетка, тем больше сделано за день */
function monthGrid(cur) {
  const [Y, M] = ui.month.split('-').map(Number), first = `${Y}-${pad(M)}-01`, cnt = new Date(Y, M, 0).getDate(), t = today();
  return `<div class="month">${WD.map(d => `<h3>${d}</h3>`).join('')}${'<span></span>'.repeat(dow(first))}${Array.from({ length: cnt }, (_, i) => { const k = addDays(first, i), v = k > t || !S.days[k] ? 0 : Math.round(score(k) * 100); return `<button class="${v > 40 ? 'dark' : ''} ${k > t ? 'later' : ''} ${k === (cur || t) ? 'cur' : ''}" style="--v:${v}" data-act="open-day" data-arg="${k}" aria-label="${human(k)}: ${v}%">${i + 1}</button>`; }).join('')}</div>`;
}
const monthName = () => { const [Y, M] = ui.month.split('-').map(Number); return `${MONTH[M - 1]} ${Y}`; };
const monthNav = () => `<span class="row" style="gap:0;margin:-8px -8px -8px 0"><button class="icon plain" data-act="month" data-arg="-1" aria-label="Прошлый месяц">${ic('left')}</button><button class="icon plain" data-act="month" data-arg="1" aria-label="Следующий месяц">${ic('right')}</button></span>`;

/* Раздел «Задачи» */
function tasksPage() {
  const t = today(), T = S.tasks, once = T.filter(x => !x.repeat && x.date && !x.done), groups = [
    ['Просрочено', overdue(), x => `<span class="tag">${human(x.date)}</span>`],
    ['Сегодня', tasksOn(t).filter(x => !isDone(x, t))], ['Завтра', once.filter(x => x.date === addDays(t, 1)).sort(byTime)],
    ['Позже', once.filter(x => x.date > addDays(t, 1)).sort((a, b) => a.date < b.date ? -1 : 1), x => relDay(x.date)],
    ['Без даты', T.filter(x => !x.date && !x.done)],
    ['Повторяются', T.filter(x => x.repeat), x => REPEAT[x.repeat] + (x.repeat === 'week' ? ', ' + WD[dow(x.date)] : '')],
    ['Сделано', T.filter(x => !x.repeat && x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 30)]].filter(g => g[1].length);
  return `<div class="head"><div><h1>Задачи</h1><p>${T.length ? 'Все дела в одном месте' : 'Здесь будут все твои дела'}</p></div>${btn('task-edit', '', 'Новая', 'main', 'plus')}</div><div class="statcols">${groups.map(([n, l, sub]) => `<section class="card" data-id="g-${n}"><header><h2>${n}</h2><span class="muted">${l.length}</span></header><div class="list">${l.map(x => taskRow(x, t, { noTime: !x.time, sub: sub && sub(x) })).join('')}</div></section>`).join('') || `<section class="card" data-id="g-empty"><p class="empty">Добавь первую задачу: с датой, временем или повтором.</p></section>`}</div>`;
}
const REPEAT = { '': 'Не повторять', day: 'Каждый день', work: 'По будням', week: 'Раз в неделю' };

/* Раздел «Итоги» */
function statsPage() {
  const n = ui.range, keys = lastDays(n), box = (id, t, body, r = '') => `<section class="card" data-id="s-${id}"><header><h2>${t}</h2>${r.startsWith('<') ? r : `<span class="muted">${r}</span>`}</header>${body}</section>`;
  const sl = keys.map(k => day(k).sleep), rec = sl.filter(Boolean), w = keys.map(waterOn), fc = keys.map(k => sum((day(k).focus || []).map(f => f.min)));
  const y0 = 18 * 60, pos = t => ((mins(t) - y0 + 1440) % 1440) / 14.4, pb = pos(S.set.bed), pw = sleepLen(S.set) / 14.4;
  const regime = `<div class="regime"><div class="y" aria-hidden="true">${[18, 0, 6, 12].map((h, i) => `<span style="top:${i * 25 + (i ? 0 : 3)}%">${pad(h)}:00</span>`).join('')}</div><div><div class="plot"><div class="band" style="top:${pb}%;height:${Math.min(pw, 100 - pb)}%"></div>${keys.map((k, i) => { const s = sl[i], tip = `${relDay(k)}: ${s ? `${s.bed}–${s.wake}, ${dur(sleepLen(s))}` : 'нет записи'}`, a = s && pos(s.bed); return `<button data-tip="${esc(tip)}" aria-label="${esc(tip)}">${s ? `<i style="top:${a}%;height:${Math.min(sleepLen(s) / 14.4, 100 - a)}%"></i>` : ''}</button>`; }).join('')}</div>${axis(keys)}</div></div>`;
  const t = today();
  const best = [...habits()].map(h => [h, keys.filter(k => tdone(h, k)).length, streak(h)]).sort((a, b) => b[1] - a[1]);
  const was = lastDays(n, addDays(keys[0], -1)), wake = v => v.filter(Boolean);
  const cmp = (now, old, show) => now == null || old == null || Math.abs(now - old) < 1e-9 ? '' : `<small class="muted">до этого ${show(old)}</small>`;
  const kp = (name, f, show, per) => { const g = ks => { const a = wake(ks.map(f)); return a.length ? sum(a) / (per ? n : a.length) : null; }, x = g(keys); return `<div><span class="muted">${name}</span><b class="big" style="display:block">${x == null ? '–' : show(x)}</b>${cmp(x, g(was), show)}</div>`; };
  const links = moodLinks(), notes = Object.keys(S.days).filter(k => S.days[k].note?.trim()).sort().reverse().slice(0, 12), yr = dparse(t).getFullYear();
  const year = `<svg class="yeargrid" viewBox="0 0 343 194" role="img" aria-label="Настроение за год по дням">${Array.from({ length: 12 }, (_, m) => `<text x="0" y="${m * 16.300 + 10.500}">${MONTH[m].slice(0, 3).toLowerCase()}</text>` + Array.from({ length: new Date(yr, m + 1, 0).getDate() }, (_, i) => { const md = day(`${yr}-${pad(m + 1)}-${pad(i + 1)}`).mood; return `<rect x="${(29 + i * 10.150).toFixed(1)}" y="${(m * 16.300).toFixed(1)}" width="8.600" height="13" rx="2.600" fill="${md ? FACE[md - 1][0] : 'var(--track)'}"/>`; }).join('')).join('')}</svg><div class="row wrap" style="margin-top:10px;gap:4px 12px">${FACE.map((f, i) => `<span class="row muted" style="gap:5px">${face(i, 'sm')}${f[2]}</span>`).join('')}</div>`;
  return `<div class="head"><div><h1>Итоги</h1><p>${human(keys[0])} – ${human(keys.at(-1))}</p></div><div class="seg">${[7, 30].map(x => `<button data-act="range" data-arg="${x}" aria-pressed="${x === n}">${x} дней</button>`).join('')}</div></div><div class="statcols">
    ${box('kpi', 'В среднем за день', `<div class="kpis">${kp('Сон', k => day(k).sleep && sleepLen(day(k).sleep), dur)}${kp('Вода', waterOn, v => litres(Math.round(v / 10) * 10) + ' л')}${kp('Фокус', k => sum((day(k).focus || []).map(f => f.min)), dur, 1)}${kp('Настроение', k => day(k).mood, v => fmt(Math.round(v * 10) / 10))}</div>`)}
    ${box('sleep', 'Режим сна', (rec.length ? regime : `<p class="empty">Отметь хотя бы одну ночь, и здесь будет видно, как выравнивается график.</p>`) + `<p class="muted" style="margin-top:10px">Полоса показывает план ${esc(S.set.bed)}–${esc(S.set.wake)}. ${sleepTip()}</p>`)}
    ${box('month', monthName(), monthGrid(), monthNav())}
    ${box('links', 'Что поднимает настроение', links.length ? `<div class="list">${links.map(l => `<div class="item"><span class="txt"><span>${esc(l.name)}</span><small>в такие дни ${fmt(Math.round(l.yes * 10) / 10)}, в остальные ${fmt(Math.round(l.no * 10) / 10)}</small></span><b class="big" style="font-size:20px">${l.yes > l.no ? '+' : '–'}${fmt(Math.round(Math.abs(l.yes - l.no) * 10) / 10)}</b></div>`).join('')}</div><p class="muted" style="margin-top:8px">Это совпадения за 90 дней, а не доказанная причина.</p>` : `<p class="empty">Отмечай настроение в «Итогах дня». Примерно через неделю здесь появится, какие привычки совпадают с хорошими днями.</p>`)}
    ${box('year', 'Настроение за ' + yr, year)}
    ${box('water', 'Вода', bars(keys, w.map(v => v || null), { goal: S.set.water, show: v => litres(v) + ' л', color: COLORS.sky }))}
    ${best.length ? box('hab', 'Привычки', `<p class="muted">Сила растёт с каждым повтором, а от одного пропуска падает лишь немного.</p>` + best.map(([h, c, st]) => `<div style="padding:8px 0"><div class="between" style="margin-bottom:7px"><span>${esc(h.name)}</span><span class="muted">${c} из ${n}${st > 1 ? `, подряд ${st}` : ''}</span></div>${bar(strength(h), 'Сила привычки ' + h.name)}<small class="muted" style="display:block;margin-top:5px">сила ${Math.round(strength(h) * 100)}%</small></div>`).join('')) : ''}
    ${sum(fc) ? box('focus', 'Фокус', bars(keys, fc.map(v => v || null), { show: dur, color: COLORS.sand }), dur(sum(fc))) : ''}
    ${gauges().filter(g => keys.some(k => tval(g, k) != null)).map(g => box('t' + esc(g.id), esc(g.name), trackerChart(g, keys))).join('')}
    ${notes.length ? box('notes', 'Дневник', `<div class="list">${notes.map(k => `<div class="item" data-id="${k}"><button class="txt" data-act="open-day" data-arg="${k}"><small>${relDay(k)}</small><span>${esc(S.days[k].note)}</span></button>${day(k).mood ? face(day(k).mood - 1) : ''}</div>`).join('')}</div>`) : ''}</div>`;
}
const tshow = g => v => g.type === 'time' ? dur(v) : g.type === 'rating' ? fmt(v) + ' из 5' : (fmt(v) + ' ' + (g.unit || '')).trim();
const trackerChart = (g, keys) => {
  const v = keys.map(k => tval(g, k) ?? null);
  return g.type === 'number' ? (spark(keys.map((k, i) => [k, v[i]]).filter(p => p[1] != null), x => esc(tshow(g)(x))) || `<p class="muted">График появится после второй записи.</p>`)
    : bars(keys, v, { goal: g.type === 'rating' ? 0 : g.goal, show: tshow(g), color: COLORS[g.color] });
};

/* Раздел «Настройка» */
/* Плашка «Память»: сколько места занято всего и из чего это складывается. Числа в ui.mem готовит weigh() */
const ROOM = 5 * 1048576;   // столько iPhone отводит сайту под записи; буква занимает 2 байта
const bytes = n => n < 1048576 ? `${n ? Math.max(1, Math.round(n / 1024)) : 0} КБ` : `${fmt(Math.round(n / 104857.6) / 10)} МБ`;
const recordSize = () => { try { return 2 * [KEY, KEY + '-broken'].reduce((n, k) => n + (localStorage.getItem(k) || '').length, 0); } catch (e) { return 0; } };
function memCard() {
  const m = ui.mem, rec = recordSize(), share = rec / ROOM * 100;
  const part = [[`Приложение${m?.version ? ', версия ' + m.version : ''}`, 'var(--faint)', m?.app], ['Записи', 'var(--p1)', rec], [`Запасные копии${m?.days ? `, ${m.days} ${plural(m.days, 'день', 'дня', 'дней')}` : ''}`, 'var(--p3)', m?.copies]];
  const list = part.map(([n, c, v]) => `<div><i style="--c:${c}"></i>${n}<b>${v == null ? '…' : bytes(v)}</b></div>`).join('');
  return `<section class="card" data-id="c-mem"><header><h2>Память</h2><span class="muted">на этом устройстве</span></header>${dots(m ? bytes(m.app + rec + m.copies) : '…')}
    <div class="stack" aria-hidden="true">${part.map(([, c, v]) => v ? `<i style="--c:${c};--n:${v}"></i>` : '').join('')}</div><div class="legend">${list}</div>
    <p class="muted" style="margin-top:12px">Под записи отведено 5 МБ, занято ${share < 1 ? 'меньше 1' : Math.round(share)}%.</p><div class="btns">${btn('copies', '', 'Запасные копии', '', 'calendar')}</div></section>`;
}

function setupPage() {
  const have = new Set(S.trackers.map(t => t.name)), pre = PRESETS.map((p, i) => [p, i]).filter(([p]) => !have.has(p.name));
  const line = (label, act, val) => `<div class="set"><span class="grow">${label}</span>${btn(act, '', val)}</div>`;
  return `<div class="head"><div><h1>Настройка</h1><p>Собери день под себя</p></div></div><div class="statcols">
    <section class="card" data-id="c-style"><header><h2>Стиль</h2></header><div class="styles">${STYLES.map(([id, n, d]) => `<button class="sw" data-id="st-${id}" data-style="${id}" data-act="style" data-arg="${id}" aria-pressed="${S.set.style === id}" aria-label="Стиль ${n}: ${d}"><span class="t">${n}${S.set.style === id ? ic('check') : ''}</span><span class="pc"><span class="row">${orb('drop', 'sky')}Вода</span>${dots('1,25 л')}${bar(.62)}</span><small>${d}</small></button>`).join('')}</div>
      <div class="sub"><div class="between" style="align-items:center"><span>Главный экран на телефоне</span></div><div class="seg" role="group" aria-label="Главный экран на телефоне">${[['compact', 'Компактный'], ['full', 'Подробный']].map(([id, n]) => `<button data-act="view" data-arg="${id}" aria-pressed="${(S.set.view === 'full' ? 'full' : 'compact') === id}">${n}</button>`).join('')}</div></div></section>
    <section class="card" data-id="c-tr"><header><h2>Мои трекеры</h2><span class="muted">${S.trackers.length}</span></header>${S.trackers.map((t, i) => `<div class="set" data-id="${esc(t.id)}">${orb(t.icon, t.color)}<button class="grow" style="text-align:left;min-height:44px" data-act="tracker-edit" data-arg="${esc(t.id)}">${esc(t.name)}<small class="muted" style="display:block">${TYPES[t.type]}</small></button><button class="icon plain" data-act="tracker-up" data-arg="${i}" aria-label="Выше: ${esc(t.name)}" ${i ? '' : 'disabled'}>${ic('up')}</button></div>`).join('')}<div class="btns">${btn('tracker-new', '', 'Создать свой', 'main', 'plus')}</div></section>
    ${pre.length ? `<section class="card" data-id="c-pre"><header><h2>Готовые трекеры</h2></header><div class="presets">${pre.map(([p, i]) => `<button data-id="p${i}" data-act="tracker-preset" data-arg="${i}">${orb(p.icon, p.color)}<span>${p.name}</span></button>`).join('')}</div></section>` : ''}
    <section class="card" data-id="c-goal"><header><h2>Цели</h2></header>${line('Вода в день', 'water-goal', litres(S.set.water) + ' л')}${line('План сна', 'sleep-goal', esc(S.set.bed + '–' + S.set.wake))}${line('Новый день начинается', 'day-start', pad(S.set.dayStart) + ':00')}<p class="muted" style="margin-top:8px">Если ложишься после полуночи, отметки до ${pad(S.set.dayStart)}:00 попадут в прошедший день.</p></section>
    <section class="card" data-id="c-blocks"><header><h2>Блоки на главном</h2></header>${S.order.map((id, i) => { const c = CARDS.find(x => x.id === id), on = !S.hidden[id]; return `<div class="set ${on ? '' : 'off'}" data-id="b-${id}">${ic(c.icon)}<span class="grow">${cardTitle(c)}</span><button class="icon plain" data-act="block-move" data-arg="${id}|-1" aria-label="Выше: ${c.name}" ${i ? '' : 'disabled'}>${ic('up')}</button><button class="icon plain" data-act="block-move" data-arg="${id}|1" aria-label="Ниже: ${c.name}" ${i < S.order.length - 1 ? '' : 'disabled'}>${ic('down')}</button><button class="switch" role="switch" aria-checked="${on}" data-act="block-toggle" data-arg="${id}" aria-label="Показывать: ${c.name}"></button></div>`; }).join('')}</section>
    ${memCard()}
    <section class="card" data-id="c-data"><header><h2>Мои данные</h2></header><p class="muted">Записи хранятся только на этом устройстве. Запасные копии за последние 7 дней приложение делает само, но вместе с иконкой удалятся и они. Раз в неделю сохраняй копию в «Файлы»: с ней можно и перейти на другой телефон.</p><p class="muted" style="margin-top:6px">${S.backupAt ? 'Последняя копия в «Файлах»: ' + relDay(S.backupAt).toLowerCase() : 'В «Файлы» копию ещё не сохраняли'}</p><div class="btns">${btn('export', '', 'Сохранить копию', '', 'save')}${btn('import', '', 'Загрузить', '', 'open')}</div><div class="btns">${btn('reset', '', 'Стереть всё', 'ghost bad', 'trash')}</div><input id="file" type="file" accept="application/json,.json" data-change="import-file" hidden></section></div>`;
}
const TYPES = { check: 'Привычка: да или нет', count: 'Счётчик', time: 'Время', rating: 'Оценка от 1 до 5', number: 'Число с графиком', quit: 'Бросаю: дни без срыва' };
