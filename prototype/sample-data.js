/* Sample data, made by code. No real person, project, task or hour is in this file.
   It builds the same five data sets the dashboard gets from Azure DevOps:
   people, sprints, tasks, hours and logging. The day is fixed, so the demo always looks the same. */
window.DEMO_TODAY = '2026-12-16';
window.SAMPLE = (function () {
  const START = '2026-07-01', MONITOR = '2026-10-04', EVIDENCE = '2026-11-01', TODAY = window.DEMO_TODAY;
  let seed = 20261216;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)], half = (v) => Math.round(v * 2) / 2;
  const bell = (m, s) => m + s * (rnd() + rnd() + rnd() - 1.5) * 1.6;
  const add = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  /* h: hours a day, late: share logged late, gap: share of tasks with missing details, plan: how much is planned on Sunday, q: quality of work */
  const TEAM = [
    { person: 'Lina Carter', group: 'A', level: 'Senior', h: 8.4, late: 0.02, gap: 0.01, plan: 1.05, add: 0.95, via: 0.9, q: 9, projects: [0, 2] },
    { person: 'Omar Reed', group: 'A', level: 'Mid-level', h: 7.6, late: 0.05, gap: 0.04, plan: 0.9, add: 0.8, via: 0.7, q: 8, projects: [0, 3] },
    { person: 'Sara Novak', group: 'A', level: 'Junior', h: 7.1, late: 0.08, gap: 0.08, plan: 0.75, add: 0.6, via: 0.6, q: 7.2, projects: [2, 5] },
    { person: 'Adam Hughes', group: 'B', level: 'Senior', h: 8.7, late: 0.03, gap: 0.02, plan: 1.1, add: 0.9, via: 0.85, q: 8.8, projects: [1, 4] },
    { person: 'Maya Ellis', group: 'B', level: 'Mid-level', h: 8.1, late: 0.04, gap: 0.03, plan: 1, add: 0.85, via: 0.8, q: 8.4, projects: [1, 6] },
    { person: 'Karim Stone', group: 'B', level: 'Junior', h: 6, late: 0.28, gap: 0.12, plan: 0.55, add: 0.45, via: 0.35, q: 6.3, projects: [4, 6] },
    { person: 'Nora Quinn', group: 'C', level: 'Senior', h: 8.3, late: 0.02, gap: 0.01, plan: 1.05, add: 0.9, via: 0.95, q: 9.1, projects: [3, 5] },
    { person: 'Theo Marsh', group: 'C', level: 'Mid-level', h: 7.4, late: 0.14, gap: 0.06, plan: 0.85, add: 0.7, via: 0.5, q: 7.6, projects: [5, 6] }
  ];
  const OFF = { 'Maya Ellis': ['2026-08-16', '2026-08-17', '2026-12-14'], 'Lina Carter': ['2026-09-06', '2026-11-10'], 'Omar Reed': ['2026-07-19', '2026-07-20'], 'Theo Marsh': ['2026-10-21'], 'Sara Novak': ['2026-11-24'], 'Nora Quinn': ['2026-12-02'] };
  /* short days, so the demo shows what the 4 h check looks like */
  const SHORT = { 'Karim Stone|2026-12-14': 2.5, 'Karim Stone|2026-12-08': 3, 'Sara Novak|2026-12-15': 3.5, 'Theo Marsh|2026-11-18': 2, 'Karim Stone|2026-10-27': 3 };

  /* each project moves through its phases, a number of weeks for each */
  const PLAN = '1. Planning', REQ = '2. Business Analysis & Requirements', DES = '3. Design', DATA = '4. Data Foundation', DEV = '5. System Development', TEST = '6. Testing & Validation', LIVE = '7. Deployment & Go-Live', OPS = '8. Project Closure & Support';
  const PROJECTS = [
    { name: 'Customer Portal', at: 0, phases: [[PLAN, 1], [REQ, 4], [DES, 4], [DATA, 3], [DEV, 7], [TEST, 3], [LIVE, 9]] },
    { name: 'Sales Reporting Hub', at: 0, phases: [[REQ, 3], [DES, 3], [DATA, 5], [DEV, 5], [TEST, 3], [LIVE, 2], [OPS, 9]] },
    { name: 'Data Platform Upgrade', at: 2, phases: [[PLAN, 1], [REQ, 4], [DES, 5], [DATA, 9], [DEV, 9]] },
    { name: 'Supplier Onboarding', at: 5, phases: [[REQ, 4], [DEV, 9], [TEST, 9]] },
    { name: 'Document Archive', at: 0, phases: [[REQ, 2], [DES, 3], [DEV, 6], [TEST, 3], [LIVE, 3], [OPS, 11]] },
    { name: 'Mobile Booking App', at: 8, phases: [[PLAN, 2], [REQ, 5], [DES, 5], [DEV, 9]] },
    { name: 'Staff Training Tracker', at: 12, phases: [[REQ, 4], [DES, 4], [DEV, 4], [TEST, 9]] }
  ];
  const SUPPORT = 'Team support & contribution';
  const WORK = {
    [PLAN]: ['Scope and timeline', [['Write the project scope', 'Documentation'], ['Agree the timeline', 'Meeting']]],
    [REQ]: ['Signed requirements', [['Interview the business team', 'Meeting'], ['Write the requirements document', 'Documentation'], ['Map the current process', 'Analysis'], ['Review the KPI list', 'Analysis']]],
    [DES]: ['Approved design', [['Draw the data model', 'Design'], ['Design the main screens', 'Design'], ['Review the design with the team', 'Meeting'], ['Write the design notes', 'Documentation']]],
    [DATA]: ['Data model ready', [['Build the source tables', 'Development'], ['Check data quality', 'Testing'], ['Load the history data', 'Development'], ['Write the data dictionary', 'Documentation']]],
    [DEV]: ['First working version', [['Build the main form', 'Development'], ['Build the summary report', 'Development'], ['Connect the approval flow', 'Development'], ['Fix review comments', 'Development'], ['Weekly progress meeting', 'Meeting']]],
    [TEST]: ['Test round closed', [['Run the test cases', 'Testing'], ['Fix the defects found', 'Development'], ['User acceptance test session', 'Testing'], ['Test user permissions', 'Testing']]],
    [LIVE]: ['Go-live', [['Prepare the release', 'Development'], ['Train the users', 'Meeting'], ['Go/no-go review', 'Meeting'], ['Move to production', 'Development']]],
    [OPS]: ['Handover', [['Answer user questions', 'Support'], ['Collect user feedback', 'Analysis'], ['Tune slow pages', 'Development']]],
    support: ['Team tasks', [['Review a colleague\'s work', 'Support'], ['Prepare the weekly report', 'Documentation'], ['Team stand-up meetings', 'Meeting']]]
  };
  const phaseOf = (p, week) => { let n = week - p.at; if (n < 0) return null; for (const [name, len] of p.phases) { if (n < len) return name; n -= len; } return p.phases[p.phases.length - 1][0]; };

  const MONTH = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const sprints = [];
  for (let s = '2026-06-28', prev = '', n = 0; s <= '2026-12-27'; s = add(s, 7)) { const m = s.slice(0, 7); n = m === prev ? n + 1 : 1; prev = m; sprints.push({ sprint: MONTH[+s.slice(5, 7) - 1] + ' Sprint ' + n, start: s, end: add(s, 4) }); }

  const people = TEAM.map(({ person, group, level }) => ({ person, group, level, days_off: OFF[person] || [] }));
  const tasks = [], hours = [], logging = []; let id = 4100;

  function newTask(p, week, created, due, estimate) {
    const live = p.projects.map((i) => PROJECTS[i]).filter((x) => phaseOf(x, week));
    const project = rnd() < 0.12 || !live.length ? null : pick(live), phase = project ? phaseOf(project, week) : null;
    const [milestone, list] = WORK[phase || 'support'], [title, activity] = pick(list), miss = () => rnd() < p.gap;
    const noMilestone = miss(), noEstimate = miss();
    const t = { id: ++id, title, person: p.person, group: p.group, project: project ? project.name : SUPPORT, phase: phase || 'Support', milestone: noMilestone ? null : milestone, activity, state: 'To Do', sprint: sprints[week].sprint,
      estimate: noEstimate ? 0 : estimate, completed: 0, remaining: 0, created, due, closed: null, has_description: !miss(), has_estimate: !noEstimate, has_activity: true, has_milestone: !noMilestone, has_evidence: false, qow: null };
    if (miss() && week) t.sprint = sprints[week - 1].sprint;
    tasks.push(t); return t;
  }

  function save(p, t, date, h) {
    hours.push({ person: p.person, date, hours: h, activity: t.activity, project: t.project, task_id: t.id }); t.completed += h;
    if (date < MONITOR) return;
    let delay = rnd() < p.late ? 3 + Math.floor(rnd() * 4) : rnd() < 0.72 ? 0 : 1 + Math.floor(rnd() * 2);
    while (add(date, delay) > TODAY) delay--;
    entry(p, t, date, h, delay, 'logged');
  }
  function entry(p, t, date, h, delay, kind) {
    const day = add(date, delay), two = (n) => String(n).padStart(2, '0');
    logging.push({ person: p.person, task_id: t.id, task: t.title, saved_at: day + 'T' + two(14 + Math.floor(rnd() * 4)) + ':' + two(Math.floor(rnd() * 60)), saved_date: day, work_date: date, hours: h, delay_days: delay, kind, via_skill: rnd() < p.via });
  }

  TEAM.forEach((p) => {
    const off = new Set(OFF[p.person] || []);
    sprints.forEach((s, week) => {
      const days = [0, 1, 2, 3, 4].map((i) => add(s.start, i)).filter((d) => d >= START && !off.has(d));
      if (!days.length) return;
      const mine = [], planned = 5 * days.length * (0.9 + rnd() * 0.2) * p.plan;
      const nextWeek = s.start > TODAY; if (nextWeek && s.start > add(TODAY, 7)) return;
      for (let sum = 0; sum < planned * (nextWeek ? 0.4 : 1) - 1;) { const e = pick([3, 4, 5, 6, 8]); sum += e; mine.push(newTask(p, week, nextWeek ? add(s.start, -4) : add(s.start, rnd() < 0.6 ? 0 : -3), pick(days), e)); }
      days.forEach((d) => { if (d <= TODAY && rnd() < p.add) mine.push(newTask(p, week, d, d === days[days.length - 1] ? d : pick(days.filter((x) => x >= d)), pick([3, 3, 4]))); });

      days.filter((d) => d <= TODAY).forEach((d) => {
        let left = SHORT[p.person + '|' + d] || Math.max(4.5, half(bell(p.h, 1.1)));
        if (rnd() < 0.02) { const t = newTask(p, week, d, d, 2); Object.assign(t, { title: 'Leave permission', activity: 'Leave Permission', project: SUPPORT, phase: 'Support' }); save(p, t, d, 2); mine.push(t); left = Math.max(1, left - 2); }
        const open = mine.filter((t) => t.created <= d && t.activity !== 'Leave Permission').sort((a, b) => (a.completed / (a.estimate || 4)) - (b.completed / (b.estimate || 4)) || (a.due < b.due ? -1 : 1)).slice(0, 3);
        open.forEach((t, i) => { if (left <= 0) return; const h = i === open.length - 1 ? left : Math.min(left, Math.max(0.5, half(left * (0.4 + rnd() * 0.25)))); save(p, t, d, h); left = half(left - h); });
      });
      if (s.end < TODAY && rnd() < 0.05 && mine.length) save(p, mine[0], add(s.end, rnd() < 0.5 ? 1 : 2), 2);

      const recent = s.end >= add(TODAY, -14);
      mine.forEach((t) => {
        const past = t.due < TODAY, open = nextWeek || t.due > TODAY || (t.due === TODAY && rnd() < 0.5) || (past && recent && rnd() < p.gap * 0.9);
        t.state = !open ? 'Done' : t.completed ? 'In Progress' : 'To Do';
        t.remaining = t.state === 'Done' ? 0 : Math.max(1, (t.estimate || 3) - t.completed);
        if (t.state !== 'Done') return;
        t.closed = t.due; t.has_evidence = t.activity !== 'Meeting' && (t.closed < EVIDENCE || rnd() > p.gap * 0.5);
        if (t.closed >= MONITOR && rnd() < 0.7) t.qow = Math.max(4, Math.min(10, Math.round(bell(p.q, 0.8))));
      });
    });
  });

  /* a few entries for the "Entries to check" list */
  const by = (name) => TEAM.find((x) => x.person === name), find = (name, day) => tasks.find((t) => t.person === name && t.created <= day && t.due >= day);
  [['Karim Stone', '2026-12-15', -1, 0, 'correction'], ['Theo Marsh', '2026-11-25', -2, 0, 'correction'], ['Karim Stone', '2026-11-03', -1.5, 1, 'correction']].forEach(([n, d, h, delay, kind]) => { const t = find(n, d); if (t) entry(by(n), t, d, h, delay, kind); });
  logging.filter((l) => l.kind === 'logged' && ((l.person === 'Theo Marsh' && l.work_date === '2026-12-15') || (l.person === 'Omar Reed' && l.work_date === '2026-11-12'))).filter((l, i, a) => a.findIndex((x) => x.person === l.person) === i)
    .forEach((l) => { l.kind = 'future-dated'; l.delay_days = -1; l.saved_date = add(l.work_date, -1); l.saved_at = l.saved_date + l.saved_at.slice(10); });

  return { people, sprints, tasks, hours, logging };
})();
