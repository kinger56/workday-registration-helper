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
    if (option.waitlist) return 'Waitlist only';
    if (option.noTime) return 'No time conflict on paper, but check when it actually meets';
    if (option.stale) return 'Fit your schedule when last seen. Reopen the search to confirm seats';
    return 'Fits your schedule';
  }

  function optionBlock(option) {
    const label = option.sections.map((s) => `${s.course}-${s.section}`).join(' + ');
    return h('div', { class: 'option' },
      option.sections.map(sectionLine),
      h('div', { class: 'line' }, h('span', { class: 'meta' }, optionSummary(option)), copyButton(label))
    );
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
        block.append(h('div', { class: 'meta' }, `${t.course} – ${t.title} (${t.requirement})`), optionBlock(t.option));
      }
    }
    if (r.tagOptions && r.tagOptions.length) {
      block.append(h('h4', null, 'Other courses with the same requirement tag'));
      for (const t of r.tagOptions) {
        block.append(h('div', { class: 'meta' }, `${t.course} – ${t.title} (${t.sharedTags.join(', ')})`), optionBlock(t.option));
      }
    }
    return block;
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
  function neededOnPage(page, evaluation) {
    if (page.kind !== 'catalog' || !evaluation || !page.sections.length) return null;
    const groups = new Map();
    for (const s of page.sections) {
      const toward = SRH.countsToward(evaluation, s.course);
      if (!toward.length) continue;
      if (!groups.has(s.course)) groups.set(s.course, { title: s.title, toward, open: 0 });
      if (s.status !== 'Closed') groups.get(s.course).open += 1;
    }
    if (!groups.size) {
      return h('p', { class: 'note' }, 'None of the classes shown here count toward what you still need for your major.');
    }
    const block = h('div', { class: 'course ok' }, h('h4', null, 'Classes on this page you still need'));
    for (const [course, g] of groups) {
      block.append(h('div', { class: 'option' },
        h('div', { class: 'line' }, h('code', null, course), h('span', { class: 'meta' }, g.title)),
        h('div', { class: 'counts' }, `Counts toward: ${g.toward.join('; ')}`),
        h('div', { class: 'line' }, h('span', { class: `meta${g.open ? '' : ' warn-text'}` },
          g.open ? `${g.open} open section${g.open === 1 ? '' : 's'} shown` : 'All sections shown are closed'), copyButton(course))));
    }
    return block;
  }

  // The course-search report that shows a table with seats at this school.
  let catalogName = 'Find Course Sections';

  function create({ school, programs = [], onSelectPlan, onSelectProgram, onAddCredit, onRemoveCredit, onClear }) {
    if (school && school.catalogReports.length) catalogName = school.catalogReports[0];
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

    function render({ state, page, results, evaluation }) {
      currentEvaluation = evaluation || null;
      body.replaceChildren();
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
      const needed = neededOnPage(page, evaluation);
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
