/* Stage gates: drawings */
(function () {
  const { cell, pill } = TM;
  const CLS = { 'OK': 'ok', 'Partial': 'warn', 'Gap': 'bad', 'No data': 'none' };
  const redraw = () => { dash.draw('gate-rows'); dash.draw('gate-issue-rows'); dash.draw('gate-issues-note'); };
  dash.draw('gs', (el) => {
    const d = dash.data('stage_summary'); const r = d.status === 'ok' && d.data && d.data[0];
    el.textContent = r ? String(r[el.dataset.k]) : '—';
  });
  dash.draw('nav-gaps', (el) => {
    const d = dash.data('stage_summary'); const r = d.status === 'ok' && d.data && d.data[0];
    el.hidden = !(r && r.gap); el.textContent = r && r.gap ? String(r.gap) : '';
  });
  dash.draw('gate-rows', (tb) => {
    const d = dash.data('stage_matrix'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    if (!d.data.length) return TM.emptyRow(tb, 8, 'No project tasks with a stage for the people in view.');
    const sel = TMG.sel;
    tb.replaceChildren(...d.data.map((r) => {
      const tr = document.createElement('tr'); cell(tr, r.project);
      TMG.STAGES.forEach(([s, label]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tm-gcell ' + CLS[r[s]];
        const on = !!(sel && sel.project === r.project && sel.stage === s);
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', r.project + ', ' + label + ': ' + r[s] + (r[s + '_note'] ? ' (' + r[s + '_note'] + ')' : ''));
        const st = document.createElement('span'); st.textContent = r[s]; b.appendChild(st);
        if (r[s + '_note']) { const sm = document.createElement('small'); sm.textContent = r[s + '_note']; b.appendChild(sm); }
        b.addEventListener('click', () => { TMG.sel = on ? null : { project: r.project, stage: s }; redraw(); });
        const td = cell(tr, b); return td;
      });
      return tr;
    }));
  });
  const pick = (rows) => { const s = TMG.sel; return s ? rows.filter((r) => r.project === s.project && r.stage_key === s.stage) : rows; };
  dash.draw('gate-issues-note', (el) => {
    const d = dash.data('stage_issues'); if (d.status !== 'ok') { el.textContent = '—'; return; }
    const s = TMG.sel, n = pick(d.data).length;
    el.textContent = (s ? s.project + ', ' + TMG.LABEL[s.stage] + ': ' : 'All projects: ') + n + ' task' + (n === 1 ? '' : 's') + ' with a problem' + (s ? '. Click the cell again to show all.' : '. Click a cell in the matrix to narrow the list.') + (s && !n ? ' This stage has no tasks; a missing stage needs its tasks added in Azure.' : '');
  });
  dash.draw('gate-issue-rows', (tb) => {
    const d = dash.data('stage_issues'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    const rows = pick(d.data);
    if (!rows.length) return TM.emptyRow(tb, 7, 'No open, late or unlinked tasks here.');
    tb.replaceChildren(...rows.slice(0, 300).map((r) => {
      const tr = document.createElement('tr');
      cell(tr, r.project); cell(tr, r.stage); cell(tr, TM.taskLink(r.id, r.title)); cell(tr, r.person);
      cell(tr, pill(r.state, r.state === 'In Progress' ? 'warn' : 'none')); cell(tr, r.due);
      cell(tr, pill(r.issue, r.kind === 'late' ? 'bad' : 'warn'));
      return tr;
    }));
  });
})();

/* Controls: tabs, filters, accent and print. Outside drawings this only listens and sets values, hidden, style and aria. */
(function () {
  const root = document.getElementById('tm');
  const tabs = document.querySelectorAll('.tm-tab'), secs = document.querySelectorAll('.tm-sec');
  function open(name) {
    let found = false; secs.forEach((s) => { if (s.dataset.sec === name) found = true; });
    if (!found) name = 'overview';
    secs.forEach((s) => { s.hidden = s.dataset.sec !== name; });
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
    if (root) root.classList.toggle('tm-not-overview', name !== 'overview');
    dash.setLink(name);
  }
  tabs.forEach((t) => t.addEventListener('click', () => open(t.dataset.tab)));
  const h = (location.hash || '').replace('#', ''); if (h) { open(h); window.addEventListener('load', () => setTimeout(() => window.scrollTo(0, 0), 0)); }
  let wasHidden = [];
  window.addEventListener('beforeprint', () => { wasHidden = []; secs.forEach((s) => { if (s.hidden) { wasHidden.push(s); s.hidden = false; } }); });
  window.addEventListener('afterprint', () => { wasHidden.forEach((s) => { s.hidden = true; }); wasHidden = []; });

  const $ = (id) => document.getElementById(id);
  const form = $('filters'); if (form) form.addEventListener('submit', (e) => e.preventDefault());
  const per = $('f-period'), from = $('f-from'), to = $('f-to'), today = $('f-today'), q = $('f-q'), st = $('f-status');
  if (per) per.addEventListener('change', () => dash.setParams({ period: per.value }));
  if (st) st.addEventListener('change', () => dash.setParams({ status: st.value || null }));
  [from, to].forEach((el) => { if (el) el.addEventListener('change', () => { if (el.value && el.validity.valid) dash.setParams({ [el === from ? 'from' : 'to']: el.value }); }); });
  if (today) today.addEventListener('change', () => dash.setParams({ today: today.checked }));
  let qt; if (q) q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => dash.setParams({ q: q.value.trim() }), 250); });
  dash.onData(() => {
    const p = dash.params();
    if (per && document.activeElement !== per) per.value = p.period || 'this-sprint';
    if (st && document.activeElement !== st) st.value = p.status || '';
    const custom = (p.period || '') === 'custom';
    document.querySelectorAll('#f-from-wrap, #f-to-wrap').forEach((w) => { w.hidden = !custom; });
    const sp = dash.data('sprints'); const r = TM.range(p, sp.status === 'ok' ? sp.data : []);
    if (from && document.activeElement !== from) from.value = p.from || r.from;
    if (to && document.activeElement !== to) to.value = p.to || r.to;
    if (today) today.checked = !!p.today;
    if (q && document.activeElement !== q) q.value = p.q || '';
  });
})();

