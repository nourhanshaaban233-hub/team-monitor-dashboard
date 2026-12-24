/* Shared helpers: dates, period, metrics, formatting and small chart pieces */
window.TM = (function () {
  const MIN_H = 4, CAP_H = 8, LONG_H = 12, LATE_D = 2, MONITOR_FROM = '2026-10-04', WORK = [0, 1, 2, 3, 4], LEAVE = 'Leave Permission';
  const pd = (s) => new Date(s + 'T00:00:00Z');
  const fd = (d) => d.toISOString().slice(0, 10);
  const add = (s, n) => { const d = pd(s); d.setUTCDate(d.getUTCDate() + n); return fd(d); };
  const dow = (s) => pd(s).getUTCDay();
  const isWork = (s) => WORK.includes(dow(s));
  const offSet = (pp) => new Set([].concat((pp && pp.days_off) || []).flatMap((v) => String(v).split(/[,;\s]+/)).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)));   /* a person's days off (full-day leave in the sprint capacity) */
  const span = (a, b) => { const o = []; if (!a || !b) return o; for (let s = a; s <= b; s = add(s, 1)) o.push(s); return o; };
  const today = () => { if (window.DEMO_TODAY) return window.DEMO_TODAY; const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  const fmtDay = d3.utcFormat('%a %-d %b'), fmtShort = d3.utcFormat('%-d %b'), fmtMonth = d3.utcFormat('%B %Y');
  const r1 = (v) => (v == null || isNaN(v)) ? null : Math.round(v * 10) / 10;
  const pct = (a, b) => b ? Math.round(100 * a / b) : null;
  const f1 = d3.format(',.1~f'), f0 = d3.format(',d');

  function range(p, sprints) {
    const t = today(); const last = p.today ? t : add(t, -1);
    const sp = (sprints || []).slice().sort((a, b) => a.start < b.start ? -1 : 1);
    const cur = sp.find((x) => x.start <= t && t <= x.end) || sp.filter((x) => x.start <= t).pop();
    const wk = (s) => add(s, -dow(s));
    let from, to, label;
    switch (p.period || 'this-sprint') {
      case 'this-week': from = wk(t); to = add(from, 4); label = 'this week'; break;
      case 'last-week': from = add(wk(t), -7); to = add(from, 4); label = 'last week'; break;
      case 'this-month': from = t.slice(0, 8) + '01'; to = fd(new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7), 0))); label = fmtMonth(pd(from)); break;
      case 'last-month': { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 2, 1)); from = fd(d); to = fd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))); label = fmtMonth(d); break; }
      case 'last-sprint': { const s = sp[sp.indexOf(cur) - 1] || cur; from = s ? s.start : wk(t); to = s ? s.end : add(from, 4); label = s ? s.sprint : 'last sprint'; break; }
      case 'last-30': from = add(last, -29); to = last; label = 'the last 30 days'; break;
      case 'monitoring': from = MONITOR_FROM; to = last; label = 'the period since monitoring started'; break;
      case 'custom': from = p.from || add(last, -6); to = p.to || last; label = 'the chosen period'; break;
      default: from = cur ? cur.start : wk(t); to = cur ? cur.end : add(from, 4); label = cur ? cur.sprint : 'this week';
    }
    if (to < from) { const x = from; from = to; to = x; }
    const end = to < last ? to : last;
    const len = span(from, to).length, elapsed = end >= from ? span(from, end).length : 0;
    /* previous period: the sprint before for sprint views, else the same number of days just before; compared over the same number of elapsed days */
    let prevFrom = add(from, -len), prevTo = add(from, -1);
    const ps = sp.filter((x) => x.end < from).pop();
    if ((p.period || 'this-sprint').indexOf('sprint') >= 0 && ps) { prevFrom = ps.start; prevTo = ps.end; }
    const prevEnd = elapsed ? (add(prevFrom, elapsed - 1) < prevTo ? add(prevFrom, elapsed - 1) : prevTo) : add(prevFrom, -1);
    return { from, to, end, last, label, prevFrom, prevTo, prevEnd };
  }
  const inScope = (people, p) => people.filter((x) => (!p.group || x.group === p.group) && (!p.person || x.person === p.person));
  const sprintOf = (sprints, date) => { const s = (sprints || []).find((x) => x.start <= date && date <= x.end); return s ? s.sprint : null; };
  const isOverdue = (t, now) => t.due && t.due < now && t.due >= '2026-07-01' && t.state !== 'Done' && t.state !== 'Removed';
  /* quarters: key "2026-Q4" */
  function quarter(key) {
    const k = key || (today().slice(0, 4) + '-Q' + (Math.floor((+today().slice(5, 7) - 1) / 3) + 1));
    const y = +k.slice(0, 4), q = +k.slice(-1), m0 = (q - 1) * 3;
    const from = fd(new Date(Date.UTC(y, m0, 1))), to = fd(new Date(Date.UTC(y, m0 + 3, 0)));
    const prevKey = q === 1 ? (y - 1) + '-Q4' : y + '-Q' + (q - 1);
    const months = [0, 1, 2].map((i) => fd(new Date(Date.UTC(y, m0 + i, 1))).slice(0, 7));
    return { key: k, from, to, label: 'Q' + q + ' ' + y, prevKey, months };
  }
  /* task status filter used by the Work and Tasks views */
  function taskGaps(t, sprints) { const s = sprintOf(sprints, t.due); return [!t.has_description && 'no description', !t.has_estimate && 'no estimate', !t.has_activity && 'no activity', !t.has_milestone && 'no milestone', s && t.sprint !== s && 'in ' + t.sprint].filter(Boolean); }
  function taskMatch(t, status, sprints, now) {
    switch (status || '') {
      case '': return true;
      case 'open': return t.state !== 'Done';
      case 'delayed': return isOverdue(t, now);
      case 'due-soon': return t.state !== 'Done' && t.due >= now && t.due <= add(now, 7);
      case 'todo': return ['To Do', 'New', 'Committed'].includes(t.state);
      case 'gaps': return taskGaps(t, sprints).length > 0;
      case 'no-hours': return t.state === 'Done' && !(+t.completed > 0);
      default: return t.state === status;
    }
  }
  const STATUS_LABEL = { '': 'All tasks', open: 'Open tasks', delayed: 'Delayed tasks (open, past due)', 'due-soon': 'Open tasks due in the next 7 days', Done: 'Done tasks', 'In Progress': 'In Progress tasks', todo: 'To Do / New tasks', gaps: 'Tasks with data gaps', 'no-hours': 'Done tasks with no hours logged' };

  function metrics(hours, tasks, logging, people, sprints, p, r) {
    const ppl = inScope(people, p); const names = new Set(ppl.map((x) => x.person)); const now = today();
    const days = r.end >= r.from ? span(r.from, r.end) : [];
    const wdaysAll = days.filter(isWork), mdaysAll = wdaysAll.filter((d) => d >= MONITOR_FROM);
    const H = hours.filter((h) => names.has(h.person) && h.date >= r.from && h.date <= r.end);
    const L = logging.filter((l) => names.has(l.person) && l.saved_date >= r.from && l.saved_date <= r.end);
    const T = tasks.filter((t) => names.has(t.person) && t.due && t.due >= r.from && t.due <= r.to);
    return ppl.map((pp) => {
      const off = offSet(pp); const wdays = wdaysAll.filter((d) => !off.has(d)), mdays = mdaysAll.filter((d) => !off.has(d)), offDays = wdaysAll.length - wdays.length;   /* days off (sprint capacity) are not working days */
      const mine = H.filter((h) => h.person === pp.person);
      const byDay = d3.rollup(mine, (v) => d3.sum(v, (x) => +x.hours), (x) => x.date);
      const hrs = d3.sum(mine, (x) => +x.hours);
      const workH = d3.sum(mine.filter((x) => isWork(x.date) && !off.has(x.date)), (x) => +x.hours), offH = hrs - workH;   /* baseline counts Sun-Thu only; Fri-Sat are days off */
      const below = mdays.filter((d) => (byDay.get(d) || 0) < MIN_H).length;
      const long = days.filter((d) => (byDay.get(d) || 0) > LONG_H).length;
      const meet = d3.sum(mine.filter((h) => h.activity === 'Meeting'), (x) => +x.hours);
      const leave = d3.sum(mine.filter((h) => h.activity === LEAVE), (x) => +x.hours);
      const lg = L.filter((l) => l.person === pp.person);
      const pos = lg.filter((l) => l.kind !== 'correction' && +l.hours > 0);
      const posH = d3.sum(pos, (x) => +x.hours), lateH = d3.sum(pos.filter((x) => x.delay_days > LATE_D), (x) => +x.hours);
      const tk = T.filter((t) => t.person === pp.person); const n = tk.length;
      const miss = {
        description: tk.filter((t) => !t.has_description).length, estimate: tk.filter((t) => !t.has_estimate).length,
        activity: tk.filter((t) => !t.has_activity).length, milestone: tk.filter((t) => !t.has_milestone).length,
        sprint: tk.filter((t) => { const s = sprintOf(sprints, t.due); return s && t.sprint !== s; }).length };
      const missed = d3.sum(Object.values(miss));
      const rated = tk.filter((x) => x.qow != null && x.qow !== '');   /* Quality Of Work (0-10) set on the task in Azure */
      const corrections = lg.filter((l) => l.kind === 'correction').length, future = lg.filter((l) => l.kind === 'future-dated').length;
      const onTime = posH ? Math.round(100 * (posH - lateH) / posH) : null;
      const quality = n ? Math.round(100 - 100 * missed / (5 * n)) : null;
      const overdue = tasks.filter((t) => t.person === pp.person && isOverdue(t, now)).length;
      const gapNames = { description: 'no description', estimate: 'no estimate', activity: 'no activity', milestone: 'no milestone', sprint: 'in another sprint' };
      const gaps = Object.keys(miss).filter((k) => miss[k]).map((k) => miss[k] + ' ' + gapNames[k]).join(', ');
      let status, level;
      if (!wdays.length) { status = 'No working day yet'; level = 'none'; }
      else if (below) { status = below + ' day' + (below > 1 ? 's' : '') + ' below 4 h'; level = 'bad'; }
      else if (corrections || future || (onTime != null && onTime < 80)) { status = 'Check logging'; level = 'warn'; }
      else if ((quality != null && quality < 80) || overdue) { status = overdue ? overdue + ' overdue task' + (overdue > 1 ? 's' : '') : 'Task data gaps'; level = 'warn'; }
      else { status = 'On track'; level = 'ok'; }
      const last = lg.map((l) => l.saved_at).sort().pop() || null;
      return {
        person: pp.person, group: pp.group, level: pp.level, work_days: wdays.length, measured_days: mdays.length, days_off: offDays,
        hours: r1(hrs), workday_hours: r1(workH), off_hours: r1(offH), avg_day: wdays.length ? r1(workH / wdays.length) : null,
        capacity: CAP_H * wdays.length, capacity_pct: pct(workH, CAP_H * wdays.length), variance: r1(workH - CAP_H * wdays.length), days_below: below, long_days: long, compliance_pct: pct(mdays.length - below, mdays.length),
        leave_hours: r1(leave), meeting_pct: pct(meet, hrs), entries: lg.length, via_skill_pct: pct(lg.filter((l) => l.via_skill).length, lg.length),
        on_time_pct: onTime, logged_hours: r1(posH), late_hours: r1(lateH), avg_delay: pos.some((x) => x.kind === 'logged') ? r1(d3.mean(pos.filter((x) => x.kind === 'logged'), (x) => Math.max(0, x.delay_days))) : null,
        corrections, future_dated: future, last_logged: last ? last.replace('T', ' ') : null,
        tasks_planned: n, tasks_done: tk.filter((t) => t.state === 'Done').length, done_pct: pct(tk.filter((t) => t.state === 'Done').length, n), overdue,
        estimate: r1(d3.sum(tk, (t) => +t.estimate)), completed: r1(d3.sum(tk, (t) => +t.completed)), remaining: r1(d3.sum(tk.filter((t) => t.state !== 'Done'), (t) => +t.remaining)),
        checks_missed: missed, quality_pct: quality,
        qow_avg: rated.length ? r1(d3.mean(rated, (x) => +x.qow)) : null, qow_rated: rated.length, qow_sum: d3.sum(rated, (x) => +x.qow), qow_low: rated.filter((x) => +x.qow < 6).length,
        q_description: pct(n - miss.description, n), q_estimate: pct(n - miss.estimate, n), q_activity: pct(n - miss.activity, n),
        q_milestone: pct(n - miss.milestone, n), q_sprint: pct(n - miss.sprint, n), gaps: gaps || null, status, status_level: level };
    });
  }
  function totals(rows) {
    const s = (k) => d3.sum(rows, (x) => +x[k] || 0);
    const pdays = s('measured_days'), below = s('days_below'), planned = s('tasks_planned'), logged = s('logged_hours');
    return { people: rows.length, hours: Math.round(s('hours') * 10) / 10, workday_hours: Math.round(s('workday_hours') * 10) / 10, off_hours: Math.round(s('off_hours') * 10) / 10,
      capacity: s('capacity'), capacity_pct: pct(s('workday_hours'), s('capacity')), variance: Math.round((s('workday_hours') - s('capacity')) * 10) / 10,
      person_days: pdays, days_below: below, people_below: rows.filter((x) => x.days_below > 0).length, compliance_pct: pct(pdays - below, pdays),
      on_time_pct: logged ? Math.round(100 * (logged - s('late_hours')) / logged) : null, overdue: s('overdue'), leave_hours: Math.round(s('leave_hours') * 10) / 10,
      qow_avg: s('qow_rated') ? Math.round(10 * s('qow_sum') / s('qow_rated')) / 10 : null, qow_rated: s('qow_rated'), qow_coverage: pct(s('qow_rated'), planned),
      tasks_planned: planned, tasks_done: s('tasks_done'), done_pct: pct(s('tasks_done'), planned), quality_pct: planned ? Math.round(100 - 100 * s('checks_missed') / (5 * planned)) : null };
  }

  /* text fitting: short names on narrow screens, ellipsis to the room available */
  function textWidth(list, px) { const c = textWidth.c || (textWidth.c = document.createElement('canvas').getContext('2d')); c.font = (px || 12) + 'px sans-serif'; return d3.max(list, (s) => c.measureText(String(s)).width) || 0; }
  function fit(s, room, px) { s = String(s == null ? '' : s); if (textWidth([s], px) <= room) return s; let lo = 0, hi = s.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (textWidth([s.slice(0, m) + '…'], px) <= room) lo = m; else hi = m - 1; } return lo ? s.slice(0, lo) + '…' : ''; }
  const shortName = (n) => String(n).split(' ').slice(0, 2).join(' ');
  const nameFor = (n, W) => W < 620 ? shortName(n) : n;

  function tip(el) {
    const t = document.createElement('div'); t.className = 'tm-tip'; t.hidden = true; el.appendChild(t);
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map((l) => { const d = document.createElement('div'); d.textContent = l; return d; }));
        t.hidden = false; const b = el.getBoundingClientRect(); const w = t.offsetWidth, h = t.offsetHeight;
        let x = ev.clientX - b.left + el.scrollLeft + 12, y = ev.clientY - b.top + 12;
        if (x + w > el.scrollLeft + b.width) x = Math.max(el.scrollLeft, ev.clientX - b.left + el.scrollLeft - w - 12);
        if (y + h > b.height) y = Math.max(0, ev.clientY - b.top - h - 12);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; } };
  }
  function waitOrFail(el, d, what) {
    if (d.status === 'ok') { el.classList.remove('dash-skeleton'); return true; }
    el.classList.toggle('dash-skeleton', d.status === 'loading');
    el.replaceChildren();
    if (d.status === 'error') { const p = document.createElement('div'); p.className = 'tm-empty'; p.textContent = 'Could not load ' + what + '.'; el.appendChild(p); }
    else if (el.tagName !== 'TBODY' && el.tagName !== 'SELECT' && !el.classList.contains('tm-legend')) el.textContent = '—';
    return false;
  }
  function empty(el, msg) { el.replaceChildren(); const p = document.createElement('div'); p.className = 'tm-empty'; p.textContent = msg; el.appendChild(p); }
  function legend(el, items) { el.replaceChildren(...items.map((it) => { const s = document.createElement('span'); const i = document.createElement('i'); i.style.background = it.color; s.append(i, document.createTextNode(it.label)); return s; })); }
  function labelCol(W, labels) { return Math.max(60, Math.min(W * 0.38, 230, textWidth(labels) + 14)); }
  /* horizontal bars: rows [{label, value, valueLabel, color, tip:[...]}] */
  function hbars(el, rows, o) {
    el.replaceChildren(); if (!rows.length) return empty(el, o.emptyMsg || 'Nothing in this period.');
    const W = el.clientWidth || 600, bh = 18, gap = 12;
    rows = rows.map((r) => Object.assign({}, r, { label: nameFor(r.label, W) }));
    const lw = labelCol(W, rows.map((r) => r.label)), vw = Math.min(90, textWidth(rows.map((r) => r.valueLabel || '')) + 12);
    const H = rows.length * (bh + gap) + 30, x0 = lw, x1 = Math.max(x0 + 40, W - vw);
    const max = o.max != null ? o.max : (d3.max(rows, (r) => r.value) || 1) * 1.02;
    const x = d3.scaleLinear().domain([0, max]).range([x0, x1]);
    const svg = d3.select(el).append('svg').attr('class', 'tm-hb').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(0,${H - 24})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((x1 - x0) / 80))).tickSize(-(H - 24)).tickFormat(o.tickFmt || d3.format('~s')));
    const t = tip(el);
    const g = svg.selectAll('g.row').data(rows).join('g').attr('class', 'row').attr('transform', (d, i) => `translate(0,${i * (bh + gap)})`);
    g.append('text').attr('class', 'tm-axis-label').attr('x', x0 - 8).attr('y', bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => fit(d.label, x0 - 12));
    g.append('rect').attr('class', 'tm-track').attr('x', x0).attr('y', 0).attr('height', bh).attr('rx', bh / 2).attr('width', Math.max(0, x1 - x0));
    g.append('rect').attr('class', 'tm-bar').attr('x', x0).attr('y', 0).attr('height', bh).attr('rx', bh / 2).attr('width', (d) => Math.max(0, x(Math.min(d.value || 0, max)) - x0)).style('fill', (d) => d.color)
      .on('mousemove', (ev, d) => t.show(ev, d.tip)).on('mouseleave', () => t.hide());
    g.append('text').attr('class', 'tm-axis-label').attr('x', (d) => x(Math.min(d.value || 0, max)) + 6).attr('y', bh / 2).attr('dy', '0.35em').text((d) => d.valueLabel);
    (o.refs || []).forEach((rf) => {
      svg.append('line').attr('class', 'tm-ref').attr('x1', x(rf.v)).attr('x2', x(rf.v)).attr('y1', -4).attr('y2', H - 24);
      svg.append('text').attr('class', 'tm-ref-label').attr('x', x(rf.v)).attr('y', H - 27).attr('text-anchor', 'middle').text(rf.label);
    });
  }
  /* stacked horizontal bars: rows [{label, parts:[{key, value}]}], keys [{key, color}] */
  function hstack(el, rows, keys, o) {
    el.replaceChildren(); if (!rows.length) return empty(el, o.emptyMsg || 'Nothing in this period.');
    const W = el.clientWidth || 600, bh = 18, gap = 12;
    rows = rows.map((r) => Object.assign({}, r, { full: r.label, label: nameFor(r.label, W) }));
    const tot = (r) => d3.sum(r.parts, (p) => p.value);
    const lw = labelCol(W, rows.map((r) => r.label)), vw = o.share ? 8 : Math.min(80, textWidth(rows.map((r) => f1(tot(r)) + (o.unit || ''))) + 12);
    const H = rows.length * (bh + gap) + 30, x0 = lw, x1 = Math.max(x0 + 40, W - vw);
    const max = o.share ? 1 : (d3.max(rows, tot) || 1) * 1.02;
    const x = d3.scaleLinear().domain([0, max]).range([x0, x1]);
    const color = new Map(keys.map((k) => [k.key, k.color]));
    const svg = d3.select(el).append('svg').attr('class', 'tm-hb').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(0,${H - 24})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((x1 - x0) / 80))).tickSize(-(H - 24)).tickFormat(o.share ? d3.format('.0%') : d3.format('~s')));
    const t = tip(el);
    rows.forEach((r, i) => {
      const g = svg.append('g').attr('class', 'tm-row').attr('transform', `translate(0,${i * (bh + gap)})`); const T = tot(r) || 1; let acc = 0;
      g.append('rect').attr('class', 'tm-track').attr('x', x0).attr('y', 0).attr('height', bh).attr('rx', bh / 2).attr('width', Math.max(0, x1 - x0));
      const cid = 'tm-clip-' + (hstack.n = (hstack.n || 0) + 1);
      g.append('clipPath').attr('id', cid).append('rect').attr('x', x0).attr('y', 0).attr('height', bh).attr('rx', bh / 2).attr('width', Math.max(0, x(o.share ? 1 : tot(r)) - x0));
      const bars = g.append('g').attr('clip-path', `url(#${cid})`);
      g.append('text').attr('class', 'tm-axis-label').attr('x', x0 - 8).attr('y', bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(fit(r.label, x0 - 12));
      r.parts.forEach((p) => {
        if (!p.value) return;
        const v = o.share ? p.value / T : p.value; const a = acc; acc += v;
        bars.append('rect').attr('x', x(a)).attr('y', 0).attr('height', bh).attr('width', Math.max(0, x(acc) - x(a) - 1)).style('fill', color.get(p.key))
          .on('mousemove', (ev) => t.show(ev, [r.full, p.key + ': ' + f1(p.value) + (o.unit || '') + (o.share ? ' (' + d3.format('.0%')(p.value / T) + ')' : '')])).on('mouseleave', () => t.hide());
      });
      if (!o.share) g.append('text').attr('class', 'tm-axis-label').attr('x', x(acc) + 6).attr('y', bh / 2).attr('dy', '0.35em').text(f1(tot(r)) + (o.unit || ''));
    });
  }
  const band = (h) => h < MIN_H ? 'var(--tm-band-bad)' : h > LONG_H ? 'var(--tm-band-long)' : h < CAP_H ? 'var(--tm-band-warn)' : 'var(--tm-band-ok)';
  const levelColor = (l) => ({ ok: 'var(--color-ok)', warn: 'var(--color-warn)', bad: 'var(--color-bad)', none: 'var(--color-fg-muted)' })[l];
  const level = (v, good, warn) => v == null ? 'none' : v >= good ? 'ok' : v >= warn ? 'warn' : 'bad';
  function cell(tr, value, cls) { const td = document.createElement('td'); if (cls) td.className = cls; if (value instanceof Node) td.appendChild(value); else td.textContent = value == null ? '—' : value; tr.appendChild(td); return td; }
  function pill(label, lvl) { const s = document.createElement('span'); s.className = 'tm-pill ' + lvl; s.textContent = label; return s; }
  function dotted(text, lvl) { const s = document.createElement('span'); const i = document.createElement('span'); i.className = 'tm-dot'; i.style.background = levelColor(lvl); s.append(i, document.createTextNode(text)); return s; }
  function taskLink(id, title) {
    const a = document.createElement('a'); a.href = '#'; a.textContent = '#' + id + ' ' + (title || '');
    a.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); const n = document.getElementById('tm-toast'); n.textContent = 'In real use this opens task #' + id + ' in Azure DevOps.'; n.hidden = false; clearTimeout(taskLink.t); taskLink.t = setTimeout(() => { n.hidden = true; }, 3500); });
    return a;
  }
  function emptyRow(tb, n, msg) { const tr = document.createElement('tr'); const td = cell(tr, msg); td.colSpan = n; td.className = 'tm-empty'; tb.replaceChildren(tr); }
  return { MIN_H, CAP_H, LONG_H, LATE_D, MONITOR_FROM, LEAVE, pd, fd, add, dow, isWork, offSet, span, today, fmtDay, fmtShort, r1, pct, f1, f0, range, inScope, sprintOf, isOverdue, quarter, taskGaps, taskMatch, STATUS_LABEL, metrics, totals,
    textWidth, fit, shortName, nameFor, tip, waitOrFail, empty, legend, hbars, hstack, band, level, levelColor, cell, pill, dotted, taskLink, emptyRow };
})();

