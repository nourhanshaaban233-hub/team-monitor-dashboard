/* The guided tour of this dashboard. The player is in tour.js. */
(function () {
  'use strict';
  const $ = (q) => document.querySelector(q), first = JSON.parse(JSON.stringify(dash.params())), tab = (t) => `[data-tab="${t}"]`;
  const open = (t) => (T) => { if ($(tab(t)).getAttribute('aria-selected') !== 'true') $(tab(t)).click(); return T.wait(200); };
  const gap = () => [...document.querySelectorAll('#gate-table td button,#gate-table td [role=button],#gate-table td')].find((e) => /^\s*Gap/.test(e.textContent));
  window.TOUR = Tour({
    id: 'team-monitor', button: '#tour', color: '#0A6E6A', sticky: '.tm-top', scroller: '.tm-side', skip: () => false,
    title: 'Run a team review in five steps', text: 'The tour works like a team leader. It reads the summary, checks the hours and the quality, finds a problem in a project and gets the report.',
    endTitle: 'The review is done', endText: 'The leader knows who needs help, which project has a problem, and has a report to share.',
    stages: [{ name: 'Overview', done: 'The whole team in one view.' }, { name: 'Hours', done: 'Who logged how much, day by day.' }, { name: 'Work quality', done: 'Ratings and late tasks.' }, { name: 'Stage gates', done: 'The project stage that has a problem.' }, { name: 'Export', done: 'The same numbers in an Excel file.' }],
    reset: async (T) => { open('overview')(T); const now = dash.params(), back = {}; Object.keys(now).forEach((k) => { back[k] = k in first ? first[k] : null; }); dash.setParams(back); history.replaceState(null, '', location.pathname + location.search); scrollTo(0, 0); await T.wait(200); },
    steps: [
      { stage: 0, at: '#overview-head', title: 'The team in one sentence', text: 'The page writes the summary itself: hours, baseline, tasks done and tasks that are late.', why: 'A leader gets the answer before reading any chart.' },
      { stage: 0, at: '#kpis', title: 'Eight key numbers', text: 'Each card has a number and the change since the last period, up or down.' },
      { stage: 0, at: '#attention-card', title: 'Start here', text: 'This list names what needs attention now.', why: 'The leader helps the right person first.' },
      { stage: 1, before: open('overview'), at: tab('hours'), tap: true, title: 'Open the hours', text: 'The menu has one view for each question. A red number shows how many things to check.' },
      { stage: 1, at: '#heatmap-card', title: 'Every person, every day', text: 'Green is a normal day and red is below 4 hours. An empty day is easy to see.', why: 'Missing hours are found in the same week, not at the end of the month.' },
      { stage: 2, at: tab('work'), tap: true, title: 'Now the quality', text: 'Hours alone do not show good work, so this view has the ratings.' },
      { stage: 2, at: '#qow-card', title: 'Quality of work', text: 'Each finished task gets a rating from 0 to 10. The bar shows the average for each person.' },
      { stage: 2, at: '#overdue-card', title: 'Late tasks', text: 'Open tasks that passed their date are here, with the person and the project.' },
      { stage: 3, at: tab('stages'), tap: true, title: 'Check the projects', text: 'This view follows each project from requirements to operation.' },
      { stage: 3, at: '#gate-card', title: 'Find the weak stage', text: 'Green is done, orange is partly done and red is a gap. Click a red cell to see why.', why: 'A skipped stage is found before the next one starts.', act: async (T) => { await T.click(gap); await T.wait(400); } },
      { stage: 3, at: '#gate-issues-card', title: 'The tasks behind it', text: 'The table now lists only the tasks of the cell you clicked.' },
      { stage: 4, at: '#export', title: 'Take the report with you', text: 'Choose weekly or monthly, then press Download to get an Excel file with a sheet for each person.', why: 'The report that took hours is ready in seconds.', act: async (T) => { await T.choose('#f-export', 'last-month'); await T.wait(500); } }]
  });
})();