/* Header, filters and key figures */
(function () {
  const { f1, f0 } = TM;
  const kpi = () => { const d = dash.data('team_kpi'); return d.status === 'ok' && d.data && d.data[0] ? d.data[0] : null; };
  function text(name, get) { dash.draw(name, (el) => { const k = kpi(); const v = k ? get(k) : null; el.textContent = v == null ? '—' : v; el.classList.toggle('dash-skeleton', dash.data('team_kpi').status === 'loading'); }); }
  text('t-label', (k) => k.label);
  text('t-work', (k) => f1(k.workday_hours));
  text('t-base', (k) => f0(k.capacity));
  text('t-off', (k) => k.off_hours ? ', plus ' + f1(k.off_hours) + ' h on Friday or Saturday' : '');
  text('t-cap', (k) => k.capacity_pct == null ? null : k.capacity_pct + '%');
  text('t-below', (k) => k.person_days === 0 ? 'No working day of the period is judged yet.' : k.days_below === 0 ? 'Every measured working day reached 4 h.' : k.days_below + ' measured working day' + (k.days_below > 1 ? 's' : '') + ' fell below 4 h.');
  text('t-ontime', (k) => k.on_time_pct == null ? 'n/a' : k.on_time_pct + '%');
  text('t-done', (k) => f0(k.tasks_done));
  text('t-planned', (k) => f0(k.tasks_planned));
  text('t-overdue', (k) => f0(k.overdue));
  text('range-label', (k) => k.label.charAt(0).toUpperCase() + k.label.slice(1));
  text('range-dates', (k) => TM.fmtShort(TM.pd(k.from)) + ' to ' + TM.fmtShort(TM.pd(k.to)) + (k.end < k.to ? ' · counted to ' + TM.fmtShort(TM.pd(k.end)) : ''));
  text('k-work', (k) => f1(k.workday_hours));
  text('k-variance', (k) => (k.variance > 0 ? '+' : '') + f1(k.variance));
  text('k-off', (k) => f1(k.off_hours || 0));
  text('k-capacity', (k) => f0(k.capacity));
  text('k-cap-pct', (k) => k.capacity_pct == null ? 'n/a' : k.capacity_pct + '%');
  text('k-compliance', (k) => k.compliance_pct == null ? 'n/a' : k.compliance_pct + '%');
  text('k-person-days', (k) => f0(k.person_days));
  text('k-below', (k) => f0(k.days_below));
  text('k-people-below', (k) => f0(k.people_below));
  text('k-ontime', (k) => k.on_time_pct == null ? 'n/a' : k.on_time_pct + '%');
  text('k-done-pct', (k) => k.done_pct == null ? 'n/a' : k.done_pct + '%');
  text('k-done', (k) => f0(k.tasks_done));
  text('k-planned', (k) => f0(k.tasks_planned));
  text('k-overdue', (k) => f0(k.overdue));
  text('k-quality', (k) => k.quality_pct == null ? 'n/a' : k.quality_pct + '%');
  text('k-qow', (k) => k.qow_avg == null ? 'Not rated' : f1(k.qow_avg) + ' / 10');
  text('k-qow-sub', (k) => k.qow_rated ? 'average of ' + f0(k.qow_rated) + ' rated task' + (k.qow_rated > 1 ? 's' : '') + ' (' + k.qow_coverage + '% of ' + f0(k.tasks_planned) + ' due)' : 'no task due in the period has a Quality of Work rating yet');
  function change(name, field, unit, goodUp) {
    dash.draw(name, (el) => {
      const k = kpi(); el.className = 'tm-chg';
      if (!k) { el.textContent = '—'; return; }
      const a = k[field], b = k[field + '_prev'];
      const per = 'vs ' + TM.fmtShort(TM.pd(k.prev_from)) + '–' + TM.fmtShort(TM.pd(k.prev_end < k.prev_to ? k.prev_end : k.prev_to));
      if (a == null || b == null) { el.textContent = 'No comparison ' + per; el.classList.add('tm-flat'); return; }
      const d = Math.round((a - b) * 10) / 10;
      el.textContent = (d > 0 ? '▲ +' : d < 0 ? '▼ −' : '± ') + f1(Math.abs(d)) + unit + ' ' + per;
      el.classList.add(d === 0 ? 'tm-flat' : (d > 0) === goodUp ? 'tm-good' : 'tm-bad');
    });
  }
  change('c-hours', 'capacity_pct', ' pts', true);
  change('c-compliance', 'compliance_pct', ' pts', true);
  change('c-below', 'days_below', '', false);
  change('c-ontime', 'on_time_pct', ' pts', true);
  change('c-done', 'done_pct', ' pts', true);
  change('c-quality', 'quality_pct', ' pts', true);
  change('c-qow', 'qow_avg', '', true);
  function spark(name, valueOf, refV, fmt) {
    dash.draw(name, (el) => {
      const d = dash.data('day_person'); el.replaceChildren(); if (d.status !== 'ok') return;
      const days = Array.from(new Set(d.data.filter((x) => x.working_day).map((x) => x.date))).sort(); if (days.length < 2) return;
      const pts = days.map((day) => ({ day, v: valueOf(d.data.filter((x) => x.date === day)) }));
      const W = el.clientWidth || 160, H = 34, x = d3.scalePoint().domain(days).range([2, W - 2]);
      const y = d3.scaleLinear().domain([0, Math.max(refV || 0, d3.max(pts, (p) => p.v) || 1)]).range([H - 3, 3]);
      const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Trend by day');
      svg.append('path').datum(pts).style('fill', 'color-mix(in srgb, ' + dash.colors[0] + ' 16%, transparent)').attr('d', d3.area().x((p) => x(p.day)).y0(H - 3).y1((p) => y(p.v)));
      svg.append('path').datum(pts).attr('fill', 'none').style('stroke', dash.colors[0]).attr('stroke-width', 1.75).attr('d', d3.line().x((p) => x(p.day)).y((p) => y(p.v)));
      if (refV) svg.append('line').attr('class', 'tm-ref').attr('x1', 0).attr('x2', W).attr('y1', y(refV)).attr('y2', y(refV));
      const last = pts[pts.length - 1]; svg.append('circle').attr('cx', x(last.day)).attr('cy', y(last.v)).attr('r', 3).style('fill', dash.colors[0]);
      const t = TM.tip(el);
      svg.append('rect').attr('width', W).attr('height', H).style('fill', 'transparent').on('mousemove', (ev) => {
        const mx = d3.pointer(ev)[0]; const i = d3.minIndex(days, (s) => Math.abs(x(s) - mx)); t.show(ev, [TM.fmtDay(TM.pd(days[i])), fmt(pts[i].v)]); }).on('mouseleave', () => t.hide());
    });
  }
  spark('spark-hours', (rows) => d3.sum(rows, (x) => x.hours), null, (v) => f1(v) + ' h logged');
  spark('spark-compliance', (rows) => { const m = rows.filter((x) => x.measured); return m.length ? Math.round(100 * m.filter((x) => x.hours >= TM.MIN_H).length / m.length) : 0; }, 100, (v) => v + '% of people at 4 h or more');

  dash.draw('fresh', (el) => { const d = dash.data('logging'); if (d.status !== 'ok') { el.textContent = '—'; return; } const m = d3.max(d.data, (x) => x.saved_at); el.textContent = m ? d3.utcFormat('%-d %b %H:%M')(new Date(m + 'Z')) : '—'; });
  dash.draw('export-status', (el) => { const s = window.TMX || {}; el.textContent = s.status || 'Summary, Scorecard, Next focus, All tasks, a tab per person and Logging checks.'; el.className = 'tm-status' + (s.level ? ' ' + s.level : ''); });
  dash.draw('person-chip', (el) => {
    const p = dash.params(); el.replaceChildren(); if (!p.person && !p.group) return;
    const lab = document.createElement('span'); lab.textContent = 'Showing ' + (p.person || 'group ' + p.group);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tm-btn tm-btn-ghost'; b.textContent = 'Clear';
    b.onclick = () => dash.setParams({ person: null, group: null }); el.append(lab, b);
  });
  dash.draw('group-options', (sel) => {
    const d = dash.data('people'); const groups = d.status === 'ok' ? Array.from(new Set(d.data.map((x) => x.group))).sort() : [];
    sel.replaceChildren(new Option('All groups', ''), ...groups.map((g) => new Option(g, g)));
    sel.value = dash.params().group || '';
    sel.onchange = () => dash.setParams({ group: sel.value || null, person: null });
  });
  dash.draw('person-options', (sel) => {
    const d = dash.data('people'); const g = dash.params().group;
    const ppl = d.status === 'ok' ? d.data.filter((x) => !g || x.group === g).map((x) => x.person).sort() : [];
    sel.replaceChildren(new Option('Everyone', ''), ...ppl.map((n) => new Option(n, n)));
    sel.value = ppl.includes(dash.params().person) ? dash.params().person : '';
    sel.onchange = () => dash.setParams({ person: sel.value || null });
  });
})();