/* Worked-out values: every figure on the page comes from one of these, filtered by the period, group and person chosen above */
dash.calc('people_period', {
  title: 'People in the period', inputs: ['hours', 'tasks', 'logging', 'people', 'sprints'],
  description: 'One row per person in view: hours, days below 4 h, leave, logging timeliness, overdue and the tasks due in the chosen period.',
  fn: (hours, tasks, logging, people, sprints) => { const p = dash.params(); return TM.metrics(hours, tasks, logging, people, sprints, p, TM.range(p, sprints)); }
});
dash.calc('team_kpi', {
  title: 'Team totals and the previous period', inputs: ['hours', 'tasks', 'logging', 'people', 'sprints'],
  description: 'Totals for the people in view, with the same figures for the previous sprint or period over the same number of elapsed days.',
  fn: (hours, tasks, logging, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints);
    const cur = TM.totals(TM.metrics(hours, tasks, logging, people, sprints, p, r));
    const prev = TM.totals(TM.metrics(hours, tasks, logging, people, sprints, p, { from: r.prevFrom, to: r.prevTo, end: r.prevEnd }));
    const row = { ...cur, label: r.label, from: r.from, to: r.to, end: r.end, prev_from: r.prevFrom, prev_to: r.prevTo, prev_end: r.prevEnd };
    Object.keys(prev).forEach((k) => { row[k + '_prev'] = prev[k]; });
    return [row];
  }
});
dash.calc('day_person', {
  title: 'Hours per person and day', inputs: ['hours', 'people', 'sprints'],
  description: 'Hours logged by each person in view on each working day of the period (and any weekend day with hours).',
  fn: (hours, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const ppl = TM.inScope(people, p);
    const by = d3.rollup(hours.filter((h) => h.date >= r.from && h.date <= r.end), (v) => d3.sum(v, (x) => +x.hours), (x) => x.person, (x) => x.date);
    const days = (r.end >= r.from ? TM.span(r.from, r.end) : []).filter((d) => TM.isWork(d) || ppl.some((pp) => (by.get(pp.person) || new Map()).get(d)));
    const out = [];
    days.forEach((d) => ppl.forEach((pp) => out.push({ key: d + '|' + pp.person, date: d, person: pp.person, group: pp.group, hours: TM.r1((by.get(pp.person) || new Map()).get(d) || 0), working_day: TM.isWork(d) && !TM.offSet(pp).has(d), day_off: TM.isWork(d) && TM.offSet(pp).has(d), measured: d >= TM.MONITOR_FROM })));
    return out;
  }
});
dash.calc('week_person', {
  title: 'Hours per person and week', inputs: ['hours', 'people', 'sprints'],
  description: 'Hours logged by each person in view in each week (starting Sunday) of the period, with the working days counted in that week.',
  fn: (hours, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const ppl = TM.inScope(people, p);
    const days = r.end >= r.from ? TM.span(r.from, r.end) : []; const wk = (s) => TM.add(s, -TM.dow(s));
    const weeks = Array.from(new Set(days.map(wk))).sort();
    const H = hours.filter((h) => h.date >= r.from && h.date <= r.end);
    const out = [];
    weeks.forEach((w) => {
      ppl.forEach((pp) => { const off = TM.offSet(pp); const wd = days.filter((d) => wk(d) === w && TM.isWork(d) && !off.has(d)).length; const h = d3.sum(H.filter((x) => x.person === pp.person && wk(x.date) === w), (x) => +x.hours);
        out.push({ key: w + '|' + pp.person, week: w, person: pp.person, group: pp.group, hours: TM.r1(h), work_days: wd, avg_day: wd ? TM.r1(h / wd) : null }); }); });
    return out;
  }
});
dash.calc('activity_person', {
  title: 'Hours by activity', inputs: ['hours', 'people', 'sprints'],
  description: 'Hours logged in the period by each person in view, split by the activity of the task.',
  fn: (hours, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const names = new Set(TM.inScope(people, p).map((x) => x.person));
    const H = hours.filter((h) => names.has(h.person) && h.date >= r.from && h.date <= r.end);
    return Array.from(d3.rollup(H, (v) => d3.sum(v, (x) => +x.hours), (x) => x.person, (x) => x.activity), ([person, m]) => Array.from(m, ([activity, h]) => ({ key: person + '|' + activity, person, activity, hours: TM.r1(h) }))).flat();
  }
});
dash.calc('project_hours', {
  title: 'Hours by project', inputs: ['hours', 'people', 'sprints'],
  description: 'Hours logged in the period by the people in view, by project (Azure DevOps epic).',
  fn: (hours, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const names = new Set(TM.inScope(people, p).map((x) => x.person));
    const H = hours.filter((h) => names.has(h.person) && h.date >= r.from && h.date <= r.end);
    return Array.from(d3.group(H, (x) => x.project || '(no project)'), ([project, v]) => ({ project, hours: TM.r1(d3.sum(v, (x) => +x.hours)), people: new Set(v.map((x) => x.person)).size, tasks: new Set(v.map((x) => x.task_id)).size }))
      .sort((a, b) => b.hours - a.hours);
  }
});
dash.calc('delay_buckets', {
  title: 'Logging delay', inputs: ['logging', 'people', 'sprints'],
  description: 'Hours logged in the period, grouped by the days between the work day and the save.',
  fn: (logging, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const names = new Set(TM.inScope(people, p).map((x) => x.person));
    const L = logging.filter((l) => names.has(l.person) && l.saved_date >= r.from && l.saved_date <= r.end && l.kind !== 'correction' && +l.hours > 0);
    const b = [['Same day', 0, 0], ['1 day', 1, 1], ['2 days', 2, 2], ['3 to 5 days', 3, 5], ['6+ days', 6, 9999]];
    return b.map(([bucket, lo, hi]) => { const v = L.filter((l) => l.delay_days >= lo && l.delay_days <= hi); return { bucket, entries: v.length, hours: TM.r1(d3.sum(v, (x) => +x.hours)), late: lo > TM.LATE_D }; });
  }
});
dash.calc('log_issues', {
  title: 'Entries to check', inputs: ['logging', 'people', 'sprints'],
  description: 'Corrections, future-dated hours and hours logged more than 2 days late, saved in the period.',
  fn: (logging, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const names = new Set(TM.inScope(people, p).map((x) => x.person));
    return logging.filter((l) => names.has(l.person) && l.saved_date >= r.from && l.saved_date <= r.end && (l.kind !== 'logged' || l.delay_days > TM.LATE_D))
      .map((l, i) => ({ entry: l.saved_at + '|' + l.task_id + '|' + i, saved_at: l.saved_at.replace('T', ' '), person: l.person, task_id: l.task_id, task: l.task, work_date: l.work_date, hours: l.hours, delay_days: l.delay_days,
        issue: l.kind === 'correction' ? 'Hours removed' : l.kind === 'future-dated' ? 'Logged for a later day' : 'Logged ' + l.delay_days + ' days late', level: l.kind === 'logged' ? 'warn' : 'bad' }))
      .sort((a, b) => a.saved_at < b.saved_at ? 1 : -1);
  }
});
dash.calc('plan_coverage', {
  title: 'Sprint plan coverage', inputs: ['tasks', 'people', 'sprints', 'hours'],
  description: 'For the sprint in view, by planned dates (when a task was added and when it is due), not by when it was closed: the task estimate each person had planned by the end of the sprint Sunday against 5 h per working day, and the estimate added on each working day against 3 h, with the hours logged that day.',
  fn: (tasks, people, sprints, hours) => {
    const p = dash.params(); const r = TM.range(p, sprints); const PLAN_H = 5, DAILY_H = 3;
    const s = sprints.find((x) => x.start <= r.from && r.from <= x.end) || sprints.find((x) => x.start <= r.to && r.to <= x.end);
    if (!s) return [];
    const days = TM.span(s.start, s.end).filter(TM.isWork); const now = TM.today(); const est = (x) => +x.estimate || 0;
    return TM.inScope(people, p).map((pp) => {
      const off = TM.offSet(pp); const wd = days.filter((d) => !off.has(d));
      const tk = tasks.filter((x) => x.person === pp.person && x.state !== 'Removed' && ((x.due && x.due >= s.start && x.due <= s.end) || x.sprint === s.sprint));
      const planH = d3.sum(tk.filter((x) => x.created && x.created <= s.start), est), planT = PLAN_H * wd.length;
      const logged = d3.rollup(hours.filter((h) => h.person === pp.person && h.date >= s.start && h.date <= s.end), (v) => d3.sum(v, (x) => +x.hours), (x) => x.date);
      const row = { key: s.sprint + '|' + pp.person, sprint: s.sprint, sprint_from: s.start, sprint_to: s.end, person: pp.person, group: pp.group, work_days: wd.length,
        plan_h: TM.r1(planH), plan_target: planT, plan_pct: TM.pct(planH, planT), sprint_h: TM.r1(d3.sum(tk, est)), tasks: tk.length, no_estimate: tk.filter((x) => !(est(x) > 0)).length };
      let met = 0, judged = 0, added = 0;
      days.forEach((d, i) => {
        const isOff = off.has(d), future = d > now;
        let a = d3.sum(tk.filter((x) => x.created === d), est); if (d === s.start) a = Math.max(0, a - planT);   /* Sunday: what is above the 5 h plan counts as that day's addition */
        row['day' + i] = d; row['add' + i] = isOff ? null : TM.r1(a); row['log' + i] = TM.r1(logged.get(d) || 0);
        row['st' + i] = isOff ? 'off' : future ? 'future' : a >= DAILY_H ? 'ok' : a >= DAILY_H / 2 ? 'warn' : 'bad';
        if (!isOff && !future) { judged++; if (a >= DAILY_H) met++; } if (!isOff) added += a;
      });
      row.daily_h = TM.r1(added); row.daily_met = met; row.daily_judged = judged; row.days = days.length;
      return row;
    });
  }
});
dash.calc('task_list', {
  title: 'Tasks due in the period', inputs: ['tasks', 'people', 'sprints'],
  description: 'Tasks of the people in view whose due date falls in the period, matching the task status filter and the search, newest first.',
  fn: (tasks, people, sprints) => {
    const p = dash.params(); const r = TM.range(p, sprints); const names = new Set(TM.inScope(people, p).map((x) => x.person));
    const q = String(p.q || '').trim().toLowerCase(); const now = TM.today();
    return tasks.filter((t) => names.has(t.person) && t.due && t.due >= r.from && t.due <= r.to && TM.taskMatch(t, p.status, sprints, now) && (!q || [t.title, t.project, t.milestone].some((s) => s && s.toLowerCase().includes(q))))
      .map((t) => { const g = TM.taskGaps(t, sprints);
        return { qow: t.qow == null || t.qow === '' ? null : +t.qow, id: t.id, title: t.title, due: t.due, person: t.person, group: t.group, project: t.project, milestone: t.milestone, activity: t.activity, state: t.state, sprint: t.sprint, estimate: t.estimate, completed: t.completed, remaining: t.state === 'Done' ? 0 : t.remaining, gaps: g.join(', ') || null }; })
      .sort((a, b) => a.due < b.due ? 1 : a.due > b.due ? -1 : a.person < b.person ? -1 : 1);
  }
});
/* Quarterly: the chosen quarter (default the current one) against the quarter before, over the same elapsed days */
dash.calc('quarter_person', {
  title: 'Quarter by person', inputs: ['hours', 'tasks', 'logging', 'people', 'sprints'],
  description: 'One row per person in view for the chosen quarter: hours per month, quarter total, change against the previous quarter over the same elapsed days, compliance, logging and tasks.',
  fn: (hours, tasks, logging, people, sprints) => {
    const p = dash.params(); const Q = TM.quarter(p.quarter), P = TM.quarter(Q.prevKey); const t = TM.today(); const last = p.today ? t : TM.add(t, -1);
    const end = Q.to < last ? Q.to : last; const elapsed = end >= Q.from ? TM.span(Q.from, end).length : 0;
    const pEnd = elapsed ? (TM.add(P.from, elapsed - 1) < P.to ? TM.add(P.from, elapsed - 1) : P.to) : TM.add(P.from, -1);
    const cur = TM.metrics(hours, tasks, logging, people, sprints, p, { from: Q.from, to: Q.to, end });
    const prev = TM.metrics(hours, tasks, logging, people, sprints, p, { from: P.from, to: P.to, end: pEnd });
    return cur.map((m) => {
      const mine = hours.filter((h) => h.person === m.person && h.date >= Q.from && h.date <= end);
      const pm = prev.find((x) => x.person === m.person) || {};
      const proj = Array.from(d3.rollup(mine, (v) => d3.sum(v, (x) => +x.hours), (x) => x.project || '(no project)')).sort((a, b) => b[1] - a[1])[0];
      const row = { person: m.person, group: m.group, hours: m.hours, capacity: m.capacity, variance: m.variance, capacity_pct: m.capacity_pct, off_hours: m.off_hours, prev_hours: pm.hours, change_pct: pm.hours ? Math.round(100 * (m.hours - pm.hours) / pm.hours) : null,
        avg_day: m.avg_day, work_days: m.work_days, days_below: m.days_below, compliance_pct: m.compliance_pct, long_days: m.long_days, leave_hours: m.leave_hours,
        on_time_pct: m.on_time_pct, tasks_planned: m.tasks_planned, tasks_done: m.tasks_done, done_pct: m.done_pct, quality_pct: m.quality_pct, meeting_pct: m.meeting_pct,
        top_project: proj ? proj[0] : null, top_project_hours: proj ? TM.r1(proj[1]) : null };
      Q.months.forEach((mo, i) => { row['m' + (i + 1)] = TM.r1(d3.sum(mine.filter((h) => h.date.slice(0, 7) === mo), (x) => +x.hours)); });
      return row;
    });
  }
});
dash.calc('quarter_kpi', {
  title: 'Quarter totals', inputs: ['hours', 'tasks', 'logging', 'people', 'sprints'],
  description: 'Team totals for the chosen quarter and the previous quarter over the same elapsed days, and the first day with hours in the data.',
  fn: (hours, tasks, logging, people, sprints) => {
    const p = dash.params(); const Q = TM.quarter(p.quarter), P = TM.quarter(Q.prevKey); const t = TM.today(); const last = p.today ? t : TM.add(t, -1);
    const end = Q.to < last ? Q.to : last; const elapsed = end >= Q.from ? TM.span(Q.from, end).length : 0;
    const pEnd = elapsed ? (TM.add(P.from, elapsed - 1) < P.to ? TM.add(P.from, elapsed - 1) : P.to) : TM.add(P.from, -1);
    const c = TM.totals(TM.metrics(hours, tasks, logging, people, sprints, p, { from: Q.from, to: Q.to, end }));
    const v = TM.totals(TM.metrics(hours, tasks, logging, people, sprints, p, { from: P.from, to: P.to, end: pEnd }));
    const wd = TM.span(Q.from, end >= Q.from ? end : Q.from).filter(TM.isWork).length * (c.people || 1);
    return [{ key: Q.key, label: Q.label, from: Q.from, to: Q.to, end, prev_label: P.label, prev_from: P.from, prev_end: pEnd, first_data: d3.min(hours, (h) => h.date) || null,
      hours: c.hours, hours_prev: v.hours, capacity: c.capacity, variance: c.variance, capacity_pct: c.capacity_pct, capacity_pct_prev: v.capacity_pct, off_hours: c.off_hours, avg_day: wd && end >= Q.from ? TM.r1(c.hours / wd) : null, compliance_pct: c.compliance_pct, tasks_planned: c.tasks_planned, tasks_done: c.tasks_done, done_pct: c.done_pct, done_pct_prev: v.done_pct }];
  }
});
dash.calc('quarter_month', {
  title: 'Quarter hours by month', inputs: ['hours', 'people'],
  description: 'Hours logged by each person in view in each month of the chosen quarter.',
  fn: (hours, people) => {
    const p = dash.params(); const Q = TM.quarter(p.quarter); const ppl = TM.inScope(people, p);
    return ppl.flatMap((pp) => Q.months.map((mo) => ({ key: pp.person + '|' + mo, person: pp.person, group: pp.group, month: mo, hours: TM.r1(d3.sum(hours.filter((h) => h.person === pp.person && h.date.slice(0, 7) === mo), (x) => +x.hours)) })));
  }
});
dash.calc('overdue_list', {
  title: 'Overdue open tasks', inputs: ['tasks', 'people'],
  description: 'Open tasks of the people in view that are past their due date (any period), oldest first.',
  fn: (tasks, people) => {
    const p = dash.params(); const names = new Set(TM.inScope(people, p).map((x) => x.person)); const now = TM.today();
    return tasks.filter((t) => names.has(t.person) && TM.isOverdue(t, now))
      .map((t) => ({ id: t.id, title: t.title, due: t.due, days_late: Math.round((TM.pd(now) - TM.pd(t.due)) / 864e5), person: t.person, project: t.project, sprint: t.sprint, state: t.state, remaining: t.remaining }))
      .sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.person < b.person ? -1 : 1);
  }
});

