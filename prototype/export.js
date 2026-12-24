/* Team Monitor Dashboard: Excel export (weekly / monthly report) in the layout of the team daily-tasks workbook:
   Summary (hours per person and day), Scorecard, Next focus (open work + carry-over), All tasks (hours per task and day),
   one tab per person, Logging checks. Built in the page with a small .xlsx writer (no library). */
(function () {
  const enc = new TextEncoder();
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const parts = [], central = []; let off = 0; const now = new Date();
    const tm = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    const dt = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    for (const f of files) {
      const nm = enc.encode(f.name), d = enc.encode(f.text), c = crc32(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
      h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true);
      ch.setUint32(16, c, true); ch.setUint32(20, d.length, true); ch.setUint32(24, d.length, true); ch.setUint16(28, nm.length, true);
      ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + d.length;
    }
    const cd = central.reduce((s, a) => s + a.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cd, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
  }
  const esc = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  /* sheet: {name, header:[...], rows:[[...]], notes:[...]} ; header row styled, frozen and filtered */
  function sheetXml(sh) {
    const all = [sh.header, ...sh.rows]; const ncol = sh.header.length;
    const widths = sh.header.map((h, j) => Math.min(60, Math.max(8, ...all.map((r) => String(r[j] == null ? '' : r[j]).length + 2))));
    const cell = (v, r, j, s) => {
      if (v == null || v === '') return '';
      const ref = col(j) + r;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${s ? ` s="${s}"` : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    };
    let x = '', r = 1;
    x += `<row r="${r}">` + sh.header.map((v, j) => cell(v, r, j, 1)).join('') + '</row>'; r++;
    sh.rows.forEach((row) => { x += `<row r="${r}">` + row.map((v, j) => cell(v, r, j, row.bold ? 3 : 0)).join('') + '</row>'; r++; });
    const last = r - 1;
    if (sh.notes && sh.notes.length) { r++; sh.notes.forEach((n) => { x += `<row r="${r}">` + cell(n, r, 0, 2) + '</row>'; r++; }); }
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${x}</sheetData>${sh.rows.length ? `<autoFilter ref="A1:${col(ncol - 1)}${last}"/>` : ''}</worksheet>`;
  }
  function workbook(sheets) {
    const used = new Set();
    sheets.forEach((s) => { let n = String(s.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim() || 'Sheet'; let k = n, i = 2; while (used.has(k.toLowerCase())) { k = n.slice(0, 28) + ' ' + i++; } used.add(k.toLowerCase()); s.name = k; });
    const files = [];
    files.push({ name: '[Content_Types].xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` });
    files.push({ name: '_rels/.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` });
    const defs = sheets.map((s, i) => s.rows.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(s.name.replace(/'/g, "''"))}'!$A$1:$${col(s.header.length - 1)}$${s.rows.length + 1}</definedName>` : '').join('');
    files.push({ name: 'xl/workbook.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${defs ? `<definedNames>${defs}</definedNames>` : ''}</workbook>` });
    files.push({ name: 'xl/_rels/workbook.xml.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` });
    files.push({ name: 'xl/styles.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5B7F9E"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` });
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, text: sheetXml(s) }));
    return zip(files);
  }
  /* keep only the columns that hold data, like the earlier workbook */
  function compact(header, rows, keep) {
    const idx = header.map((h, j) => j).filter((j) => (keep || []).includes(header[j]) || rows.some((r) => r[j] != null && r[j] !== ''));
    return { header: idx.map((j) => header[j]), rows: rows.map((r) => { const o = idx.map((j) => r[j]); o.bold = r.bold; return o; }) };
  }

  function build(choice) {
    const E = window.TM; const p = Object.assign({}, dash.params());
    if (choice !== 'view') p.period = choice;
    const need = ['hours', 'tasks', 'logging', 'people', 'sprints'].map((id) => dash.data(id));
    if (need.some((d) => d.status !== 'ok')) throw new Error('The data is still loading. Try again in a moment.');
    const [hours, tasks, logging, people, sprints] = need.map((d) => d.data);
    const r = E.range(p, sprints); const ppl = E.inScope(people, p); const names = new Set(ppl.map((x) => x.person));
    const tById = new Map(tasks.map((t) => [t.id, t]));
    const dayName = (s) => d3.utcFormat('%a')(E.pd(s));
    const H = hours.filter((h) => names.has(h.person) && h.date >= r.from && h.date <= r.end);
    const metrics = E.metrics(hours, tasks, logging, people, sprints, p, r);
    const sheets = [];
    const periodLine = 'Period: ' + r.label + ' (' + r.from + ' to ' + r.to + (r.end < r.to ? ', counted to ' + r.end : '') + ')' + (p.group ? ' · group ' + p.group : '') + (p.person ? ' · ' + p.person : '');
    const stamp = 'Exported ' + new Date().toLocaleString('en-GB') + ' from Team Monitor Dashboard (sample data).';

    // Summary: hours per person and day
    const days = E.span(r.from, r.end).filter((d) => E.isWork(d) || H.some((h) => h.date === d));
    const wdays = days.filter(E.isWork);
    let tw = 0, tb = 0;
    const sumRows = ppl.map((pp) => {
      const off = E.offSet(pp);   /* days off (full-day leave in the sprint capacity) are not working days */
      const mine = H.filter((h) => h.person === pp.person);
      const vals = days.map((d) => { const v = E.r1(d3.sum(mine.filter((h) => h.date === d), (x) => +x.hours)); return off.has(d) && E.isWork(d) ? (v ? 'day off (' + v + ')' : 'day off') : (v || null); });
      const work = E.r1(d3.sum(mine.filter((x) => E.isWork(x.date) && !off.has(x.date)), (x) => +x.hours)) || 0, base = 8 * wdays.filter((d) => !off.has(d)).length;
      tw += work; tb += base;
      return [pp.person, pp.group, ...vals, E.r1(d3.sum(mine, (x) => +x.hours)) || 0, work, base, E.r1(work - base), base ? Math.round(100 * work / base) : null, new Set(mine.map((x) => x.task_id)).size];
    });
    tw = E.r1(tw) || 0;
    const totalRow = ['Team total', '', ...days.map((d) => E.r1(d3.sum(H.filter((h) => h.date === d), (x) => +x.hours)) || null), E.r1(d3.sum(H, (x) => +x.hours)) || 0, tw, tb, E.r1(tw - tb), tb ? Math.round(100 * tw / tb) : null, new Set(H.map((x) => x.task_id)).size]; totalRow.bold = true;
    const baseRow = ['Baseline per person', '', ...days.map((d) => E.isWork(d) ? 8 : 'off'), null, null, null, null, null, null]; baseRow.bold = true;
    sheets.push({ name: 'Summary', header: ['Person', 'Group', ...days.map((d) => d.slice(5) + ' ' + dayName(d)), 'Total h', 'Sun-Thu h', 'Baseline h', 'vs baseline h', 'Baseline %', 'Tasks'], rows: [baseRow, ...sumRows, totalRow],
      notes: [periodLine, 'Baseline = 8 h per working day (Sunday to Thursday); Friday and Saturday are days off and their hours are not counted against the baseline. A personal day off (full-day leave in the sprint capacity) shows as "day off" and lowers that person\'s baseline by 8 h; leave permissions are hours on a task. Days before 4 Oct 2026 are imported history and are not judged against the 4 h minimum.', stamp] });

    // Scorecard
    const sc = compact(['Person', 'Group', 'Working days', 'Days off', 'Sun-Thu h', 'Baseline h', 'vs baseline h', 'Baseline %', 'Fri/Sat h', 'Avg h / working day', 'Days < 4 h', 'Days > 12 h', 'Leave h', 'On time %', 'Avg delay (days)', 'Via skill %', 'Corrections', 'Future-dated', 'Tasks due', 'Tasks done', 'Overdue now', 'Quality %', 'Gaps', 'Status'],
      metrics.map((m) => [m.person, m.group, m.work_days, m.days_off || null, m.workday_hours, m.capacity, m.variance, m.capacity_pct, m.off_hours || null, m.avg_day, m.days_below, m.long_days, m.leave_hours || null, m.on_time_pct, m.avg_delay, m.via_skill_pct, m.corrections, m.future_dated, m.tasks_planned, m.tasks_done, m.overdue, m.quality_pct, m.gaps, m.status]),
      ['Days < 4 h', 'vs baseline h', 'Status']);
    sheets.push({ name: 'Scorecard', header: sc.header, rows: sc.rows, notes: [periodLine, 'Baseline = 8 h per working day, Sunday to Thursday; Friday and Saturday are days off (their hours are shown in Fri/Sat h). On time = hours saved within 2 days of the work day. Quality = description, estimate, activity, milestone and sprint present.', 'Shows figures only; managers decide any action.'] });

    // Next focus: open tasks due after the period (next 14 days) + carry-over (open, due by the end of the period)
    const horizon = E.add(r.to, 14); const t0 = E.today();
    const nx = tasks.filter((t) => names.has(t.person) && t.state !== 'Done' && t.state !== 'Removed' && t.due && (t.due <= horizon) && (t.due > r.to || t.due >= '2026-07-01'))
      .map((t) => [t.person, t.group, t.due <= r.to ? 'Carry-over task' : 'Task', t.sprint, t.project, t.phase, t.milestone, t.title, t.state, t.due, dayName(t.due), t.estimate || null, t.remaining || null, t.completed || null, t.due < t0 ? 'Overdue' : null, t.id])
      .sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[9] < b[9] ? -1 : 1);
    const nf = compact(['Person', 'Group', 'Type', 'Sprint', 'Project', 'Phase', 'Milestone', 'Item', 'State', 'Due', 'Day', 'Estimate h', 'Remaining h', 'Done h', 'Flag', 'Item ID'], nx);
    sheets.push({ name: 'Next focus', header: nf.header, rows: nf.rows, notes: ['Open tasks due up to ' + horizon + ' (next focus) and open tasks due by ' + r.to + ' (carry-over). Overdue = due before today and not Done.'] });

    // All tasks: hours per task and day
    const allH = ['Person', 'Group', 'Date', 'Day', 'Project', 'Phase', 'Milestone', 'Task', 'Activity', 'State', 'Hours', 'Task ID'];
    const byTD = d3.rollups(H, (v) => d3.sum(v, (x) => +x.hours), (x) => x.person, (x) => x.date, (x) => x.task_id);
    const allRows = [];
    byTD.forEach(([person, ds]) => ds.forEach(([date, ts]) => ts.forEach(([tid, h]) => { const t = tById.get(tid) || {}; const pp = ppl.find((x) => x.person === person) || {};
      allRows.push([person, pp.group, date, dayName(date), t.project, t.phase, t.milestone, t.title, t.activity, t.state, E.r1(h), tid]); })));
    allRows.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : String(a[4]) < String(b[4]) ? -1 : 1);
    const at = compact(allH, allRows);
    sheets.push({ name: 'All tasks', header: at.header, rows: at.rows });

    // one tab per person
    ppl.forEach((pp) => {
      const mine = allRows.filter((x) => x[0] === pp.person).map((x) => x.slice(2));
      if (!mine.length) return;
      const c = compact(allH.slice(2), mine);
      sheets.push({ name: pp.person.split(' ')[0], header: c.header, rows: c.rows, notes: [pp.person + ' · ' + E.r1(d3.sum(mine, (x) => +x[8] || 0)) + ' h in the period'] });
    });

    // Logging checks
    const lg = logging.filter((l) => names.has(l.person) && l.saved_date >= r.from && l.saved_date <= r.end && (l.kind !== 'logged' || l.delay_days > E.LATE_D))
      .map((l) => [l.saved_at.replace('T', ' '), l.person, l.task_id, l.task, l.work_date, l.hours, l.delay_days, l.kind === 'correction' ? 'Hours removed' : l.kind === 'future-dated' ? 'Logged for a later day' : 'Logged ' + l.delay_days + ' days late'])
      .sort((a, b) => a[0] < b[0] ? 1 : -1);
    sheets.push({ name: 'Logging checks', header: ['Saved', 'Person', 'Task ID', 'Task', 'Work day', 'Hours', 'Delay (days)', 'Issue'], rows: lg, notes: lg.length ? [] : ['Nothing to check in this period.'] });

    const kind = choice.indexOf('month') >= 0 ? 'monthly' : choice.indexOf('week') >= 0 ? 'weekly' : 'period';
    const fname = 'Team ' + kind + ' report ' + (kind === 'monthly' ? d3.utcFormat('%B %Y')(E.pd(r.from)) : r.from + ' to ' + r.to) + (p.group ? ' ' + p.group : '') + (p.person ? ' ' + p.person.split(' ')[0] : '') + '.xlsx';
    return { blob: workbook(sheets), filename: fname, label: r.label };
  }

  window.TMX = { status: '', level: '', build };
  function setStatus(text, level) { window.TMX.status = text; window.TMX.level = level || ''; dash.draw('export-status'); }
  document.querySelectorAll('[data-tm-export]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sel = document.getElementById('f-export'); const choice = sel ? sel.value : 'view';
      try {
        const out = build(choice), a = document.createElement('a');
        a.href = URL.createObjectURL(out.blob); a.download = out.filename; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        setStatus('Saved ' + out.filename, 'ok');
      } catch (e) { setStatus(e.message || 'Could not build the file.', 'bad'); }
    });
  });
})();