/* Overview: daily team hours and the scorecard */
(function () {
  const { f1, cell, pill, dotted } = TM;
  dash.draw('daily-legend', (el) => {
    const d = dash.data('day_person'); if (d.status !== 'ok') { el.replaceChildren(); return; }
    const groups = Array.from(new Set(d.data.map((x) => x.group))).sort();
    TM.legend(el, groups.map((g, i) => ({ label: 'Group ' + g, color: dash.colors[i % dash.colors.length] })));
  });
  dash.draw('daily-chart', (el) => {
    const d = dash.data('day_person'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    el.replaceChildren();
    const rows = d.data; if (!rows.length) return TM.empty(el, 'No working day in this period yet. Tick "Include today" or choose another period.');
    const days = Array.from(new Set(rows.map((x) => x.date))).sort(), groups = Array.from(new Set(rows.map((x) => x.group))).sort();
    const people = new Set(rows.map((x) => x.person)).size;
    const sum = d3.rollup(rows, (v) => d3.sum(v, (x) => x.hours), (x) => x.date, (x) => x.group);
    const stack = d3.stack().keys(groups).value((dd, k) => (sum.get(dd) || new Map()).get(k) || 0)(days);
    const W = el.clientWidth || 700, narrow = W < 520, H = 300, m = { t: 14, r: narrow ? 10 : 84, b: 40, l: 40 };
    const x = d3.scaleBand().domain(days).range([m.l, W - m.r]).padding(0.28);
    const ymax = Math.max(d3.max(stack[stack.length - 1] || [], (s) => s[1]) || 0, people * TM.CAP_H) * 1.12;
    const y = d3.scaleLinear().domain([0, ymax]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Team hours per working day, stacked by group');
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)));
    const lab = narrow ? (s) => d3.utcFormat('%-d %b')(TM.pd(s)) : (s) => TM.fmtDay(TM.pd(s));
    const every = Math.ceil(days.length / Math.max(1, Math.floor((W - m.l - m.r) / (narrow ? 46 : 70))));
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(days.filter((_, i) => i % every === 0)).tickFormat(lab));
    const t = TM.tip(el);
    stack.forEach((layer, gi) => {
      svg.append('g').selectAll('rect').data(layer).join('rect').attr('class', 'tm-bar').attr('x', (s) => x(s.data)).attr('width', x.bandwidth()).attr('y', (s) => y(s[1])).attr('height', (s) => Math.max(0, y(s[0]) - y(s[1]) - 1)).attr('rx', 3)
        .style('fill', dash.colors[gi % dash.colors.length])
        .on('mousemove', (ev, s) => { const m2 = sum.get(s.data) || new Map(); t.show(ev, [TM.fmtDay(TM.pd(s.data)), ...groups.map((g) => 'Group ' + g + ': ' + f1(m2.get(g) || 0) + ' h'), 'Total: ' + f1(d3.sum(groups, (g) => m2.get(g) || 0)) + ' h']); })
        .on('mouseleave', () => t.hide());
    });
    const dayTotal = (s) => d3.sum(groups, (g) => (sum.get(s) || new Map()).get(g) || 0);
    if (!narrow && x.bandwidth() >= 22) svg.append('g').selectAll('text').data(days.filter((s) => dayTotal(s) > 0)).join('text').attr('class', 'tm-val')
      .attr('x', (s) => x(s) + x.bandwidth() / 2).attr('y', (s) => y(dayTotal(s)) - 6).attr('text-anchor', 'middle').text((s) => d3.format('.0f')(dayTotal(s)));
    [[TM.MIN_H, '4 h min'], [TM.CAP_H, '8 h baseline']].forEach(([h, lb]) => {
      const yy = y(h * people);
      svg.append('line').attr('class', 'tm-ref').attr('x1', m.l).attr('x2', W - m.r).attr('y1', yy).attr('y2', yy);
      if (narrow) svg.append('text').attr('class', 'tm-ref-label').attr('x', m.l + 4).attr('y', yy - 4).text(lb);
      else svg.append('text').attr('class', 'tm-ref-label').attr('x', W - m.r + 6).attr('y', yy).attr('dy', '0.35em').text(lb);
    });
  });
  dash.draw('off-swatch', (el) => { el.style.background = 'color-mix(in srgb, ' + dash.colors[0] + ' 45%, transparent)'; });
  dash.draw('baseline-chart', (el) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(el, d, 'the people')) return;
    el.replaceChildren(); const rows = d.data.filter((r) => r.capacity > 0);
    if (!rows.length) return TM.empty(el, 'No working day in this period yet. Tick "Include today" or choose another period.');
    rows.sort((a, b) => (b.capacity_pct || 0) - (a.capacity_pct || 0));
    const W = el.clientWidth || 600, bh = 20, gap = 10; const labels = rows.map((r) => TM.nameFor(r.person, W));
    const lw = Math.max(60, Math.min(W * 0.36, 230, TM.textWidth(labels) + 14));
    const vals = rows.map((r) => (r.variance > 0 ? '+' : '') + f1(r.variance) + ' h · ' + r.capacity_pct + '%');
    const vw = Math.min(120, TM.textWidth(vals) + 12);
    const max = d3.max(rows, (r) => Math.max(r.capacity, (r.workday_hours || 0) + (r.off_hours || 0))) * 1.03;
    const x = d3.scaleLinear().domain([0, max]).range([lw, Math.max(lw + 40, W - vw)]);
    const H = rows.length * (bh + gap) + 28;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Working-day hours against the 8 hour baseline by person');
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(0,${H - 24})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - lw - vw) / 80))).tickSize(-(H - 24)).tickFormat((v) => v + ' h'));
    const t = TM.tip(el);
    rows.forEach((r, i) => {
      const g = svg.append('g').attr('transform', `translate(0,${i * (bh + gap)})`);
      const col = TM.levelColor(TM.level(r.capacity_pct, 100, 50));
      g.append('text').attr('class', 'tm-axis-label').attr('x', lw - 8).attr('y', bh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(TM.fit(labels[i], lw - 12));
      g.append('rect').attr('x', lw).attr('y', 0).attr('height', bh).attr('rx', bh / 2).attr('width', x(r.capacity) - lw).attr('class', 'tm-track');
      g.append('rect').attr('x', lw).attr('y', 4).attr('height', bh - 8).attr('rx', (bh - 8) / 2).attr('width', Math.max(0, x(r.workday_hours || 0) - lw)).style('fill', col);
      if (r.off_hours) g.append('rect').attr('x', x(r.workday_hours || 0)).attr('y', 4).attr('height', bh - 8).attr('width', Math.max(0, x((r.workday_hours || 0) + r.off_hours) - x(r.workday_hours || 0))).style('fill', 'color-mix(in srgb, ' + dash.colors[0] + ' 45%, transparent)');
      g.append('line').attr('x1', x(r.capacity)).attr('x2', x(r.capacity)).attr('y1', -2).attr('y2', bh + 2).style('stroke', 'var(--color-fg)').attr('stroke-width', 2);
      g.append('text').attr('class', 'tm-axis-label').attr('x', Math.max(x(r.capacity), x((r.workday_hours || 0) + (r.off_hours || 0))) + 6).attr('y', bh / 2).attr('dy', '0.35em').style('fill', col).text(vals[i]);
      g.append('rect').attr('x', lw).attr('y', 0).attr('width', Math.max(1, x(max) - lw)).attr('height', bh).style('fill', 'transparent')
        .on('mousemove', (ev) => t.show(ev, [r.person, f1(r.workday_hours) + ' h on ' + r.work_days + ' working days', 'Baseline ' + f1(r.capacity) + ' h (8 h × ' + r.work_days + ')' + (r.days_off ? ', ' + r.days_off + ' day' + (r.days_off > 1 ? 's' : '') + ' off' : ''), 'Variance ' + (r.variance > 0 ? '+' : '') + f1(r.variance) + ' h (' + r.capacity_pct + '%)', 'Fri/Sat: ' + f1(r.off_hours || 0) + ' h']))
        .on('mouseleave', () => t.hide());
    });
  });
  const PLAN_DAY = d3.utcFormat('%a %-d %b');
  dash.draw('plan-note', (el) => {
    const d = dash.data('plan_coverage'); const r = d.status === 'ok' && d.data[0];
    el.textContent = (r ? r.sprint + ' (' + TM.fmtShort(TM.pd(r.sprint_from)) + ' to ' + TM.fmtShort(TM.pd(r.sprint_to)) + '). ' : '') +
      'Rule 1, Sunday plan: by the end of the sprint Sunday, tasks for the sprint with estimates of at least 5 h per working day (70% of the 8 h day). ' +
      'Rule 2, daily: on each working day at least 3 h of new tasks added from that day\'s work (on Sunday, what is above the 5 h plan). ' +
      'Planned dates are used: when the task was added and when it is due, not when it was closed. Each day shows hours added, then hours logged. Days off are left out.';
  });
  dash.draw('plan-head', (el) => {
    const d = dash.data('plan_coverage'); const r = d.status === 'ok' && d.data[0];
    const tr = document.createElement('tr'); const th = (txt, cls) => { const x = document.createElement('th'); x.textContent = txt; if (cls) x.className = cls; tr.appendChild(x); };
    th('Person'); th('Group'); th('Rule 1: Sunday plan', 'num'); th('Coverage', 'num');
    if (r) for (let i = 0; i < r.days; i++) th('Rule 2: ' + PLAN_DAY(TM.pd(r['day' + i])), 'num');
    th('Rule 2 days met', 'num'); th('Sprint estimate', 'num'); th('No estimate', 'num');
    el.replaceChildren(tr);
  });
  dash.draw('plan-rows', (tb) => {
    const d = dash.data('plan_coverage'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    if (!d.data.length) return TM.emptyRow(tb, 13, 'No sprint covers the chosen period.');
    const rows = d.data.slice();
    const team = { person: 'Team', group: '', team: true, days: rows[0].days };
    ['plan_h', 'plan_target', 'sprint_h', 'no_estimate', 'daily_met', 'daily_judged'].forEach((k) => { team[k] = d3.sum(rows, (x) => +x[k] || 0); });
    team.plan_pct = TM.pct(team.plan_h, team.plan_target);
    for (let i = 0; i < team.days; i++) { const live = rows.filter((x) => x['st' + i] !== 'off'); team['add' + i] = live.length ? d3.sum(live, (x) => +x['add' + i] || 0) : null; team['log' + i] = d3.sum(rows, (x) => +x['log' + i] || 0);
      const st = rows.map((x) => x['st' + i]); team['st' + i] = st.every((v) => v === 'off') ? 'off' : st.includes('future') ? 'future' : null; team['need' + i] = 3 * live.length; }
    tb.replaceChildren(...rows.concat([team]).map((r) => {
      const tr = document.createElement('tr');
      if (r.team) tr.className = 'tm-total'; else { tr.className = 'tm-click'; tr.title = 'Show only ' + r.person; tr.onclick = () => dash.setParams({ person: dash.params().person === r.person ? null : r.person }); }
      cell(tr, r.team ? 'Team' : r.person); cell(tr, r.group || null);
      cell(tr, f1(r.plan_h) + ' / ' + f1(r.plan_target) + ' h', 'num');
      cell(tr, r.plan_pct == null ? null : dotted(r.plan_pct + '%', TM.level(r.plan_pct, 100, 50)), 'num');
      for (let i = 0; i < r.days; i++) {
        const st = r['st' + i]; let lvl = st;
        if (r.team && !st) lvl = TM.level(r['add' + i], r['need' + i], r['need' + i] / 2);
        const txt = st === 'off' ? 'day off' : '+' + f1(r['add' + i] || 0) + ' h · ' + f1(r['log' + i] || 0) + ' logged';
        const c = cell(tr, st === 'off' || st === 'future' ? txt : dotted(txt, lvl), 'num');
        if (st === 'future') c.style.color = 'var(--color-fg-muted)';
        c.title = st === 'off' ? 'Day off in the sprint capacity' : st === 'future' ? 'Not reached yet' : (r.team ? 'Target ' + r['need' + i] + ' h added' : 'Target 3 h added that day');
      }
      cell(tr, r.daily_judged ? dotted(r.daily_met + ' of ' + r.daily_judged, TM.level(TM.pct(r.daily_met, r.daily_judged), 100, 50)) : '—', 'num');
      cell(tr, f1(r.sprint_h) + ' h', 'num');
      cell(tr, r.no_estimate ? dotted(String(r.no_estimate), 'warn') : '0', 'num');
      return tr;
    }));
  });
  dash.draw('scorecard-rows', (tb) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(tb, d, 'the people')) return;
    if (!d.data.length) return TM.emptyRow(tb, 16, 'Nobody in view.');
    tb.replaceChildren(...d.data.map((r) => {
      const tr = document.createElement('tr'); tr.className = 'tm-click'; tr.title = 'Show only ' + r.person;
      tr.onclick = (ev) => { if (ev.target.closest('a')) return; dash.setParams({ person: dash.params().person === r.person ? null : r.person }); };
      cell(tr, r.person); cell(tr, r.group); cell(tr, f1(r.hours), 'num'); cell(tr, r.avg_day == null ? null : f1(r.avg_day), 'num');
      cell(tr, f1(r.capacity), 'num');
      cell(tr, r.capacity_pct == null ? null : dotted((r.variance > 0 ? '+' : '') + f1(r.variance) + ' h · ' + r.capacity_pct + '%', TM.level(r.capacity_pct, 100, 50)), 'num');
      cell(tr, r.off_hours ? f1(r.off_hours) : '0', 'num');
      cell(tr, dotted(String(r.days_below), r.days_below ? 'bad' : 'ok'), 'num');
      cell(tr, String(r.long_days), 'num');
      cell(tr, r.leave_hours ? f1(r.leave_hours) : '0', 'num');
      cell(tr, r.on_time_pct == null ? null : dotted(r.on_time_pct + '%', TM.level(r.on_time_pct, 90, 80)), 'num');
      cell(tr, r.tasks_done + ' / ' + r.tasks_planned, 'num');
      cell(tr, dotted(String(r.overdue), r.overdue ? 'warn' : 'ok'), 'num');
      cell(tr, r.quality_pct == null ? null : dotted(r.quality_pct + '%', TM.level(r.quality_pct, 95, 80)), 'num');
      const qc = cell(tr, r.qow_avg == null ? 'not rated' : dotted(f1(r.qow_avg) + ' / 10', TM.level(r.qow_avg, 8, 6)), 'num'); qc.title = r.qow_rated + ' of ' + r.tasks_planned + ' tasks rated';
      cell(tr, pill(r.status, r.status_level));
      return tr;
    }));
  });
})();