/* Stage gates: project x stage matrix from the tasks */
window.TMG = (function () {
  const STAGES = [['req', 'Requirements / BRD'], ['design', 'Design'], ['build', 'Build'], ['test', 'Test (QC)'], ['uat', 'UAT / Go-No-Go'], ['release', 'Release'], ['ops', 'Operation & feedback']];
  const LABEL = Object.fromEntries(STAGES);
  const REQUIRED = new Set(['req', 'design', 'build', 'test']);
  const SKIP = new Set(['Team support & contribution']);
  const EVIDENCE_FROM = '2026-11-01';
  const UAT = /\buat\b|user acceptance|go[ \/-]*no[ \/-]*go|sign[ -]?off|acceptance/i;
  function stageOf(t) {
    const p = String(t.phase || '').toLowerCase(), txt = (t.title || '') + ' ' + (t.milestone || '');
    if ((p.includes('testing') || p.includes('deployment') || p.includes('go-live')) && UAT.test(txt)) return 'uat';
    if (p.includes('requirement') || p.includes('business analysis')) return 'req';
    if (p.includes('design')) return 'design';
    if (p.includes('data foundation') || p.includes('system development')) return 'build';
    if (p.includes('testing')) return 'test';
    if (p.includes('deployment') || p.includes('go-live')) return 'release';
    if (p.includes('closure')) return 'ops';
    return null;
  }
  function needsEvidence(t) { return t.state === 'Done' && (t.closed || '') >= EVIDENCE_FROM && t.activity !== 'Meeting' && !String(t.activity || '').startsWith('Leave') && !t.has_evidence; }
  function scoped(tasks, people, p) {
    const names = new Set(TM.inScope(people, p).map((x) => x.person));
    return tasks.filter((t) => names.has(t.person) && t.project && !SKIP.has(t.project) && t.state !== 'Removed' && stageOf(t));
  }
  return { STAGES, LABEL, REQUIRED, stageOf, needsEvidence, scoped, sel: null };
})();
dash.calc('stage_matrix', {
  title: 'Project stage matrix', inputs: ['tasks', 'people'],
  description: 'For each project, the status of each stage (Requirements to Operation) from its tasks: Gap, Partial, OK or No data.',
  fn: (tasks, people) => {
    const G = TMG, now = TM.today(), cells = new Map();
    for (const t of G.scoped(tasks, people, dash.params())) {
      const k = t.project + '|' + G.stageOf(t); const c = cells.get(k) || { n: 0, open: 0, late: 0, noev: 0 };
      c.n++; if (t.state !== 'Done') { c.open++; if (TM.isOverdue(t, now)) c.late++; } else if (G.needsEvidence(t)) c.noev++;
      cells.set(k, c);
    }
    const projects = Array.from(new Set(Array.from(cells.keys()).map((k) => k.split('|')[0])));
    const rows = projects.map((project) => {
      const r = { project, gaps: 0 };
      G.STAGES.forEach(([s], i) => {
        const c = cells.get(project + '|' + s); let st, note;
        if (!c) {
          const later = G.STAGES.slice(i + 1).some(([x]) => cells.has(project + '|' + x));
          if (later && G.REQUIRED.has(s)) { st = 'Gap'; note = 'missing'; } else { st = 'No data'; note = ''; }
        } else if (c.late) { st = 'Gap'; note = c.late + ' late' + (c.open > c.late ? ', ' + (c.open - c.late) + ' open' : ''); }
        else if (c.open || c.noev) { st = 'Partial'; note = [c.open ? c.open + ' open' : '', c.noev ? c.noev + ' no link' : ''].filter(Boolean).join(', '); }
        else { st = 'OK'; note = c.n + ' done'; }
        r[s] = st; r[s + '_note'] = note; if (st === 'Gap') r.gaps++;
      });
      return r;
    });
    return rows.sort((a, b) => b.gaps - a.gaps || (a.project < b.project ? -1 : 1));
  }
});
dash.calc('stage_summary', {
  title: 'Stage gate totals', inputs: ['stage_matrix'],
  description: 'How many projects are in the matrix and how many of their stage cells are Gap, Partial, OK or No data.',
  fn: (matrix) => {
    const n = { projects: matrix.length, gap: 0, partial: 0, ok: 0, nodata: 0 };
    matrix.forEach((r) => TMG.STAGES.forEach(([s]) => { const v = r[s]; if (v === 'Gap') n.gap++; else if (v === 'Partial') n.partial++; else if (v === 'OK') n.ok++; else n.nodata++; }));
    return [n];
  }
});
dash.calc('stage_issues', {
  title: 'Tasks behind stage problems', inputs: ['tasks', 'people'],
  description: 'Tasks that make a stage Gap or Partial: late open tasks, other open tasks, and tasks closed from 1 Nov 2026 without an evidence link.',
  fn: (tasks, people) => {
    const G = TMG, now = TM.today(), rank = { late: 0, open: 1, noev: 2 };
    return G.scoped(tasks, people, dash.params()).map((t) => {
      const kind = t.state !== 'Done' ? (TM.isOverdue(t, now) ? 'late' : 'open') : (G.needsEvidence(t) ? 'noev' : null);
      if (!kind) return null;
      const s = G.stageOf(t);
      return { id: t.id, title: t.title, project: t.project, stage_key: s, stage: G.LABEL[s], person: t.person, state: t.state, due: t.due, kind,
        issue: kind === 'late' ? 'Late: open past its due date' : kind === 'open' ? 'Open, not late yet' : 'Done without an evidence link' };
    }).filter(Boolean).sort((a, b) => rank[a.kind] - rank[b.kind] || (a.due || '') .localeCompare(b.due || '') || a.project.localeCompare(b.project));
  }
});
