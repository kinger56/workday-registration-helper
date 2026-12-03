// The floating panel in the corner of Workday. It lives in a shadow root so
// Workday's styles and ours never mix. All text is set with textContent.
(function (root) {
  'use strict';
  const SRH = root.SRH;

  const CSS = `
    :host { all: initial; }
    /* Open: below Workday's top bar. Closed: a small tab on the right edge, halfway down,
       so it never covers the OK / Cancel buttons at the bottom of Workday's forms. */
    .panel { position: fixed; right: 16px; top: 72px; z-index: 2147483000; width: 360px;
      max-height: calc(100vh - 96px); display: flex; flex-direction: column; background: #fff; color: #1f2328;
      border: 1px solid #d0d7de; border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.18);
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .panel.collapsed { width: auto; right: 0; top: var(--tab-top, 45%); border-right: 0; border-radius: 12px 0 0 12px; }
    .panel.collapsed header { cursor: grab; touch-action: none; }
    .panel.collapsed .body { display: none; }
    .panel.collapsed header { border-radius: 11px 0 0 11px; }
    .note.warn { color: #7d4e00; background: #fff8c5; padding: 6px 8px; border-radius: 6px; }
    .note.small { font-size: 11px; margin-top: 6px; }
    .warn-text { color: #cf222e; }
    header { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: #9e1b32;
      color: #fff; border-radius: 11px 11px 0 0; cursor: pointer; user-select: none; }
    header strong { flex: 1; font-size: 13px; }
    header .badge { background: #fff; color: #9e1b32; border-radius: 10px; padding: 0 7px; font-weight: 700; font-size: 12px; }
    .body { overflow-y: auto; padding: 10px 12px 12px; }
    .note { color: #57606a; font-size: 12px; margin: 0 0 8px; }
    select { width: 100%; margin: 0 0 10px; padding: 4px; font: inherit; }
    .course { border: 1px solid #d0d7de; border-radius: 8px; padding: 8px 10px; margin-bottom: 8px; }
    .course h3 { margin: 0 0 4px; font-size: 13px; display: flex; gap: 6px; align-items: baseline; }
    .course h3 .code { white-space: nowrap; flex-shrink: 0; }
    .course h3 span.title { font-weight: 400; color: #57606a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .state { font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 4px; white-space: nowrap; }
    .missing .state { background: #ffebe9; color: #cf222e; }
    .at-risk .state { background: #fff8c5; color: #7d4e00; }
    .ok .state, .registered .state { background: #dafbe1; color: #116329; }
    .option { border-top: 1px dashed #d0d7de; padding: 6px 0 2px; }
    .option:first-of-type { border-top: 0; }
    .line { display: flex; gap: 6px; align-items: baseline; }
    .line code { font: 600 12px ui-monospace, Menlo, monospace; }
    .meta { color: #57606a; font-size: 12px; }
    .seats { font-size: 11px; color: #116329; }
    .seats.low { color: #cf222e; }
    button { font: inherit; font-size: 11px; border: 1px solid #d0d7de; background: #f6f8fa; border-radius: 6px;
      padding: 1px 6px; cursor: pointer; }
    button:hover { background: #eaeef2; }
    h4 { margin: 8px 0 2px; font-size: 12px; color: #57606a; }
    .counts { font-size: 11px; color: #0969da; }
    details.major { border: 1px solid #d0d7de; border-radius: 8px; padding: 6px 10px; margin-bottom: 10px; }
    details.major summary { cursor: pointer; font-weight: 600; font-size: 12px; }
    details.major select { margin-top: 8px; }
    .req { padding: 5px 0; border-top: 1px solid #eaeef2; }
    .req .state { margin-right: 6px; }
    .req.done .state, .req.on-track .state { background: #dafbe1; color: #116329; }
    .req.missing .state { background: #ffebe9; color: #cf222e; }
    .req.manual .state { background: #eaeef2; color: #57606a; }
    .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
    .chip { font: 600 11px ui-monospace, Menlo, monospace; border: 1px solid #d0d7de; border-radius: 10px; padding: 0 6px; display: inline-flex; gap: 4px; align-items: center; }
    .chip button { border: 0; background: none; color: #0969da; padding: 0; font-size: 10px; }
    .credit-row { display: flex; gap: 4px; margin-top: 6px; }
    .credit-row input { flex: 1; font: inherit; font-size: 12px; padding: 2px 4px; }
    a { color: #0969da; }
    details.prefs { border: 1px solid #d0d7de; border-radius: 8px; padding: 6px 10px; margin-bottom: 10px; }
    details.prefs summary { cursor: pointer; font-weight: 600; font-size: 12px; }
    .form { display: grid; grid-template-columns: auto 1fr; gap: 6px 8px; align-items: center; margin-top: 8px; font-size: 12px; }
    .form select, .form input { margin: 0; width: 100%; box-sizing: border-box; font: inherit; padding: 2px 4px; }
    .form .units { display: flex; gap: 4px; align-items: center; }
    .form .units input { width: 56px; }
    .days { display: flex; gap: 8px; flex-wrap: wrap; }
    .days label { display: inline-flex; gap: 2px; align-items: center; }
    .form .save { grid-column: 1 / -1; justify-self: start; font-size: 12px; padding: 2px 10px; }
    .hidden-list { margin-top: 6px; font-size: 11px; color: #57606a; }
    .hidden-list summary { cursor: pointer; }
    .issue { color: #7d4e00; }
    details.builder { border: 2px solid #9e1b32; border-radius: 8px; padding: 6px 10px; margin-bottom: 10px; }
    details.builder summary { cursor: pointer; font-weight: 600; font-size: 12px; }
    .week { display: grid; grid-template-columns: 34px repeat(5, 1fr); gap: 2px; margin: 8px 0 4px; font-size: 10px; }
    .week .dayname { text-align: center; color: #57606a; font-weight: 600; }
    .week .col { position: relative; background: #f6f8fa; border-radius: 4px; }
    .week .hours { position: relative; color: #8c959f; }
    .week .hours span { position: absolute; right: 2px; transform: translateY(-50%); }
    .week .block { position: absolute; left: 1px; right: 1px; border-radius: 3px; padding: 1px 2px; overflow: hidden;
      color: #fff; font-size: 9px; line-height: 1.15; box-sizing: border-box; }
    .week .block.clash { outline: 2px solid #cf222e; }
    .pick { display: flex; gap: 6px; align-items: baseline; padding: 3px 0; border-top: 1px solid #eaeef2; }
    .pick .dot { width: 8px; height: 8px; border-radius: 2px; flex-shrink: 0; align-self: center; }
    .pick .grow { flex: 1; min-width: 0; }
    .row-buttons { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
    button.primary { background: #9e1b32; color: #fff; border-color: #9e1b32; }
    button.primary:hover { background: #7f1528; }
    footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px;
      color: #57606a; font-size: 11px; }
  `;

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
    return el;
  }

  function ago(ms) {
    if (!ms) return 'not seen yet';
    const mins = Math.round((Date.now() - ms) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.round(mins / 60);
    if (hours < 48) return `${hours} h ago`;
    return `${Math.round(hours / 24)} days ago`;
  }

  function copyButton(text) {
    return h('button', {
      title: 'Copy to search for it in Workday',
      onclick: async (e) => {
        e.stopPropagation();
        await navigator.clipboard.writeText(text);
        e.target.textContent = 'Copied';
        setTimeout(() => (e.target.textContent = 'Copy'), 1200);
      },
    }, 'Copy');
  }

  function sectionLine(s) {
    const seats = typeof s.seatsLeft === 'number' && s.status !== 'Waitlist'
      ? h('span', { class: `seats${s.seatsLeft <= 3 ? ' low' : ''}` }, `${s.seatsLeft} seat${s.seatsLeft === 1 ? '' : 's'}`)
      : null;
    const flag = s.status && s.status !== 'Open' ? h('span', { class: 'seats low' }, s.status) : null;
    const when = SRH.hasNoTime(s)
      ? h('span', { class: 'warn-text' }, 'No meeting time listed')
      : SRH.describeMeetings(s);
    const seen = SRH.isStale(s)
      ? h('span', { class: 'warn-text' }, `seen ${ago(s.seenAt)}, check again`)
      : `seen ${ago(s.seenAt)}`;
    const toward = SRH.countsToward(currentEvaluation, s.course);
    return h('div', null,
      h('div', { class: 'line' }, h('code', null, `${s.course}-${s.section}`), h('span', { class: 'meta' }, s.format), seats, flag),
      h('div', { class: 'meta' }, when, s.instructor ? ` · ${s.instructor}` : '', ' · ', seen),
      toward.length ? h('div', { class: 'counts' }, `Counts toward: ${toward.join('; ')}`) : null
    );
  }

  function optionSummary(option) {
    if (option.prefIssues && option.prefIssues.length) {
      return h('span', { class: 'issue' }, `Nothing fits your preferences; this one ${option.prefIssues.join(', ')}`);
    }
    if (option.waitlist) return 'Waitlist only';
    if (option.noTime) return 'No time conflict on paper, but check when it actually meets';
    if (option.stale) return 'Fit your schedule when last seen. Reopen the search to confirm seats';
    return 'Fits your schedule';
  }

  function optionBlock(option) {
    const label = option.sections.map((s) => `${s.course}-${s.section}`).join(' + ');
    return h('div', { class: 'option' },
      option.sections.map(sectionLine),
      h('div', { class: 'line' }, h('span', { class: 'meta' }, optionSummary(option)), addButton(option.sections), copyButton(label))
    );
  }

  // Callbacks from create(), used by the blocks below.
  let actions = {};
  let builderIds = new Set();

  function addButton(sections) {
    const inBuilder = sections.every((s) => builderIds.has(s.id));
    return h('button', {
      class: inBuilder ? '' : 'primary',
      title: 'Put these sections in My schedule (replaces this course if it is already there)',
      onclick: () => actions.onBuilderAdd(sections.map((s) => s.id)),
    }, inBuilder ? 'In my schedule' : 'Add to my schedule');
  }

  // ---- My schedule: every class picked so far, on one week view ----
  const COLORS = ['#9e1b32', '#0969da', '#1a7f37', '#8250df', '#bc4c00', '#1b7c83', '#cf222e', '#6e7781'];
  const WEEKDAYS = [['M', 'Mon'], ['T', 'Tue'], ['W', 'Wed'], ['Th', 'Thu'], ['F', 'Fri']];

  function weekView(sections, clashing, colorOf) {
    const meetings = sections.flatMap((s) => (s.meetings || []).map((m) => ({ s, m })));
    const start = Math.min(8 * 60, ...meetings.map((x) => x.m.start));
    const end = Math.max(17 * 60, ...meetings.map((x) => x.m.end));
    const first = Math.floor(start / 60) * 60;
    const last = Math.ceil(end / 60) * 60;
    const scale = 0.32; // px per minute
    const height = (last - first) * scale;
    const top = (min) => `${(min - first) * scale}px`;
    const hours = h('div', { class: 'hours', style: `height:${height}px` });
    for (let t = first; t < last; t += 60) {
      hours.append(h('span', { style: `top:${top(t)}` }, SRH.formatClock(t).replace(':00', '').replace(' ', '')));
    }
    const grid = h('div', { class: 'week' }, h('span'), WEEKDAYS.map(([, n]) => h('span', { class: 'dayname' }, n)), hours);
    for (const [d] of WEEKDAYS) {
      const col = h('div', { class: 'col', style: `height:${height}px` });
      for (const { s, m } of meetings.filter((x) => x.m.days.includes(d))) {
        col.append(h('div', {
          class: `block${clashing.has(s.id) ? ' clash' : ''}`,
          style: `top:${top(m.start)};height:${Math.max(10, (m.end - m.start) * scale)}px;background:${colorOf(s.course)}`,
          title: `${s.course}-${s.section} ${s.format} ${SRH.formatClock(m.start)}–${SRH.formatClock(m.end)}`,
        }, s.course));
      }
      grid.append(col);
    }
    return grid;
  }

  let builderOpen = null;

  // Where the student is in Workday decides what "Add to a Workday saved schedule" does.
  let savingContext = { job: null, stage: null, scheduleName: null };

  function savedSchedulesLink() {
    const tenant = location.pathname.split('/').filter(Boolean)[0] || '';
    return `${location.origin}/${tenant}/d/search.htmld?q=View%20My%20Saved%20Schedules`;
  }

  function saveControls(sections) {
    const job = savingContext.job;
    if (job && job.state === 'running') return null; // progress shows above
    if (savingContext.stage === 'search') {
      return h('button', { class: 'primary', onclick: () => actions.onSaveToWorkday(sections) },
        `Add all to "${savingContext.scheduleName || 'this saved schedule'}"`);
    }
    const help = h('details', { class: 'hidden-list' },
      h('summary', null, 'Add to a Workday saved schedule'),
      h('div', { class: 'note small' },
        '1. Open ', h('a', { href: savedSchedulesLink() }, 'View My Saved Schedules'),
        '. 2. On the schedule you want, choose Actions → Add Course Sections. 3. Come back to this panel and click "Add all". ',
        'For a new saved schedule, open any section in Workday, click Add to Saved Schedule and choose Create.'));
    return help;
  }

  // Progress of putting My schedule into a Workday saved schedule.
  function savingBlock() {
    const job = savingContext.job;
    if (!job) return null;
    const total = job.items.length;
    const doneCount = job.results.length;
    const title = job.state === 'running'
      ? `Adding to "${job.schedule || 'saved schedule'}": ${doneCount} of ${total}`
      : job.state === 'done'
        ? `Finished adding to "${job.schedule || 'saved schedule'}"`
        : `Stopped adding to "${job.schedule || 'saved schedule'}" (${doneCount} of ${total})`;
    const wrap = h('div', { class: 'course ok' }, h('h4', null, title));
    if (job.state === 'running') wrap.append(h('p', { class: 'note small' }, 'Workday is being clicked through for you. Leave this tab open.'));
    if (job.error) wrap.append(h('p', { class: 'note warn' }, job.error));
    job.items.forEach((item, i) => {
      const r = job.results.find((x) => x.course === item.course);
      const mark = r ? (r.ok ? '✓' : '✗') : i === job.index && job.state === 'running' ? '…' : '·';
      wrap.append(h('div', { class: 'pick' },
        h('span', { class: r && !r.ok ? 'warn-text' : '' }, mark),
        h('div', { class: 'grow' },
          h('code', null, item.labels.join(' + ')),
          r && !r.ok ? h('div', { class: 'meta warn-text' }, r.message) : null,
          r && r.ok && r.message !== 'Added' ? h('div', { class: 'meta' }, r.message) : null)));
    });
    wrap.append(h('div', { class: 'row-buttons' }, job.state === 'running'
      ? h('button', { onclick: () => actions.onStopSaving() }, 'Stop')
      : h('button', { onclick: () => actions.onDismissSaving() }, 'Close')));
    if (job.state === 'done') {
      wrap.append(h('p', { class: 'note small' }, 'Check it in ', h('a', { href: savedSchedulesLink() }, 'View My Saved Schedules'), '. Nothing was registered.'));
    }
    return wrap;
  }

  function builderBlock(state, courseData) {
    const b = state.builder;
    const sections = b ? b.sectionIds.map((id) => state.sections[id]).filter(Boolean) : [];
    const wrap = h('details', { class: 'builder' });
    wrap.open = builderOpen == null ? sections.length > 0 : builderOpen;
    wrap.addEventListener('toggle', () => { builderOpen = wrap.open; });

    const courses = [...new Set(sections.map((s) => s.course))];
    const { total } = unitsFor(sections, courseData);
    wrap.append(h('summary', null, sections.length
      ? `My schedule (${b.period}): ${courses.length} class${courses.length === 1 ? '' : 'es'}${total ? `, ${total} units` : ''}`
      : 'My schedule: empty'));

    const plans = Object.entries(state.plans).sort((x, y) => y[1].seenAt - x[1].seenAt);
    if (!sections.length) {
      wrap.append(h('p', { class: 'note small' },
        'Put your whole schedule together here: click "Add to my schedule" on any suggestion, or start from a saved schedule.'));
      if (plans.length) wrap.append(startFromPlan(plans));
      return wrap;
    }

    const clashing = new Set();
    for (const x of sections) for (const y of sections) {
      if (x.id < y.id && x.course !== y.course && SRH.sectionsConflict(x, y)) { clashing.add(x.id); clashing.add(y.id); }
    }
    const colorOf = (course) => COLORS[courses.indexOf(course) % COLORS.length];
    wrap.append(weekView(sections, clashing, colorOf));
    if (clashing.size) wrap.append(h('p', { class: 'note warn' }, 'Two classes overlap (outlined in red).'));
    const noTime = sections.filter(SRH.hasNoTime);
    if (noTime.length) wrap.append(h('p', { class: 'note small' }, `No meeting time listed: ${noTime.map((s) => `${s.course}-${s.section}`).join(', ')}`));

    for (const course of courses) {
      const mine = sections.filter((s) => s.course === course);
      const closed = mine.filter((s) => s.status === 'Closed' || s.status === 'Waitlist');
      wrap.append(h('div', { class: 'pick' },
        h('span', { class: 'dot', style: `background:${colorOf(course)}` }),
        h('div', { class: 'grow' },
          h('div', null, h('code', null, mine.map((s) => `${s.course}-${s.section}`).join(' + ')), ' ', h('span', { class: 'meta' }, mine[0].title)),
          closed.length ? h('div', { class: 'warn-text meta' }, closed.map((s) => `${s.course}-${s.section} is ${s.status}`).join(', ')) : null),
        h('button', { title: 'Remove from My schedule', onclick: () => actions.onBuilderRemove(course) }, '×')));
    }
    const units = unitsNote('Total', sections, courseData, state.prefs);
    if (units) wrap.append(units);

    wrap.append(h('div', { class: 'row-buttons' },
      copyButton(sections.map((s) => `${s.course}-${s.section}`).join(', ')),
      h('button', { onclick: () => actions.onBuilderClear() }, 'Start over')));
    const save = saveControls(sections);
    if (save) wrap.append(save);
    if (plans.length) wrap.append(startFromPlan(plans, true));
    return wrap;
  }

  function startFromPlan(plans, replace) {
    const select = h('select', { style: 'margin:6px 0 0' },
      h('option', { value: '' }, replace ? 'Replace with a saved schedule…' : 'Start from a saved schedule…'),
      plans.map(([key, p]) => h('option', { value: key }, `${p.name} (${p.period})`)));
    select.addEventListener('change', () => select.value && actions.onBuilderFromPlan(select.value));
    return select;
  }

  const STATE_LABEL = { missing: 'Missing', 'at-risk': 'At risk', ok: 'Open', registered: 'Registered' };

  function courseBlock(r) {
    const block = h('div', { class: `course ${r.state}` },
      h('h3', null, h('span', { class: 'state' }, STATE_LABEL[r.state]), h('span', { class: 'code' }, r.course), h('span', { class: 'title' }, r.title))
    );
    if (r.state === 'ok' || r.state === 'registered') return block;

    const why = r.state === 'missing'
      ? 'Not in your registered classes. Backups that fit around what you got:'
      : `${r.planSections.filter((s) => s.status && s.status !== 'Open').map((s) => `${s.course}-${s.section} is ${s.status}`).join(', ')}. Backups that fit the rest of this plan:`;
    block.append(h('p', { class: 'note' }, why));

    if (r.options.length) {
      block.append(...r.options.map(optionBlock));
      if (r.options.outsidePrefs) {
        const n = r.options.outsidePrefs;
        block.append(h('p', { class: 'note small' },
          `${n} more combination${n === 1 ? '' : 's'} left out because ${n === 1 ? "it doesn't" : "they don't"} fit your preferences.`));
      }
      if (r.options.some((o) => o.sections.length > 1)) {
        block.append(h('p', { class: 'note small' },
          'Some courses require a specific lab with each lecture. Workday checks this when you register, so if it refuses a pair, try the next one.'));
      }
    }
    else if (!r.seenOtherSections) {
      block.append(h('p', { class: 'note' },
        `I haven't seen other ${r.course} sections yet. Open ${catalogName} for this term and search "${r.course}", then come back.`));
    } else if (r.fullFormats && r.fullFormats.length) {
      const which = r.fullFormats.map((f) => f.toLowerCase()).join(' and ');
      block.append(h('p', { class: 'note' },
        `Every ${r.course} ${which} section is closed right now. Join a waitlist or ask the department about adding you${r.tagOptions && r.tagOptions.length ? ', or pick a course below' : ''}.`));
    } else block.append(h('p', { class: 'note' }, `The open ${r.course} sections all clash with your other classes.`));

    if (r.reqOptions && r.reqOptions.length) {
      block.append(h('h4', null, 'Other courses that fill the same major requirement'));
      for (const t of r.reqOptions) {
        block.append(h('div', { class: 'meta' }, `${t.course} – ${t.title} (${t.requirement})`), checkNote(t), optionBlock(t.option));
      }
    }
    if (r.tagOptions && r.tagOptions.length) {
      block.append(h('h4', null, 'Other courses with the same requirement tag'));
      for (const t of r.tagOptions) {
        block.append(h('div', { class: 'meta' }, `${t.course} – ${t.title} (${t.sharedTags.join(', ')})`), checkNote(t), optionBlock(t.option));
      }
    }
    if (r.hidden && r.hidden.length) block.append(hiddenList(r.hidden, 'backup'));
    return block;
  }

  // A prerequisite we couldn't check ourselves: show it so the student can.
  function checkNote(t) {
    return t.eligibility && t.eligibility.state === 'check'
      ? h('div', { class: 'note small issue' }, t.eligibility.reason)
      : ''; // Element.append would print null
  }

  // The best sections of `course` that fit around My schedule, with an Add button.
  function bestFit(course, state) {
    const known = Object.values(state.sections);
    const mine = known.filter((s) => s.course === course);
    if (!mine.length) return null;
    const period = mine[mine.length - 1].period;
    const b = state.builder && state.builder.period === period ? state.builder : null;
    const fixed = b ? b.sectionIds.map((id) => state.sections[id]).filter((s) => s && s.course !== course) : [];
    const formats = [...new Set(mine.filter((s) => s.period === period).map((s) => s.format))];
    const [best] = SRH.findCourseOptions({ course, period, formats, known, fixed, limit: 1, prefs: state.prefs });
    if (!best) return h('div', { class: 'meta warn-text' }, b ? 'No open sections fit My schedule' : 'No open sections seen');
    return h('div', { class: 'line' },
      h('span', { class: 'meta' }, `${b ? 'Fits My schedule' : 'Best pick'}: ${best.sections.map((s) => `${s.course}-${s.section} ${SRH.describeMeetings(s)}`).join(' + ')}`),
      addButton(best.sections));
  }

  // Classes left out because the student can't take them (yet), with the reason.
  function hiddenList(hidden, noun) {
    const list = h('details', { class: 'hidden-list' },
      h('summary', null, `${hidden.length} ${noun}${hidden.length === 1 ? '' : 's'} hidden: already taken or prerequisites not met`));
    for (const x of hidden) list.append(h('div', null, h('code', null, x.course), ` – ${x.reason}`));
    return list;
  }

  let currentEvaluation = null; // the student's major progress, for "Counts toward" labels
  let majorOpen = false; // keep the major section open across re-draws

  const REQ_LABEL = { done: 'Done', 'on-track': 'On track', missing: 'Needed', manual: 'Check' };

  // "Your major": progress through the major's requirements, from View My Courses
  // plus any AP/transfer credit the student marks.
  function majorBlock({ state, evaluation, programs, onSelectProgram, onAddCredit, onRemoveCredit }) {
    const wrap = h('details', { class: 'major' });
    wrap.open = majorOpen;
    wrap.addEventListener('toggle', () => { majorOpen = wrap.open; });
    const c = evaluation && evaluation.counts;
    wrap.append(h('summary', null, evaluation
      ? `Your major: ${c.done} done, ${c.onTrack} on track, ${c.missing} still needed`
      : programs.length ? 'Your major: choose it to see what you still need' : "Your major: this school's majors aren't added yet"));
    if (!programs.length) return wrap;

    const chosen = state.program || state.detectedProgram || '';
    const select = h('select', { onchange: (e) => onSelectProgram(e.target.value) },
      h('option', { value: '' }, 'Choose your major…'),
      programs.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => {
        const opt = h('option', { value: p.id }, `${p.name}, ${p.catalogYear} catalog`);
        if (p.id === chosen) opt.selected = true;
        return opt;
      }));
    wrap.append(select);
    if (!evaluation) return wrap;

    const prog = evaluation.program;
    wrap.append(h('p', { class: 'note small' },
      'From the ', h('a', { href: prog.source, target: '_blank', rel: 'noopener' }, `${prog.catalogYear} Bulletin`),
      '. Uses the classes in View My Courses (open it to update) and credit you mark. Grades are not checked. Not official: your Academic Progress page and advisor have the final say.'));
    if (!prog.checked) {
      wrap.append(h('p', { class: 'note warn' }, 'Not yet checked by a student in this major. Compare it with the Bulletin before relying on it.'));
    }

    for (const r of evaluation.requirements) {
      const row = h('div', { class: `req ${r.state}` }, h('span', { class: 'state' }, REQ_LABEL[r.state]), r.label);
      if (r.state === 'missing') {
        if (r.need) {
          row.append(h('div', { class: 'meta' }, r.remaining.join('; ')));
        } else {
          row.append(h('div', { class: 'chips' }, r.remainingSpecs.map((spec) => {
            const code = Array.isArray(spec) ? spec[0] : spec;
            return h('span', { class: 'chip' }, SRH.specLabel(spec),
              h('button', { title: 'I have AP or transfer credit for this', onclick: () => onAddCredit(code) }, 'have credit'));
          })));
        }
      }
      if (r.note && r.state !== 'done') row.append(h('div', { class: 'note small' }, r.note));
      wrap.append(row);
    }

    const input = h('input', { placeholder: 'Credit for another course, e.g. MATH 11' });
    wrap.append(h('div', { class: 'credit-row' }, input,
      h('button', { onclick: () => input.value.trim() && onAddCredit(input.value.trim().toUpperCase()) }, 'Add credit')));
    if (state.credits.length) {
      wrap.append(h('div', { class: 'chips' }, h('span', { class: 'meta' }, 'Marked as credit:'),
        state.credits.map((code) => h('span', { class: 'chip' }, code,
          h('button', { title: 'Remove', onclick: () => onRemoveCredit(code) }, '×')))));
    }
    return wrap;
  }

  // On a course search page: which classes shown count toward something still needed.
  function neededOnPage(page, evaluation, eligible, state) {
    if (page.kind !== 'catalog' || !evaluation || !page.sections.length) return null;
    const groups = new Map();
    const notYet = new Map();
    for (const s of page.sections) {
      const toward = SRH.countsToward(evaluation, s.course);
      if (!toward.length) continue;
      const check = eligible ? eligible(s.course, s.period) : { state: 'ok' };
      if (check.state === 'taken' || check.state === 'blocked') {
        notYet.set(s.course, { course: s.course, ...check });
        continue;
      }
      if (!groups.has(s.course)) groups.set(s.course, { title: s.title, toward, open: 0, check });
      if (s.status !== 'Closed') groups.get(s.course).open += 1;
    }
    if (!groups.size && !notYet.size) {
      return h('p', { class: 'note' }, 'None of the classes shown here count toward what you still need for your major.');
    }
    if (!groups.size) {
      return h('div', null, h('p', { class: 'note' }, "The classes here that count toward your major aren't ones you can take yet."),
        hiddenList([...notYet.values()], 'class'));
    }
    const block = h('div', { class: 'course ok' }, h('h4', null, 'Classes on this page you still need'));
    for (const [course, g] of groups) {
      block.append(h('div', { class: 'option' },
        h('div', { class: 'line' }, h('code', null, course), h('span', { class: 'meta' }, g.title)),
        h('div', { class: 'counts' }, `Counts toward: ${g.toward.join('; ')}`),
        g.check.state === 'check' ? h('div', { class: 'note small issue' }, g.check.reason) : null,
        h('div', { class: 'line' }, h('span', { class: `meta${g.open ? '' : ' warn-text'}` },
          g.open ? `${g.open} open section${g.open === 1 ? '' : 's'} shown` : 'All sections shown are closed'), copyButton(course)),
        bestFit(course, state)));
    }
    if (notYet.size) block.append(hiddenList([...notYet.values()], 'class'));
    return block;
  }

  // "Your preferences": a few questions that shape the suggestions. Open until answered.
  let prefsOpen = null; // null = follow whether they've been answered
  const YEAR_LABEL = { 'first-year': 'First-year', sophomore: 'Sophomore', junior: 'Junior', senior: 'Senior' };
  const DAYS = [['M', 'Mon'], ['T', 'Tue'], ['W', 'Wed'], ['Th', 'Thu'], ['F', 'Fri']];
  // Time choices are the real start and end times of classes seen so far, so every
  // choice is a time a class actually starts or ends. Until enough classes have been
  // seen, typical times are used (SCU's earliest classes start at 8:00 AM).
  const TYPICAL_STARTS = [480, 555, 600, 630, 705, 780, 840, 855, 930, 1005];
  const TYPICAL_ENDS = [770, 845, 920, 940, 995, 1050, 1070, 1160, 1215, 1260];
  function timeChoices(state, kind) {
    const seen = new Set();
    for (const sec of Object.values(state.sections || {})) {
      for (const m of sec.meetings || []) seen.add(kind === 'start' ? m.start : m.end);
    }
    let list = seen.size >= 6 ? [...seen] : kind === 'start' ? TYPICAL_STARTS : TYPICAL_ENDS;
    // Earliest class: morning and early afternoon starts. Done by: ends from midday on.
    list = list.filter((m) => (kind === 'start' ? m >= 7 * 60 && m <= 14 * 60 : m >= 12 * 60));
    const saved = state.prefs && (kind === 'start' ? state.prefs.earliest : state.prefs.latest);
    if (saved != null) list.push(saved);
    return [...new Set(list)].sort((a, b) => a - b);
  }

  function prefsSummary(p) {
    if (!p) return 'Your preferences: answer 4 quick questions';
    const parts = [];
    if (p.year) parts.push(YEAR_LABEL[p.year]);
    if (p.units) parts.push(`${p.units} units`);
    if (p.earliest != null) parts.push(`from ${SRH.formatClock(p.earliest)}`);
    if (p.latest != null) parts.push(`until ${SRH.formatClock(p.latest)}`);
    if (p.daysOff && p.daysOff.length) {
      const names = { M: 'Mondays', T: 'Tuesdays', W: 'Wednesdays', Th: 'Thursdays', F: 'Fridays' };
      parts.push(`${p.daysOff.map((d) => names[d] || d).join(', ')} off`);
    }
    return `Your preferences: ${parts.join(' · ') || 'none set'}`;
  }

  function prefsBlock(state, onSavePrefs) {
    const p = state.prefs || {};
    const wrap = h('details', { class: 'prefs' });
    wrap.open = prefsOpen == null ? !state.prefs : prefsOpen;
    wrap.addEventListener('toggle', () => { prefsOpen = wrap.open; });
    wrap.append(h('summary', null, prefsSummary(state.prefs)));

    const select = (value, options) => {
      const el = h('select', null, options.map(([v, label]) => {
        const opt = h('option', { value: v }, label);
        if (String(v) === String(value == null ? '' : value)) opt.selected = true;
        return opt;
      }));
      return el;
    };
    const year = select(p.year || '', [['', 'Choose…'], ...Object.entries(YEAR_LABEL)]);
    const units = h('input', { type: 'number', min: '1', max: '30', placeholder: '16', value: p.units || '' });
    const earliest = select(p.earliest ?? '', [['', 'Any time'], ...timeChoices(state, 'start').map((m) => [m, SRH.formatClock(m)])]);
    const latest = select(p.latest ?? '', [['', 'Any time'], ...timeChoices(state, 'end').map((m) => [m, SRH.formatClock(m)])]);
    const dayBoxes = DAYS.map(([d, label]) => {
      const box = h('input', { type: 'checkbox', value: d });
      box.checked = (p.daysOff || []).includes(d);
      return h('label', null, box, label);
    });

    const save = () => {
      const num = (el) => (el.value === '' ? null : Number(el.value));
      onSavePrefs({
        year: year.value || null,
        units: num(units),
        earliest: num(earliest),
        latest: num(latest),
        daysOff: dayBoxes.map((l) => l.firstChild).filter((b) => b.checked).map((b) => b.value),
      });
      prefsOpen = false;
    };

    wrap.append(h('div', { class: 'form' },
      h('span', null, 'Your year'), year,
      h('span', null, 'Units per term'), h('div', { class: 'units' }, units),
      h('span', null, 'Earliest class'), earliest,
      h('span', null, 'Done by'), latest,
      h('span', null, 'Days off'), h('div', { class: 'days' }, dayBoxes),
      h('button', { class: 'save', onclick: save }, 'Save')
    ));
    wrap.append(h('p', { class: 'note small' },
      'Your year is used for class-standing prerequisites. Backups outside your times or days are left out unless nothing else fits.'));
    return wrap;
  }

  // Units for a set of sections, one count per course (a lecture and its lab section
  // are the same course). Uses Workday's units, else the catalog's.
  function unitsFor(sections, courseData) {
    const byCourse = new Map();
    let unknown = 0;
    for (const s of sections) {
      const u = parseFloat(s.units) || SRH.catalogUnits(courseData, s.course);
      if (u) byCourse.set(s.course, Math.max(byCourse.get(s.course) || 0, u));
      else if (!byCourse.has(s.course)) byCourse.set(s.course, 0);
    }
    for (const v of byCourse.values()) if (!v) unknown += 1;
    return { total: [...byCourse.values()].reduce((a, b) => a + b, 0), unknown };
  }

  function unitsNote(label, sections, courseData, prefs) {
    const { total, unknown } = unitsFor(sections, courseData);
    if (!total) return null;
    let text = `${label}: ${total} units${unknown ? ` (+${unknown} class${unknown === 1 ? '' : 'es'} with units unknown)` : ''}`;
    let warn = false;
    const goal = prefs && prefs.units;
    if (goal && total < goal) {
      text += `, ${goal - total} below your ${goal}`;
      warn = true;
    } else if (goal && total > goal) text += `, ${total - goal} more than your ${goal}`;
    else if (goal) text += ', matches your goal';
    return h('p', { class: warn ? 'note warn' : 'note' }, `${text}.`);
  }

  // The course-search report that shows a table with seats at this school.
  let catalogName = 'Find Course Sections';

  function create({ school, programs = [], courseData = null, onSavePrefs, onBuilderAdd, onBuilderRemove, onBuilderFromPlan, onBuilderClear, onSaveToWorkday, onStopSaving, onDismissSaving, onSelectPlan, onSelectProgram, onAddCredit, onRemoveCredit, onClear }) {
    if (school && school.catalogReports.length) catalogName = school.catalogReports[0];
    actions = { onBuilderAdd, onBuilderRemove, onBuilderFromPlan, onBuilderClear, onSaveToWorkday, onStopSaving, onDismissSaving };
    const host = document.createElement('srh-panel');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(h('style', null, CSS));
    const panel = h('div', { class: 'panel collapsed' });
    const badge = h('span', { class: 'badge', hidden: '' });
    const body = h('div', { class: 'body' });
    const header = h('header', { title: 'Click to open or close. Drag the closed tab up or down to move it.' },
      h('strong', null, 'Registration Helper'), badge);
    panel.append(header, body);
    shadow.append(panel);
    document.documentElement.append(host);

    // Click toggles the panel. When closed, dragging moves the tab up or down the
    // right edge (in case it covers something), and the spot is remembered.
    const UI_KEY = 'srh:ui';
    const placeTab = (top) => panel.style.setProperty('--tab-top', `${top}px`);
    chrome.storage.local.get(UI_KEY).then((d) => d[UI_KEY] && placeTab(d[UI_KEY].top));
    let drag = null;
    header.addEventListener('pointerdown', (e) => {
      drag = { y: e.clientY, top: panel.getBoundingClientRect().top, moved: false };
      header.setPointerCapture(e.pointerId);
    });
    header.addEventListener('pointermove', (e) => {
      if (!drag || !panel.classList.contains('collapsed')) return;
      const dy = e.clientY - drag.y;
      if (Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) placeTab(Math.min(Math.max(8, drag.top + dy), window.innerHeight - 48));
    });
    header.addEventListener('pointerup', () => {
      if (!drag) return;
      const { moved } = drag;
      drag = null;
      if (moved) chrome.storage.local.set({ [UI_KEY]: { top: parseInt(panel.style.getPropertyValue('--tab-top'), 10) } });
      else panel.classList.toggle('collapsed');
    });

    function render({ state, page, results, evaluation, eligible, saving }) {
      currentEvaluation = evaluation || null;
      savingContext = saving || { job: null, stage: null, scheduleName: null };
      body.replaceChildren();
      const progress = savingBlock();
      if (progress) body.append(progress);
      if (savingContext.stage === 'search' && !(state.builder && state.builder.sectionIds.length)) {
        body.append(h('p', { class: 'note' }, 'Build My schedule first (add classes from suggestions or a saved schedule), then come back here to add it all at once.'));
      }
      builderIds = new Set(state.builder ? state.builder.sectionIds : []);
      body.append(prefsBlock(state, onSavePrefs));
      body.append(builderBlock(state, courseData));
      body.append(majorBlock({ state, evaluation, programs, onSelectProgram, onAddCredit, onRemoveCredit }));
      const plans = Object.entries(state.plans).sort((a, b) => b[1].seenAt - a[1].seenAt);
      const problems = results ? results.filter((r) => r.state === 'missing' || r.state === 'at-risk').length : 0;
      badge.textContent = problems;
      badge.hidden = problems === 0;

      if (page.unsupported) {
        body.append(h('p', { class: 'note warn' },
          school && school.catalogReports.length
            ? `This course search shows cards without seats or lecture/lab. Search Workday for "${catalogName}" and use that one instead.`
            : "This course search shows cards without seats or lecture/lab, so I can't read it. If your school has another course-search report that shows a table, use that one."));
      }
      if (page.unreadable) {
        body.append(h('p', { class: 'note warn' },
          "I can see a table on this page but couldn't read any classes from it. Workday may have changed its layout, so my suggestions may be out of date until the extension is updated."));
      }
      const needed = neededOnPage(page, evaluation, eligible, state);
      if (needed) body.append(needed);
      if (page.sections.length) {
        body.append(h('p', { class: 'note' }, `Read ${page.sections.length} section${page.sections.length === 1 ? '' : 's'} from this page.`));
      }

      if (!plans.length) {
        body.append(h('p', { class: 'note' },
          'Open one of your saved schedules (View My Saved Schedules → click its name) and I will check it.'));
      } else {
        const select = h('select', { onchange: (e) => onSelectPlan(e.target.value) },
          plans.map(([key, p]) => {
            const opt = h('option', { value: key }, `${p.name} (${p.period})`);
            if (key === state.activePlan) opt.selected = true;
            return opt;
          })
        );
        body.append(select);
        const plan = state.plans[state.activePlan];
        const reg = plan && state.registered[plan.period];
        const planSections = plan ? plan.sectionIds.map((id) => state.sections[id]).filter(Boolean) : [];
        const regSections = reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : [];
        const regCount = new Set(regSections.filter((s) => s.registration === 'Registered').map((s) => s.course)).size;
        let modeNote;
        if (reg && SRH.registrationDone(planSections, regSections)) {
          modeNote = `Compared with your registered classes (seen ${ago(reg.seenAt)}).`;
        } else if (regCount) {
          modeNote = `You're registered for ${regCount} class${regCount === 1 ? '' : 'es'} this term but haven't registered from this plan yet, so I'm checking it as a plan. Classes you already have count as busy times.`;
        } else {
          modeNote = 'Not registered yet for this term, as far as I know. After registering, open View My Courses and I will look for anything missing.';
        }
        body.append(h('p', { class: 'note' }, modeNote));
        const afterReg = reg && SRH.registrationDone(planSections, regSections);
        const units = afterReg
          ? unitsNote('Registered', regSections.filter((s) => s.registration === 'Registered'), courseData, state.prefs)
          : unitsNote('This plan', planSections, courseData, state.prefs);
        if (units) body.append(units);
        if (results && results.length) body.append(...results.map(courseBlock));
      }

      body.append(h('p', { class: 'note small' }, school && school.known
        ? `School: ${school.name}`
        : `School: ${school ? school.tenant : 'unknown'} (no school settings yet, using the general rules)`));
      body.append(h('footer', null,
        h('span', null, 'Only reads pages you open. You register yourself.'),
        h('button', { onclick: onClear }, 'Clear data')
      ));
    }

    return {
      host,
      render,
      expand: () => panel.classList.remove('collapsed'),
      setVisible: (visible) => { host.style.display = visible ? '' : 'none'; },
    };
  }

  root.SRH = Object.assign(root.SRH || {}, { panel: { create } });
})(globalThis);