/* Hours: heatmap, weekly table, averages and weekly trend */
(function () {
  const { f1 } = TM;
  dash.draw('heatmap', (el) => {
    const d = dash.data('day_person'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    el.replaceChildren(); const rows = d.data; if (!rows.length) return TM.empty(el, 'No working day in this period yet.');
    const days = Array.from(new Set(rows.map((x) => x.date))).sort(), people = Array.from(new Set(rows.map((x) => x.person)));
    const W = el.clientWidth || 700; const label = (p) => TM.nameFor(p, W);
    const lw = Math.min(W * 0.4, 230, TM.textWidth(people.map(label)) + 14), top = 34;
    const cw = Math.max(24, Math.min(58, (W - lw - 8) / days.length)), ch = 28, H = top + people.length * ch + 4, SW = lw + cw * days.length + 4;
    const svg = d3.select(el).append('svg').attr('width', SW).attr('height', H).attr('role', 'img').attr('aria-label', 'Hours per person and day, coloured by band');
    const x = (s) => lw + days.indexOf(s) * cw, y = (p) => top + people.indexOf(p) * ch;
    const every = cw >= 40 ? 1 : 2;
    svg.append('g').selectAll('text').data(days.filter((_, i) => i % every === 0)).join('text').attr('class', 'tm-axis-label').attr('x', (s) => x(s) + cw / 2).attr('y', 13).attr('text-anchor', 'middle').text((s) => d3.utcFormat('%a')(TM.pd(s)));
    svg.append('g').selectAll('text').data(days.filter((_, i) => i % every === 0)).join('text').attr('class', 'tm-axis-label').attr('x', (s) => x(s) + cw / 2).attr('y', 27).attr('text-anchor', 'middle').text((s) => d3.utcFormat('%-d/%-m')(TM.pd(s)));
    svg.append('g').selectAll('text').data(people).join('text').attr('class', 'tm-axis-label').attr('x', lw - 8).attr('y', (p) => y(p) + ch / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text((p) => TM.fit(label(p), lw - 12));
    const t = TM.tip(el);
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.date) + 1).attr('y', (r) => y(r.person) + 1).attr('width', cw - 2).attr('height', ch - 2).attr('rx', 5)
      .style('fill', (r) => (!r.working_day && !r.hours) ? 'var(--color-border-line)' : TM.band(r.hours)).style('opacity', (r) => r.measured ? 1 : 0.55)
      .on('mousemove', (ev, r) => t.show(ev, [r.person, TM.fmtDay(TM.pd(r.date)) + (r.day_off ? ' (day off)' : r.working_day ? '' : ' (weekend)'), f1(r.hours) + ' h' + (r.measured ? '' : ' · imported history, not judged')])).on('mouseleave', () => t.hide());
    svg.append('g').selectAll('text').data(rows.filter((r) => r.hours)).join('text').attr('x', (r) => x(r.date) + cw / 2).attr('y', (r) => y(r.person) + ch / 2).attr('dy', '0.35em').attr('text-anchor', 'middle')
      .style('fill', 'var(--color-bg)').style('font-size', '11px').style('font-weight', 600).style('pointer-events', 'none').text((r) => d3.format('.1~f')(r.hours));
  });
  dash.draw('week-table', (el) => {
    const d = dash.data('week_person'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    el.replaceChildren(); if (!d.data.length) return TM.empty(el, 'No week in this period yet.');
    const weeks = Array.from(new Set(d.data.map((x) => x.week))).sort(), people = Array.from(new Set(d.data.map((x) => x.person)));
    const table = document.createElement('table'); table.className = 'tm-table';
    const head = document.createElement('tr'); ['Person', ...weeks.map((w) => 'Week of ' + TM.fmtShort(TM.pd(w))), 'Total'].forEach((h, i) => { const th = document.createElement('th'); th.textContent = h; if (i) th.className = 'num'; head.appendChild(th); });
    const thead = document.createElement('thead'); thead.appendChild(head); const tbody = document.createElement('tbody');
    people.forEach((p) => {
      const tr = document.createElement('tr'); TM.cell(tr, p); let tot = 0;
      weeks.forEach((w) => { const r = d.data.find((x) => x.person === p && x.week === w) || {}; tot += r.hours || 0;
        TM.cell(tr, r.work_days ? TM.dotted(f1(r.hours || 0) + ' h · ' + f1(r.avg_day || 0) + '/day', TM.level(r.avg_day, TM.CAP_H, TM.MIN_H)) : (r.hours ? f1(r.hours) + ' h' : '—'), 'num'); });
      TM.cell(tr, f1(tot) + ' h', 'num'); tbody.appendChild(tr);
    });
    table.append(thead, tbody); el.appendChild(table);
  });
  dash.draw('avg-chart', (el) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(el, d, 'the people')) return;
    const rows = d.data.filter((r) => r.avg_day != null).sort((a, b) => b.avg_day - a.avg_day).map((r) => ({ label: r.person, value: r.avg_day, valueLabel: f1(r.avg_day) + ' h', color: TM.band(r.avg_day),
      tip: [r.person, f1(r.avg_day) + ' h per working day', f1(r.hours) + ' h over ' + r.work_days + ' working days'] }));
    TM.hbars(el, rows, { aria: 'Average hours per working day by person', max: Math.max(TM.LONG_H, (d3.max(rows, (r) => r.value) || 0) * 1.02), refs: [{ v: TM.MIN_H, label: '4 h' }, { v: TM.CAP_H, label: '8 h' }], emptyMsg: 'No working day in this period yet.' });
  });
  dash.draw('trend-legend', (el) => {
    const d = dash.data('day_person'); if (d.status !== 'ok') { el.replaceChildren(); return; }
    const single = new Set(d.data.map((x) => x.person)).size === 1;
    const keys = single ? Array.from(new Set(d.data.map((x) => x.person))) : Array.from(new Set(d.data.map((x) => x.group))).sort().map((g) => 'Group ' + g);
    TM.legend(el, keys.map((k, i) => ({ label: k, color: dash.colors[i % dash.colors.length] })));
  });
  dash.draw('trend-chart', (el) => {
    const d = dash.data('day_person'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    el.replaceChildren(); const rows = d.data.filter((x) => x.working_day); if (!rows.length) return TM.empty(el, 'No working day in this period yet.');
    const single = new Set(rows.map((x) => x.person)).size === 1;
    const keyOf = (x) => single ? x.person : 'Group ' + x.group;
    const week = (s) => TM.add(s, -TM.dow(s));
    const series = Array.from(d3.group(rows, keyOf), ([k, v]) => ({ k, pts: Array.from(d3.rollup(v, (w) => d3.sum(w, (x) => x.hours) / w.length, (x) => week(x.date)), ([wk, avg]) => ({ wk, avg })).sort((a, b) => a.wk < b.wk ? -1 : 1) })).sort((a, b) => a.k < b.k ? -1 : 1);
    const weeks = Array.from(new Set(rows.map((x) => week(x.date)))).sort();
    if (weeks.length < 2) return TM.empty(el, 'Only one week in this period. Choose "Last 30 days", a month or custom dates to see the trend.');
    const W = el.clientWidth || 600, H = 240, m = { t: 14, r: 18, b: 36, l: 36 };
    const x = d3.scalePoint().domain(weeks).range([m.l, W - m.r]).padding(0.35);
    const y = d3.scaleLinear().domain([0, Math.max(TM.LONG_H, d3.max(series, (s) => d3.max(s.pts, (p) => p.avg)) || 0)]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Average hours per person per working day by week');
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)));
    const every = Math.ceil(weeks.length / Math.max(1, Math.floor((W - m.l - m.r) / 56)));
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(weeks.filter((_, i) => i % every === 0)).tickFormat((s) => TM.fmtShort(TM.pd(s))));
    [TM.MIN_H, TM.CAP_H].forEach((h) => svg.append('line').attr('class', 'tm-ref').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(h)).attr('y2', y(h)));
    const t = TM.tip(el);
    series.forEach((s, i) => {
      const c = dash.colors[i % dash.colors.length];
      if (series.length <= 3) svg.append('path').datum(s.pts).attr('class', 'tm-area').style('fill', 'color-mix(in srgb, ' + c + ' 12%, transparent)').attr('d', d3.area().x((p) => x(p.wk)).y0(H - m.b).y1((p) => y(p.avg)));
      svg.append('path').datum(s.pts).attr('class', 'tm-line').attr('fill', 'none').style('stroke', c).attr('stroke-width', 2.5).attr('d', d3.line().x((p) => x(p.wk)).y((p) => y(p.avg)));
      const lp = s.pts[s.pts.length - 1];
      svg.append('text').attr('class', 'tm-val').attr('x', x(lp.wk)).attr('y', y(lp.avg) - 10).attr('text-anchor', 'middle').style('fill', c).text(d3.format('.1f')(lp.avg));
      svg.append('g').selectAll('circle').data(s.pts).join('circle').attr('class', 'tm-pt').attr('cx', (p) => x(p.wk)).attr('cy', (p) => y(p.avg)).attr('r', 4.5).style('fill', c)
        .on('mousemove', (ev, p) => t.show(ev, [s.k, 'Week of ' + TM.fmtShort(TM.pd(p.wk)), d3.format(',.1f')(p.avg) + ' h per person per working day'])).on('mouseleave', () => t.hide());
    });
  });
})();

