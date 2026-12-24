/* A small page engine: data sets, worked-out values, drawings and filters.
   dash.data(id)        rows of a data set, or the result of a calculation
   dash.calc(id, {...}) a value worked out from data sets, computed once per filter change
   dash.draw(name, fn)  fills every element that has data-draw="name"
   dash.setParams({})   changes the filters and redraws the page */
window.dash = (function () {
  const defaults = { period: 'this-sprint', today: true, group: '', person: '', status: '', q: '', quarter: '', from: '', to: '' };
  const sets = {}, calcs = {}, draws = new Map(), listeners = [];
  let params = Object.assign({}, defaults), cache = {}, ready = false;
  const colors = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => 'var(--series-' + i + ')');

  function data(id) {
    if (calcs[id]) {
      if (!(id in cache)) cache[id] = calcs[id].fn(...calcs[id].inputs.map((i) => data(i).data));
      return { status: 'ok', data: cache[id] };
    }
    return sets[id] ? { status: 'ok', data: sets[id] } : { status: 'error', data: [], message: 'No data set called ' + id };
  }

  const focusable = (el) => Array.from(el.querySelectorAll('button, a, [tabindex]'));
  function paint(el, fn) {
    const at = el.contains(document.activeElement) ? focusable(el).indexOf(document.activeElement) : -1;
    el._w = el.clientWidth;
    fn(el);
    if (at >= 0) { const next = focusable(el)[at]; if (next) next.focus({ preventScroll: true }); }
  }
  function run(name) { const fn = draws.get(name); if (fn) document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => paint(el, fn)); }
  function draw(name, fn) { if (fn) draws.set(name, fn); if (ready) run(name); }
  function refresh() { cache = {}; listeners.forEach((fn) => fn()); draws.forEach((_, name) => run(name)); }

  /* charts are drawn to the width they have, so draw one again when its tab opens or its width changes */
  const charts = () => document.querySelectorAll('.tm-chart[data-draw], .tm-spark[data-draw]');
  const fit = () => charts().forEach((el) => { if (el.clientWidth && el.clientWidth !== el._w) paint(el, draws.get(el.dataset.draw)); });
  function start() {
    ready = true; refresh();
    const watch = new ResizeObserver(() => requestAnimationFrame(fit));
    charts().forEach((el) => watch.observe(el));
  }

  return {
    colors, data, draw, start,
    load: (all) => Object.assign(sets, all),
    calc: (id, spec) => { calcs[id] = spec; },
    params: () => Object.assign({}, params),
    setParams(change) { Object.keys(change).forEach((k) => { params[k] = change[k] == null ? defaults[k] : change[k]; }); refresh(); },
    onData(fn) { listeners.push(fn); if (ready) fn(); },
    setLink(name) { history.replaceState(null, '', '#' + name); if (ready) fit(); }
  };
})();