/* Logging */
(function () {
  const { f1, cell, pill, dotted } = TM;
  dash.draw('ontime-chart', (el) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(el, d, 'the logging')) return;
    const rows = d.data.filter((r) => r.on_time_pct != null).sort((a, b) => a.on_time_pct - b.on_time_pct).map((r) => ({ label: r.person, value: r.on_time_pct, valueLabel: r.on_time_pct + '%',
      color: TM.levelColor(TM.level(r.on_time_pct, 90, 80)), tip: [r.person, r.on_time_pct + '% on time', f1(r.late_hours) + ' of ' + f1(r.logged_hours) + ' h logged more than 2 days late', 'Average delay ' + f1(r.avg_delay) + ' days'] }));
    TM.hbars(el, rows, { aria: 'Share of hours logged on time by person', max: 100, tickFmt: (v) => v + '%', refs: [{ v: 80, label: '80%' }, { v: 90, label: '90%' }], emptyMsg: 'No hours were logged in this period yet.' });
  });
  dash.draw('delay-chart', (el) => {
    const d = dash.data('delay_buckets'); if (!TM.waitOrFail(el, d, 'the logging')) return;
    const rows = d.data.map((r) => ({ label: r.bucket, value: r.hours, valueLabel: f1(r.hours) + ' h', color: r.late ? 'var(--color-warn)' : dash.colors[0], tip: [r.bucket + ' after the work', f1(r.hours) + ' h in ' + r.entries + ' entries'] }));
    if (!d3.sum(rows, (r) => r.value)) return TM.empty(el, 'No hours were logged in this period yet.');
    TM.hbars(el, rows, { aria: 'Hours logged by delay after the work day', tickFmt: (v) => v + ' h' });
  });
  dash.draw('logtable-rows', (tb) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(tb, d, 'the logging')) return;
    if (!d.data.length) return TM.emptyRow(tb, 8, 'Nobody in view.');
    tb.replaceChildren(...d.data.map((r) => {
      const tr = document.createElement('tr');
      cell(tr, r.person); cell(tr, String(r.entries), 'num'); cell(tr, r.via_skill_pct == null ? null : r.via_skill_pct + '%', 'num');
      cell(tr, r.on_time_pct == null ? null : dotted(r.on_time_pct + '%', TM.level(r.on_time_pct, 90, 80)), 'num');
      cell(tr, r.avg_delay == null ? null : f1(r.avg_delay), 'num');
      cell(tr, dotted(String(r.corrections), r.corrections ? 'warn' : 'ok'), 'num');
      cell(tr, dotted(String(r.future_dated), r.future_dated ? 'bad' : 'ok'), 'num');
      cell(tr, r.last_logged);
      return tr;
    }));
  });
  dash.draw('issues-rows', (tb) => {
    const d = dash.data('log_issues'); if (!TM.waitOrFail(tb, d, 'the logging')) return;
    if (!d.data.length) return TM.emptyRow(tb, 7, 'Nothing to check in this period.');
    tb.replaceChildren(...d.data.slice(0, 200).map((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.entry);
      cell(tr, r.saved_at); cell(tr, r.person); cell(tr, TM.taskLink(r.task_id, r.task));
      cell(tr, r.work_date); cell(tr, f1(r.hours), 'num'); cell(tr, r.issue === 'Hours removed' || r.delay_days < 0 ? '—' : String(r.delay_days), 'num'); cell(tr, pill(r.issue, r.level));
      return tr;
    }));
  });
})();

/* Work & quality */
(function () {
  const { f1, cell, pill, dotted } = TM;
  const STATES = ['Done', 'In Progress', 'Committed', 'To Do', 'New'];
  const stateColor = (s, i) => s === 'Done' ? 'var(--color-ok)' : s === 'In Progress' ? dash.colors[0] : s === 'To Do' || s === 'New' ? 'var(--cds-chart-muted)' : dash.colors[(i + 2) % dash.colors.length];
  function stateKeys(rows) { const all = Array.from(new Set(rows.map((t) => t.state))); return all.sort((a, b) => (STATES.indexOf(a) + 1 || 99) - (STATES.indexOf(b) + 1 || 99)).map((k, i) => ({ key: k, color: stateColor(k, i) })); }
  dash.draw('state-legend', (el) => { const d = dash.data('task_list'); if (d.status !== 'ok') { el.replaceChildren(); return; } TM.legend(el, stateKeys(d.data).map((k) => ({ label: k.key, color: k.color }))); });
  dash.draw('state-chart', (el) => {
    const d = dash.data('task_list'); if (!TM.waitOrFail(el, d, 'the tasks')) return;
    const keys = stateKeys(d.data);
    const rows = Array.from(d3.group(d.data, (t) => t.person), ([person, v]) => ({ label: person, parts: keys.map((k) => ({ key: k.key, value: v.filter((t) => t.state === k.key).length })) })).sort((a, b) => a.label < b.label ? -1 : 1);
    TM.hstack(el, rows, keys, { aria: 'Tasks due in the period by state and person', unit: '', emptyMsg: 'No tasks are due in this period.' });
  });
  dash.draw('estimate-legend', (el) => { TM.legend(el, [{ label: 'Completed h', color: dash.colors[0] }, { label: 'Remaining h', color: 'var(--cds-chart-muted)' }, { label: 'Estimate (black tick)', color: 'var(--color-fg)' }]); });
  dash.draw('estimate-chart', (el) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(el, d, 'the tasks')) return;
    const rows = d.data.filter((r) => r.tasks_planned).map((r) => ({ label: r.person, est: r.estimate, parts: [{ key: 'Completed', value: r.completed || 0 }, { key: 'Remaining', value: r.remaining || 0 }] }));
    TM.hstack(el, rows, [{ key: 'Completed', color: dash.colors[0] }, { key: 'Remaining', color: 'var(--cds-chart-muted)' }], { aria: 'Completed and remaining hours against the estimate by person', unit: ' h', emptyMsg: 'No tasks are due in this period.' });
    const svg = d3.select(el).select('svg'); if (svg.empty() || !rows.length) return;
    const W = +svg.attr('width'); const labels = rows.map((r) => TM.nameFor(r.label, W));
    const lw = Math.max(60, Math.min(W * 0.38, 230, TM.textWidth(labels) + 14));
    const tot = (r) => d3.sum(r.parts, (p) => p.value); const vw = Math.min(80, TM.textWidth(rows.map((r) => f1(tot(r)) + ' h')) + 12);
    const max = (d3.max(rows, tot) || 1) * 1.02; const x = d3.scaleLinear().domain([0, max]).range([lw, Math.max(lw + 40, W - vw)]);
    rows.forEach((r, i) => { if (r.est && r.est <= max) svg.append('line').attr('x1', x(r.est)).attr('x2', x(r.est)).attr('y1', i * 30 - 3).attr('y2', i * 30 + 25).style('stroke', 'var(--color-fg)').attr('stroke-width', 2); });
  });
  dash.draw('overdue-rows', (tb) => {
    const d = dash.data('overdue_list'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    if (!d.data.length) return TM.emptyRow(tb, 8, 'No overdue open tasks for the people in view.');
    tb.replaceChildren(...d.data.slice(0, 200).map((r) => {
      const tr = document.createElement('tr');
      cell(tr, r.due); cell(tr, dotted(String(r.days_late), r.days_late > 7 ? 'bad' : 'warn'), 'num'); cell(tr, r.person); cell(tr, TM.taskLink(r.id, r.title));
      cell(tr, r.project); cell(tr, r.sprint); cell(tr, pill(r.state, r.state === 'In Progress' ? 'warn' : 'none')); cell(tr, f1(r.remaining), 'num');
      return tr;
    }));
  });
  dash.draw('qow-chart', (el) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(el, d, 'the tasks')) return;
    const rows = d.data.filter((r) => r.qow_avg != null).sort((a, b) => b.qow_avg - a.qow_avg).map((r) => ({ label: r.person, value: r.qow_avg, valueLabel: f1(r.qow_avg),
      color: TM.levelColor(TM.level(r.qow_avg, 8, 6)), tip: [r.person, 'Quality of work ' + f1(r.qow_avg) + ' / 10', r.qow_rated + ' of ' + r.tasks_planned + ' tasks due rated', r.qow_low ? r.qow_low + ' rated below 6' : 'none rated below 6'] }));
    TM.hbars(el, rows, { aria: 'Average quality of work rating by person', max: 10, refs: [{ v: 6, label: '6' }, { v: 8, label: '8' }],
      emptyMsg: 'No task due in this period has a Quality of Work rating yet. Seniors set it on the task in Azure DevOps (field Quality Of Work, 0 to 10).' });
  });
  dash.draw('quality-rows', (tb) => {
    const d = dash.data('people_period'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    if (!d.data.length) return TM.emptyRow(tb, 9, 'Nobody in view.');
    const q = (v) => v == null ? null : dotted(v + '%', TM.level(v, 95, 80));
    tb.replaceChildren(...d.data.map((r) => {
      const tr = document.createElement('tr');
      cell(tr, r.person); cell(tr, String(r.tasks_planned), 'num');
      ['q_description', 'q_estimate', 'q_activity', 'q_milestone', 'q_sprint', 'quality_pct'].forEach((k) => cell(tr, q(r[k]), 'num'));
      cell(tr, r.gaps);
      return tr;
    }));
  });
})();

/* Activity, projects and the task list */
(function () {
  const { f1, cell, pill, dotted } = TM;
  dash.draw('act-legend', (el) => {
    const d = dash.data('activity_person'); if (d.status !== 'ok') { el.replaceChildren(); return; }
    const tot = d3.rollup(d.data, (v) => d3.sum(v, (x) => x.hours), (x) => x.activity);
    const acts = Array.from(tot.keys()).sort((a, b) => tot.get(b) - tot.get(a));
    TM.legend(el, acts.map((a, i) => ({ label: a + ' · ' + f1(tot.get(a)) + ' h', color: dash.colors[i % dash.colors.length] })));
  });
  dash.draw('act-chart', (el) => {
    const d = dash.data('activity_person'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    const tot = d3.rollup(d.data, (v) => d3.sum(v, (x) => x.hours), (x) => x.activity);
    const acts = Array.from(tot.keys()).sort((a, b) => tot.get(b) - tot.get(a));
    const keys = acts.map((a, i) => ({ key: a, color: dash.colors[i % dash.colors.length] }));
    const rows = Array.from(d3.group(d.data, (x) => x.person), ([person, v]) => ({ label: person, parts: acts.map((a) => ({ key: a, value: d3.sum(v.filter((x) => x.activity === a), (x) => x.hours) })) })).sort((a, b) => a.label < b.label ? -1 : 1);
    TM.hstack(el, rows, keys, { aria: 'Share of hours by activity type for each person', share: true, unit: ' h', emptyMsg: 'No hours were logged in this period.' });
  });
  dash.draw('proj-chart', (el) => {
    const d = dash.data('project_hours'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    const rows = d.data.slice(0, 15).map((r) => ({ label: r.project, value: r.hours, valueLabel: f1(r.hours) + ' h', color: dash.colors[0],
      tip: [r.project, f1(r.hours) + ' h', r.tasks + ' tasks, ' + r.people + (r.people > 1 ? ' people' : ' person')] }));
    TM.hbars(el, rows, { aria: 'Hours by project', tickFmt: (v) => v + ' h', emptyMsg: 'No hours were logged in this period.' });
  });
  dash.draw('tasks-count', (el) => {
    const d = dash.data('task_list'); if (d.status !== 'ok') { el.textContent = '—'; return; }
    const n = d.data.length, done = d.data.filter((t) => t.state === 'Done').length, st = dash.params().status || '';
    el.textContent = (st ? TM.STATUS_LABEL[st] + ': ' : '') + n + ' task' + (n === 1 ? '' : 's') + ', ' + done + ' done' + (n > 300 ? '. Showing the 300 newest; narrow the period, person, status or search to see others.' : '.');
  });
  dash.draw('tasks-rows', (tb) => {
    const d = dash.data('task_list'); if (!TM.waitOrFail(tb, d, 'the tasks')) return;
    if (!d.data.length) return TM.emptyRow(tb, 12, 'No tasks are due in this period for the people in view.');
    tb.replaceChildren(...d.data.slice(0, 300).map((r) => {
      const tr = document.createElement('tr');
      cell(tr, r.due); cell(tr, r.person); cell(tr, TM.taskLink(r.id, r.title));
      cell(tr, r.project); cell(tr, r.milestone); cell(tr, r.activity);
      cell(tr, pill(r.state, r.state === 'Done' ? 'ok' : r.state === 'In Progress' ? 'warn' : 'none'));
      cell(tr, f1(r.estimate), 'num'); cell(tr, f1(r.completed), 'num'); cell(tr, f1(r.remaining), 'num');
      cell(tr, r.qow == null ? null : dotted(String(r.qow), TM.level(r.qow, 8, 6)), 'num');
      cell(tr, r.gaps ? dotted(r.gaps, 'warn') : null);
      return tr;
    }));
  });
})();

/* Quarterly */
(function () {
  const { f1, f0, cell, pill, dotted } = TM;
  const qk = () => { const d = dash.data('quarter_kpi'); return d.status === 'ok' && d.data && d.data[0] ? d.data[0] : null; };
  const monthName = (m) => d3.utcFormat('%B')(TM.pd(m + '-01'));
  dash.draw('quarter-options', (sel) => {
    const d = dash.data('hours'); const now = TM.quarter('');
    const first = d.status === 'ok' ? (d3.min(d.data, (h) => h.date) || now.from) : now.from;
    const keys = []; let k = TM.quarter(first.slice(0, 4) + '-Q' + (Math.floor((+first.slice(5, 7) - 1) / 3) + 1)).prevKey;   /* one quarter before the data, to show it is empty */
    for (let i = 0; i < 12; i++) { keys.push(k); if (k === now.key) break; const y = +k.slice(0, 4), q = +k.slice(-1); k = q === 4 ? (y + 1) + '-Q1' : y + '-Q' + (q + 1); }
    sel.replaceChildren(...keys.slice().reverse().map((x) => new Option(TM.quarter(x).label + (x === now.key ? ' (current)' : ''), x)));
    sel.value = dash.params().quarter || now.key;
    sel.onchange = () => dash.setParams({ quarter: sel.value === now.key ? null : sel.value });
  });
  dash.draw('q-label', (el) => { const k = qk(); el.textContent = k ? k.label + ' · ' + TM.fmtShort(TM.pd(k.from)) + ' to ' + TM.fmtShort(TM.pd(k.to)) : '—'; });
  dash.draw('q-compare', (el) => { const k = qk(); el.textContent = k ? (k.end < k.from ? 'Not started yet' : 'Counted to ' + TM.fmtShort(TM.pd(k.end)) + ' · compared with ' + k.prev_label + ' (' + TM.fmtShort(TM.pd(k.prev_from)) + ' to ' + TM.fmtShort(TM.pd(k.prev_end)) + ')') : '—'; });
  dash.draw('q-coverage', (el) => {
    const k = qk(); if (!k) { el.textContent = '—'; return; }
    const fd = k.first_data;
    el.textContent = !fd ? 'No hours in the data yet.' : k.to < fd ? 'No data for ' + k.label + ': Azure DevOps holds hours only from ' + TM.fmtDay(TM.pd(fd)) + ', when the team started logging there. Choose a later quarter.'
      : k.from < fd ? 'Azure DevOps holds hours from ' + TM.fmtDay(TM.pd(fd)) + '. Days up to 3 Oct 2026 are imported history (standard hours, not judged); the 4 h check counts from 4 Oct 2026.' + (k.prev_end < fd ? ' The previous quarter has no data, so there is no comparison.' : '')
      : 'Days up to 3 Oct 2026 are imported history; the 4 h check counts from 4 Oct 2026.';
  });
  function qtext(name, get) { dash.draw(name, (el) => { const k = qk(); const v = k ? get(k) : null; el.textContent = v == null ? '—' : v; }); }
  qtext('qk-hours', (k) => f1(k.hours));
  qtext('qk-avg', (k) => k.avg_day == null ? 'n/a' : f1(k.avg_day) + ' h');
  qtext('qk-base', (k) => k.capacity_pct == null ? 'n/a' : k.capacity_pct + '%');
  qtext('qk-base-h', (k) => f0(k.capacity));
  qtext('qk-var', (k) => (k.variance > 0 ? '+' : '') + f1(k.variance));
  qtext('qk-off', (k) => f1(k.off_hours || 0));
  qtext('qk-compliance', (k) => k.compliance_pct == null ? 'n/a' : k.compliance_pct + '%');
  qtext('qk-done', (k) => k.done_pct == null ? 'n/a' : k.done_pct + '%');
  qtext('qk-done-n', (k) => f0(k.tasks_done));
  qtext('qk-due-n', (k) => f0(k.tasks_planned));
  function qchange(name, a, b, unit) {
    dash.draw(name, (el) => {
      const k = qk(); el.className = 'tm-chg'; if (!k) { el.textContent = '—'; return; }
      if (k[a] == null || k[b] == null || (a === 'hours' && !k[b])) { el.textContent = 'No comparison with ' + k.prev_label; el.classList.add('tm-flat'); return; }
      const d = Math.round((k[a] - k[b]) * 10) / 10;
      el.textContent = (d > 0 ? '▲ +' : d < 0 ? '▼ −' : '± ') + f1(Math.abs(d)) + unit + ' vs ' + k.prev_label + ' (same days)';
      el.classList.add(d === 0 ? 'tm-flat' : d > 0 ? 'tm-good' : 'tm-bad');
    });
  }
  qchange('qc-hours', 'hours', 'hours_prev', ' h');
  qchange('qc-base', 'capacity_pct', 'capacity_pct_prev', ' pts');
  qchange('qc-done', 'done_pct', 'done_pct_prev', ' pts');
  dash.draw('qm-legend', (el) => {
    const d = dash.data('quarter_month'); if (d.status !== 'ok') { el.replaceChildren(); return; }
    const months = Array.from(new Set(d.data.map((x) => x.month))).sort();
    TM.legend(el, months.map((m, i) => ({ label: monthName(m) + ' · ' + f1(d3.sum(d.data.filter((x) => x.month === m), (x) => x.hours)) + ' h', color: dash.colors[i % dash.colors.length] })));
  });
  dash.draw('qm-chart', (el) => {
    const d = dash.data('quarter_month'); if (!TM.waitOrFail(el, d, 'the hours')) return;
    el.replaceChildren(); const rows = d.data;
    if (!d3.sum(rows, (x) => x.hours)) return TM.empty(el, 'No hours in this quarter. The data holds hours from July 2026.');
    const months = Array.from(new Set(rows.map((x) => x.month))).sort(), people = Array.from(new Set(rows.map((x) => x.person)));
    const W = el.clientWidth || 600, bh = 9, gap = 12, gh = months.length * (bh + 2);
    const labels = people.map((p) => TM.nameFor(p, W)); const lw = Math.max(60, Math.min(W * 0.38, 230, TM.textWidth(labels) + 14));
    const max = (d3.max(rows, (x) => x.hours) || 1) * 1.05, vw = 46, x = d3.scaleLinear().domain([0, max]).range([lw, Math.max(lw + 40, W - vw)]);
    const H = people.length * (gh + gap) + 28;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Hours per person by month of the quarter');
    svg.append('g').attr('class', 'tm-gridline').attr('transform', `translate(0,${H - 24})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - lw - vw) / 80))).tickSize(-(H - 24)).tickFormat((v) => v + ' h'));
    const t = TM.tip(el);
    people.forEach((p, i) => {
      const g = svg.append('g').attr('transform', `translate(0,${i * (gh + gap)})`);
      g.append('text').attr('class', 'tm-axis-label').attr('x', lw - 8).attr('y', gh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(TM.fit(labels[i], lw - 12));
      months.forEach((m, j) => {
        const r = rows.find((x) => x.person === p && x.month === m) || { hours: 0 };
        g.append('rect').attr('x', lw).attr('y', j * (bh + 2)).attr('height', bh).attr('rx', 3).attr('width', Math.max(0, x(r.hours) - lw)).style('fill', dash.colors[j % dash.colors.length])
          .on('mousemove', (ev) => t.show(ev, [p, monthName(m) + ': ' + f1(r.hours) + ' h'])).on('mouseleave', () => t.hide());
        if (r.hours) g.append('text').attr('class', 'tm-axis-label').style('font-size', '10px').attr('x', x(r.hours) + 4).attr('y', j * (bh + 2) + bh / 2).attr('dy', '0.35em').text(f1(r.hours));
      });
    });
  });
  const Q_COLS = (k) => [['person', 'Person'], ['group', 'Group'], ['m1', 'M1'], ['m2', 'M2'], ['m3', 'M3'], ['hours', 'Quarter h'], ['capacity', 'Baseline h'], ['variance', 'vs baseline'], ['off_hours', 'Fri/Sat h'], ['prev_hours', 'Prev. quarter h'], ['change_pct', 'Change'],
    ['avg_day', 'Avg / day'], ['days_below', 'Days < 4 h'], ['leave_hours', 'Leave h'], ['on_time_pct', 'On time'], ['tasks_done', 'Tasks done'], ['done_pct', 'Done %'], ['quality_pct', 'Quality'], ['meeting_pct', 'Meetings'], ['top_project', 'Main project']];
  dash.draw('q-head', (tr) => {
    const k = qk(); const months = k ? TM.quarter(k.key).months : [];
    tr.replaceChildren(...Q_COLS(k).map(([f, l]) => { const th = document.createElement('th'); th.dataset.field = f; th.textContent = /^m\d$/.test(f) && months.length ? monthName(months[+f.slice(1) - 1]) : f === 'prev_hours' && k ? k.prev_label + ' h' : l; if (!['person', 'group', 'top_project'].includes(f)) th.className = 'num'; return th; }));
  });
  dash.draw('q-rows', (tb) => {
    const d = dash.data('quarter_person'); if (!TM.waitOrFail(tb, d, 'the quarter')) return;
    if (!d.data.length) return TM.emptyRow(tb, 20, 'Nobody in view.');
    tb.replaceChildren(...d.data.map((r) => {
      const tr = document.createElement('tr'); tr.className = 'tm-click'; tr.title = 'Show only ' + r.person;
      tr.onclick = () => dash.setParams({ person: dash.params().person === r.person ? null : r.person });
      cell(tr, r.person); cell(tr, r.group);
      ['m1', 'm2', 'm3'].forEach((m) => cell(tr, r[m] ? f1(r[m]) : '—', 'num'));
      cell(tr, f1(r.hours), 'num'); cell(tr, f1(r.capacity), 'num');
      cell(tr, r.capacity_pct == null ? null : dotted((r.variance > 0 ? '+' : '') + f1(r.variance) + ' h · ' + r.capacity_pct + '%', TM.level(r.capacity_pct, 100, 50)), 'num');
      cell(tr, r.off_hours ? f1(r.off_hours) : '0', 'num');
      cell(tr, r.prev_hours ? f1(r.prev_hours) : '—', 'num');
      cell(tr, r.change_pct == null ? '—' : dotted((r.change_pct > 0 ? '+' : '') + r.change_pct + '%', r.change_pct >= 0 ? 'ok' : r.change_pct > -20 ? 'warn' : 'bad'), 'num');
      cell(tr, r.avg_day == null ? null : dotted(f1(r.avg_day), TM.level(r.avg_day, TM.CAP_H, TM.MIN_H)), 'num');
      cell(tr, dotted(String(r.days_below), r.days_below ? 'bad' : 'ok'), 'num');
      cell(tr, r.leave_hours ? f1(r.leave_hours) : '0', 'num');
      cell(tr, r.on_time_pct == null ? null : dotted(r.on_time_pct + '%', TM.level(r.on_time_pct, 90, 80)), 'num');
      cell(tr, r.tasks_done + ' / ' + r.tasks_planned, 'num');
      cell(tr, r.done_pct == null ? null : r.done_pct + '%', 'num');
      cell(tr, r.quality_pct == null ? null : dotted(r.quality_pct + '%', TM.level(r.quality_pct, 95, 80)), 'num');
      cell(tr, r.meeting_pct == null ? null : r.meeting_pct + '%', 'num');
      cell(tr, r.top_project ? r.top_project + ' (' + f1(r.top_project_hours) + ' h)' : null);
      return tr;
    }));
  });
})();

/* Design v3 drawings: health rings, headline, nav counts, Needs attention, People cards */
(function () {
  const { f1, f0 } = TM;
  const K = () => { const d = dash.data('team_kpi'); return d.status === 'ok' && d.data && d.data[0] ? d.data[0] : null; };
  const css = (n) => getComputedStyle(document.getElementById('tm') || document.documentElement).getPropertyValue(n).trim();
  function ring(el, pct, color, size, stroke, label, sub) {
    el.replaceChildren();
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = pct == null ? 0 : Math.max(0, Math.min(100, pct));
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${size} ${size}`).attr('aria-hidden', 'true');
    svg.append('circle').attr('class', 'tm-ring-track').attr('cx', size / 2).attr('cy', size / 2).attr('r', r).attr('stroke-width', stroke);
    svg.append('circle').attr('class', 'tm-arc').attr('cx', size / 2).attr('cy', size / 2).attr('r', r).attr('stroke-width', stroke)
      .style('stroke', color).attr('stroke-dasharray', c).attr('stroke-dashoffset', c * (1 - v / 100)).attr('transform', `rotate(-90 ${size / 2} ${size / 2})`);
    const box = document.createElement('div'); box.className = 'tm-ring-val';
    const b = document.createElement('b'); b.textContent = pct == null ? 'n/a' : pct + '%'; box.appendChild(b);
    if (sub) { const s = document.createElement('span'); s.textContent = sub; box.appendChild(s); }
    el.appendChild(box); el.setAttribute('aria-label', label + ': ' + (pct == null ? 'not available' : pct + ' percent'));
  }
  const tone = (v, g, w) => v == null ? 'var(--tm-side-muted)' : v >= g ? 'var(--tm-ring-ok)' : v >= w ? 'var(--tm-ring-warn)' : 'var(--tm-ring-bad)';
  dash.draw('hero-ring', (el) => { const k = K(); ring(el, k ? k.capacity_pct : null, 'var(--tm-teal-hi)', 168, 14, 'Hours as a share of the 8 h baseline', 'of 8 h baseline'); });
  dash.draw('mini-compliance', (el) => { const k = K(); ring(el, k ? k.compliance_pct : null, tone(k && k.compliance_pct, 95, 80), 92, 9, 'Days at 4 h or more'); });
  dash.draw('mini-ontime', (el) => { const k = K(); ring(el, k ? k.on_time_pct : null, tone(k && k.on_time_pct, 90, 75), 92, 9, 'Hours logged on time'); });
  dash.draw('mini-quality', (el) => { const k = K(); ring(el, k ? k.quality_pct : null, tone(k && k.quality_pct, 90, 75), 92, 9, 'Task data quality'); });
  const txt = (name, get) => dash.draw(name, (el) => { const k = K(); const v = k ? get(k) : null; el.textContent = v == null ? '—' : v; });
  txt('h-work', (k) => f1(k.workday_hours));
  txt('h-base', (k) => f0(k.capacity));
  txt('h-label', (k) => k.label);
  dash.draw('hero-tag', (el) => {
    const k = K(), pp = dash.data('people_period'); el.className = 'tm-tag';
    if (!k) { el.textContent = '—'; return; }
    const need = pp.status === 'ok' ? pp.data.filter((r) => r.status_level === 'bad' || r.status_level === 'warn').length : 0;
    const base = k.capacity_pct == null ? 'No working day yet' : k.capacity_pct >= 100 ? 'At or above baseline' : 'Below baseline';
    el.textContent = base + (need ? ' · ' + need + (need > 1 ? ' people need' : ' person needs') + ' attention' : ' · everyone on track');
    el.classList.add(k.capacity_pct != null && k.capacity_pct >= 100 && !need ? 'ok' : (k.days_below ? 'bad' : 'warn'));
  });
  function hchange(name, field) {
    dash.draw(name, (el) => {
      const k = K(); el.className = 'tm-chg';
      if (!k || k[field] == null || k[field + '_prev'] == null) { el.textContent = 'no comparison'; el.classList.add('tm-flat'); return; }
      const d = Math.round((k[field] - k[field + '_prev']) * 10) / 10;
      el.textContent = (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '± ') + f1(Math.abs(d)) + ' pts';
      el.classList.add(d === 0 ? 'tm-flat' : d > 0 ? 'tm-good' : 'tm-bad');
    });
  }
  hchange('hc-compliance', 'compliance_pct'); hchange('hc-ontime', 'on_time_pct'); hchange('hc-quality', 'quality_pct');
  dash.draw('nav-below', (el) => { const k = K(); const n = k ? k.days_below : 0; el.textContent = n ? String(n) : ''; el.hidden = !n; el.title = n ? n + ' working day(s) below 4 h' : ''; });
  dash.draw('nav-overdue', (el) => { const k = K(); const n = k ? k.overdue : 0; el.textContent = n ? String(n) : ''; el.hidden = !n; el.title = n ? n + ' overdue open task(s)' : ''; });

  const initials = (n) => String(n).split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
  const groupColor = (rows) => { const gs = Array.from(new Set(rows.map((r) => r.group))).sort(); return (g) => dash.colors[Math.max(0, gs.indexOf(g)) % dash.colors.length]; };
  const LV = { ok: 'ok', warn: 'warn', bad: 'bad', none: 'none' };
  function avatar(name, color) { const a = document.createElement('span'); a.className = 'tm-av'; a.textContent = initials(name); a.style.background = color; a.setAttribute('aria-hidden', 'true'); return a; }
  function chip(text, level) { const c = document.createElement('span'); c.className = 'tm-pill ' + (LV[level] || 'none'); c.textContent = text; return c; }
  const focus = (person) => dash.setParams({ person: dash.params().person === person ? null : person });

  dash.draw('attention-list', (el) => {
    const d = dash.data('people_period'); el.classList.toggle('dash-skeleton', d.status === 'loading'); el.replaceChildren();
    if (d.status !== 'ok') return;
    const col = groupColor(d.data);
    const rows = d.data.filter((r) => r.status_level === 'bad' || r.status_level === 'warn')
      .sort((a, b) => (b.status_level === 'bad') - (a.status_level === 'bad') || b.days_below - a.days_below || b.overdue - a.overdue || (a.capacity_pct || 0) - (b.capacity_pct || 0));
    if (!rows.length) { const li = document.createElement('li'); li.className = 'tm-att-empty'; li.textContent = 'Everyone in view is on track for this period.'; el.appendChild(li); return; }
    rows.forEach((r) => {
      const li = document.createElement('li'); const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tm-att-row'; btn.onclick = () => focus(r.person);
      const mid = document.createElement('span'); mid.className = 'tm-att-txt';
      const b = document.createElement('b'); b.textContent = r.person;
      const why = [r.days_below ? r.days_below + ' day' + (r.days_below > 1 ? 's' : '') + ' below 4 h' : null, r.overdue ? r.overdue + ' overdue task' + (r.overdue > 1 ? 's' : '') : null,
        r.on_time_pct != null && r.on_time_pct < 80 ? r.on_time_pct + '% logged on time' : null, r.corrections ? r.corrections + ' correction' + (r.corrections > 1 ? 's' : '') : null,
        r.future_dated ? r.future_dated + ' future-dated' : null, r.gaps].filter(Boolean).join(' · ') || r.status;
      const s = document.createElement('small'); s.textContent = why; mid.append(b, s);
      btn.append(avatar(r.person, col(r.group)), mid, chip(r.capacity_pct == null ? 'n/a' : r.capacity_pct + '%', r.capacity_pct == null ? 'none' : r.capacity_pct >= 100 ? 'ok' : r.capacity_pct >= 50 ? 'warn' : 'bad'));
      li.appendChild(btn); el.appendChild(li);
    });
  });

  dash.draw('people-cards', (el) => {
    const d = dash.data('people_period'), dp = dash.data('day_person'); el.classList.toggle('dash-skeleton', d.status === 'loading'); el.replaceChildren();
    if (d.status !== 'ok') return;
    if (!d.data.length) { const e = document.createElement('p'); e.className = 'tm-empty'; e.textContent = 'No one in view.'; el.appendChild(e); return; }
    const col = groupColor(d.data); const days = dp.status === 'ok' ? dp.data : [];
    const sel = dash.params().person;
    d.data.forEach((r) => {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'tm-pc' + (sel === r.person ? ' is-on' : ''); card.onclick = () => focus(r.person);
      card.setAttribute('aria-pressed', String(sel === r.person));
      const h = document.createElement('span'); h.className = 'tm-pc-h';
      const nm = document.createElement('span'); nm.className = 'tm-pc-name'; const b = document.createElement('b'); b.textContent = r.person; const g = document.createElement('small'); g.textContent = 'Group ' + r.group + (r.days_off ? ' · ' + r.days_off + ' day' + (r.days_off > 1 ? 's' : '') + ' off' : ''); nm.append(b, g);
      h.append(avatar(r.person, col(r.group)), nm, chip(r.status, r.status_level));
      const m = document.createElement('span'); m.className = 'tm-pc-m';
      const l = document.createElement('span'); const hb = document.createElement('b'); hb.textContent = f1(r.workday_hours || 0) + ' h'; l.append(hb, document.createTextNode(' of ' + f0(r.capacity) + ' h'));
      const rp = document.createElement('span'); rp.textContent = r.capacity_pct == null ? '—' : r.capacity_pct + '%'; m.append(l, rp);
      const bar = document.createElement('span'); bar.className = 'tm-bar-h'; const fill = document.createElement('i');
      const p = r.capacity_pct || 0; fill.style.width = Math.min(100, p) + '%'; fill.style.background = p >= 100 ? 'var(--color-ok)' : p >= 50 ? 'var(--color-warn)' : 'var(--color-bad)'; bar.appendChild(fill);
      const mine = days.filter((x) => x.person === r.person && (x.working_day || x.day_off || x.hours > 0));
      const dd = document.createElement('span'); dd.className = 'tm-days'; dd.style.setProperty('--n', Math.max(1, mine.length));
      mine.forEach((x) => { const s = document.createElement('span');
        const lab = TM.fmtDay(TM.pd(x.date));
        if (x.day_off) { s.className = 'off'; s.textContent = 'off'; s.title = lab + ': day off' + (x.hours ? ' (' + f1(x.hours) + ' h logged)' : ''); }
        else { s.textContent = f1(x.hours); s.title = lab + ': ' + f1(x.hours) + ' h' + (x.working_day ? '' : ' (weekend)') + (x.measured ? '' : ' · imported history');
          s.style.background = !x.working_day ? 'var(--tm-off)' : x.hours < TM.MIN_H ? 'var(--color-bad)' : x.hours < TM.CAP_H ? 'var(--color-warn)' : 'var(--color-ok)';
          if (!x.working_day) s.className = 'off'; }
        dd.appendChild(s); });
      const f = document.createElement('span'); f.className = 'tm-pc-f';
      [['Quality of work', r.qow_avg == null ? '—' : f1(r.qow_avg) + '/10'], ['On time', r.on_time_pct == null ? '—' : r.on_time_pct + '%'], ['Tasks', f0(r.tasks_done) + '/' + f0(r.tasks_planned)], ['Data', r.quality_pct == null ? '—' : r.quality_pct + '%']].forEach(([a, v]) => {
        const s = document.createElement('span'); s.textContent = a + ' '; const bb = document.createElement('b'); bb.textContent = v; s.appendChild(bb); f.appendChild(s); });
      card.append(h, m, bar, dd, f); el.appendChild(card);
    });
  });
})();
