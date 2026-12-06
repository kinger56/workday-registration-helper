// The floating panel in the corner of Workday. It lives in a shadow root so
// Workday's styles and ours never mix. All text is set with textContent.
(function (root) {
  'use strict';
  const SRH = root.SRH;

  const CSS = `
    :host { all: initial; }
    /* Open: below Workday's top bar. Closed: a small tab on the right edge, halfway down,
       so it never covers the OK / Cancel buttons at the bottom of Workday's forms. */
    .panel { position: fixed; right: 16px; top: 72px; z-index: 2147483000; width: 380px; max-width: calc(100vw - 32px); box-sizing: border-box;
      max-height: calc(100vh - 96px); display: flex; flex-direction: column; background: #fff; color: #1f2328;
      border: 1px solid #d0d7de; border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.18);
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .panel:not(.collapsed) { zoom: var(--zoom, 1); }
    .panel.placed:not(.collapsed) { left: var(--x); top: var(--y); right: auto; max-height: none; }
    .panel.sized:not(.collapsed) { width: var(--w); height: var(--h); max-width: none; max-height: none; }
    .panel.placed:not(.collapsed):not(.sized) { max-height: calc(100vh / var(--zoom, 1) - var(--y) - 16px); }
    .panel.sized .body { flex: 1; min-height: 0; }
    .panel:not(.collapsed) header { cursor: move; touch-action: none; }
    .hbtn { background: rgba(255,255,255,.15); border-color: rgba(255,255,255,.35); color: #fff; font-size: 11px; padding: 0 6px; line-height: 18px; }
    .hbtn:hover { background: rgba(255,255,255,.3); }
    .panel.collapsed .hbtn, .panel.collapsed .rs { display: none; }
    .rs { position: absolute; z-index: 3; touch-action: none; }
    .rs-n, .rs-s { left: 10px; right: 10px; height: 6px; cursor: ns-resize; }
    .rs-n { top: -3px; } .rs-s { bottom: -3px; }
    .rs-e, .rs-w { top: 10px; bottom: 10px; width: 6px; cursor: ew-resize; }
    .rs-e { right: -3px; } .rs-w { left: -3px; }
    .rs-ne, .rs-nw, .rs-se, .rs-sw { width: 14px; height: 14px; }
    .rs-nw { left: -3px; top: -3px; cursor: nwse-resize; } .rs-ne { right: -3px; top: -3px; cursor: nesw-resize; }
    .rs-sw { left: -3px; bottom: -3px; cursor: nesw-resize; }
    .rs-se { right: 0; bottom: 0; width: 16px; height: 16px; cursor: nwse-resize; }
    .grip {
      background: linear-gradient(135deg, transparent 50%, #8c959f 50%, #8c959f 60%, transparent 60%, transparent 70%, #8c959f 70%, #8c959f 80%, transparent 80%);
      border-bottom-right-radius: 12px; }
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
    .major h2 { margin-bottom: 6px; }
    .major > select { width: 100%; margin-bottom: 4px; }
    .map { position: relative; margin: 8px 0 10px; }
    .map-head { display: flex; align-items: baseline; gap: 4px; flex-wrap: wrap; }
    .map-head .map-open { margin-left: auto; font-size: 11px; padding: 1px 8px; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 10px; color: #57606a; margin: 4px 0 2px; }
    .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 3px; vertical-align: -1px; border: 1px solid; }
    .map-area { position: relative; }
    .map-area .arrows { position: absolute; left: 0; top: 0; pointer-events: none; overflow: visible; }
    .arrows path { fill: none; stroke: #8c959f; stroke-width: 1; opacity: .45; }
    .arrows path.todo { stroke: #cf222e; }
    .map:not(.big) .arrows path { opacity: 0; }
    .map.big .arrows path { opacity: .3; }
    .map.focus .arrows path { opacity: .06; }
    .map.focus:not(.big) .arrows path:not(.hi) { opacity: 0; }
    .map.focus .arrows path.hi { opacity: 1; stroke-width: 1.6; }
    .node.pinned { box-shadow: 0 0 0 2px #0969da; }
    .pop { position: absolute; z-index: 3; width: 220px; background: #fff; border: 1px solid #d0d7de; border-radius: 8px; padding: 8px 10px;
      box-shadow: 0 4px 14px rgba(0,0,0,.15); font-size: 12px; opacity: 1 !important; }
    .pop-x { position: absolute; right: 4px; top: 2px; border: 0; background: none; font-size: 15px; padding: 0 4px; }
    .pop-line { margin-top: 6px; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
    .pop-line button { font-size: 11px; padding: 2px 6px; }
    .map.focus .node { opacity: .35; }
    .map.focus .node.near { opacity: 1; }
    .year { font-size: 11px; font-weight: 700; color: #1f2328; margin: 10px 0 2px; border-bottom: 1px solid #eaeef2; }
    .qgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px 14px; }
    .qcol { display: flex; flex-direction: column; gap: 4px; position: relative; z-index: 1; }
    .qname { font-size: 10px; color: #8c959f; }
    .anyq { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-top: 4px; position: relative; z-index: 1; }
    .anyq .qname { margin-right: 4px; }
    .node { font: 600 10px ui-monospace, Menlo, monospace; border: 1px solid; border-radius: 5px; padding: 2px 4px; line-height: 1.2;
      background: #fff; cursor: pointer; transition: opacity .1s; }
    .node small { display: block; font-weight: 400; font-size: 9px; }
    .n-done { background: #dafbe1; border-color: #1a7f37; color: #116329; }
    .n-in-progress { background: #f0fff4; border-color: #1a7f37; border-style: dashed; color: #116329; }
    .n-needed { background: #ffebe9; border-color: #cf222e; color: #a40e26; }
    .n-spot { font-family: inherit; font-weight: 400; }
    .n-slot { background: #f6f8fa; border-color: #d0d7de; color: #57606a; font-family: inherit; font-weight: 400; }
    .overlay { position: fixed; inset: 0; background: rgba(31,35,40,.45); z-index: 2147483647; display: flex; align-items: center; justify-content: center; }
    .sheet { position: relative; background: #fff; border-radius: 12px; padding: 16px 20px; width: min(960px, 94vw); max-height: 90vh; overflow: auto;
      font: 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1f2328; box-shadow: 0 8px 30px rgba(0,0,0,.25); }
    .sheet .close { position: absolute; right: 10px; top: 8px; font-size: 18px; padding: 0 8px; }
    .map.big .node { font-size: 12px; padding: 4px 6px; }
    .map.big .node small { font-size: 11px; }
    .map.big .qgrid { gap: 6px 40px; }
    .map.big .qname, .map.big .legend { font-size: 12px; }
    .map.big .year { font-size: 13px; }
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
    .tabs { display: flex; border-bottom: 1px solid #d0d7de; margin: -10px -12px 10px; background: #f6f8fa; }
    .tabs button { flex: 1; border: 0; border-radius: 0; background: none; padding: 8px 4px; font-size: 12px; font-weight: 600;
      color: #57606a; border-bottom: 2px solid transparent; }
    .tabs button.on { color: #9e1b32; border-bottom-color: #9e1b32; background: #fff; }
    .tabs .count { background: #cf222e; color: #fff; border-radius: 8px; padding: 0 5px; margin-left: 4px; font-size: 10px; }
    .steps { display: flex; gap: 4px; margin-bottom: 10px; }
    .steps button { flex: 1; font-size: 10px; padding: 4px 2px; line-height: 1.2; border-radius: 6px; color: #57606a; }
    .steps button b { display: block; font-size: 13px; }
    .steps button.on { background: #9e1b32; color: #fff; border-color: #9e1b32; }
    .steps button.past { background: #dafbe1; color: #116329; border-color: #b4e5c0; }
    h2 { font-size: 14px; margin: 0 0 4px; }
    .lead { color: #1f2328; font-size: 12px; margin: 0 0 10px; }
    .nav { display: flex; justify-content: space-between; margin-top: 12px; }
    .nav button { font-size: 12px; padding: 3px 12px; }
    .card { border: 1px solid #d0d7de; border-radius: 6px; padding: 6px 8px; margin-top: 6px; background: #fff; }
    .card .line { align-items: center; }
    .grow { flex: 1; }
    .wish { display: flex; flex-direction: column; gap: 4px; margin-bottom: 6px; }
    .wish-row { display: flex; gap: 6px; align-items: flex-start; border: 1px solid #d0d7de; border-radius: 6px; padding: 5px 8px; }
    .wish-row.off { opacity: .6; }
    .wish-row code { font-weight: 700; }
    .wish-title { font-size: 12px; }
    .wish-row .x { border: 0; background: none; font-size: 16px; line-height: 1; padding: 0 4px; color: #57606a; }
    .wish-row .small, .note.small.warn { font-size: 11px; }
    input.search { width: 100%; box-sizing: border-box; font: inherit; font-size: 13px; padding: 6px 8px; margin-top: 8px; border: 1px solid #d0d7de; border-radius: 6px; }
    .results { display: flex; flex-direction: column; margin-top: 2px; }
    .result { text-align: left; border: 0; border-bottom: 1px solid #eaeef2; background: #fff; padding: 5px 6px; font-size: 12px; border-radius: 0; }
    .result:hover:not([disabled]) { background: #f6f8fa; }
    .result[disabled] { opacity: .5; }
    .tag { font-size: 10px; background: #ddf4ff; color: #0969da; border-radius: 4px; padding: 0 4px; white-space: nowrap; }
    .plan-row { display: flex; align-items: center; gap: 8px; border: 1px solid #d0d7de; border-radius: 8px; padding: 6px 8px; margin-bottom: 6px; }
    .plan-row.on, .card.on { border-color: #9e1b32; background: #fff5f6; }
    .problem { border: 1px solid #d0d7de; border-left: 4px solid #cf222e; border-radius: 6px; padding: 8px 10px; margin-bottom: 10px; }
    .problem.at-risk { border-left-color: #d4a72c; }
    .problem h3 { margin: 0 0 2px; font-size: 13px; }
    .good { color: #116329; background: #dafbe1; border-radius: 6px; padding: 6px 8px; font-size: 12px; margin: 0 0 8px; }
    .big { font-size: 13px; padding: 6px 12px; margin-top: 6px; }
    .seg { display: flex; gap: 4px; margin-top: 4px; }
    .seg button { flex: 1; font-size: 11px; padding: 4px 2px; line-height: 1.25; color: #57606a; }
    .seg button b { display: block; font-size: 12px; color: #1f2328; }
    .seg button.on { border-color: #9e1b32; background: #fff5f6; box-shadow: inset 0 -3px 0 #9e1b32; }
    .next { display: flex; flex-direction: column; align-items: stretch; gap: 2px; margin-top: 10px; padding: 8px 10px;
      border: 1px solid #d0d7de; border-radius: 8px; background: #f6f8fa; }
    .next .big { margin-top: 6px; }
    details.more { margin-top: 10px; }
    details.more > * + * { margin-top: 4px; }
    ol.how { margin: 4px 0 8px; padding-left: 18px; font-size: 12px; }
    ol.how li { margin-bottom: 4px; }
    .ask { position: absolute; inset: 0; background: rgba(255,255,255,.96); border-radius: 12px; display: flex; flex-direction: column;
      justify-content: center; padding: 20px; gap: 12px; z-index: 2; }
    .ask p { margin: 0; font-size: 13px; white-space: pre-line; }
    .ask .row-buttons { justify-content: flex-end; }
    .ask button { font-size: 13px; padding: 4px 14px; }
    footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px;
      color: #57606a; font-size: 11px; }
  `;

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v === false || v == null) continue; // disabled: false means not disabled
      else el.setAttribute(k, v === true ? '' : v);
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

  // Callbacks from create(), used by the blocks below.
  let actions = {};
  let builderIds = new Set(); // sections in the new schedule
  let builderNow = null; // the new schedule: { key, period, sectionIds, edited }

  const labelOf = (sections) => sections.map((s) => `${s.course}-${s.section}`).join(' + ');

  // "MWF 1:00 PM · Th 8:00 AM"
  function whenText(sections) {
    return sections.map((s) => (SRH.hasNoTime(s)
      ? 'time not listed'
      : s.meetings.map((m) => `${m.days.join('')} ${SRH.formatClock(m.start)}–${SRH.formatClock(m.end)}`).join(', '))).join(' · ');
  }

  // Put these sections in the new schedule, in place of `replaces` (or their own course).
  function swapButton(sections, replaces, label = 'Swap in') {
    const inBuilder = sections.every((s) => builderIds.has(s.id));
    if (inBuilder) return h('span', { class: 'tag' }, '✓ In your new schedule');
    return h('button', {
      class: 'primary',
      title: label === 'Add' ? 'Add this class to your new schedule' : 'Use this in your new schedule instead',
      onclick: () => actions.onBuilderAdd(sections.map((s) => s.id), replaces),
    }, label);
  }

  // One backup: what it is, when it meets, seats, and a Swap in button. Everything else
  // (instructor, when the seats were seen) is in the tooltip.
  function backupCard(option, { why, eligibility, replaces, add, detail } = {}) {
    const secs = option.sections;
    const bits = [whenText(secs)];
    if (option.waitlist) bits.push('waitlist only');
    else if (typeof option.seatsLeft === 'number') bits.push(`${option.seatsLeft} seat${option.seatsLeft === 1 ? '' : 's'} left`);
    const tip = secs.map((s) => `${s.course}-${s.section} ${s.format}${s.instructor ? ` · ${s.instructor}` : ''} · seen ${ago(s.seenAt)}`).join('\n');
    return h('div', { class: 'card', title: tip },
      h('div', { class: 'line' }, h('code', null, labelOf(secs)), why ? h('span', { class: 'tag' }, why) : '', h('span', { class: 'grow' }), swapButton(secs, replaces, add ? 'Add' : 'Swap in')),
      detail ? h('div', { class: 'meta' }, detail) : '',
      h('div', { class: 'meta' }, bits.join(' · ')),
      option.prefIssues && option.prefIssues.length ? h('div', { class: 'meta issue' }, `Doesn't fit your preferences: ${option.prefIssues.join(', ')}`) : '',
      option.stale ? h('div', { class: 'meta issue' }, `Seats seen ${ago(secs[0].seenAt)}. Reopen the course search to check.`) : '',
      option.noTime ? h('div', { class: 'meta issue' }, 'No meeting time listed: check when it really meets.') : '',
      eligibility && eligibility.state === 'check' ? h('div', { class: 'meta issue' }, eligibility.reason) : '');
  }

  // Same as swapButton, for a section list on the course search page.
  function addButton(sections) {
    return swapButton(sections);
  }

  // ---- My schedule: every class picked so far, on one week view ----
  const COLORS = ['#9e1b32', '#0969da', '#1a7f37', '#8250df', '#bc4c00', '#1b7c83', '#cf222e', '#6e7781'];
  const WEEKDAYS = [['M', 'Mon'], ['T', 'Tue'], ['W', 'Wed'], ['Th', 'Thu'], ['F', 'Fri']];

  function weekView(sections, clashing, colorOf, scale = 0.32) { // scale: px per minute
    const meetings = sections.flatMap((s) => (s.meetings || []).map((m) => ({ s, m })));
    const start = Math.min(8 * 60, ...meetings.map((x) => x.m.start));
    const end = Math.max(17 * 60, ...meetings.map((x) => x.m.end));
    const first = Math.floor(start / 60) * 60;
    const last = Math.ceil(end / 60) * 60;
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

  // Where the student is in Workday decides what "Add to a Workday saved schedule" does.
  let savingContext = { job: null, stage: null, scheduleName: null };

  function catalogLink() {
    const tenant = location.pathname.split('/').filter(Boolean)[0] || '';
    return `${location.origin}/${tenant}/d/search.htmld?q=${encodeURIComponent(catalogName)}`;
  }

  function savedSchedulesLink() {
    const tenant = location.pathname.split('/').filter(Boolean)[0] || '';
    return `${location.origin}/${tenant}/d/search.htmld?q=View%20My%20Saved%20Schedules`;
  }

  // Progress of putting My schedule into a Workday saved schedule.
  function savingBlock() {
    const job = savingContext.job;
    if (!job) return null;
    if (job.kind === 'scan') {
      if (job.state === 'done') return null;
      const wrap = h('div', { class: 'card' }, h('strong', null, job.state === 'running'
        ? `Looking up classes for ${job.period}: ${job.index} of ${job.items.length}`
        : `Stopped looking up classes (${job.index} of ${job.items.length})`));
      if (job.state === 'running') wrap.append(h('p', { class: 'note small' }, `Searching ${catalogName} for ${job.items[job.index] || '…'}. Leave this tab open.`));
      if (job.error) wrap.append(h('p', { class: 'note warn' }, job.error));
      wrap.append(h('div', { class: 'row-buttons' }, job.state === 'running'
        ? h('button', { onclick: () => actions.onStopSaving() }, 'Stop')
        : [h('button', { class: 'primary', onclick: () => actions.onResumeSaving() }, 'Continue'),
          h('button', { onclick: () => actions.onDismissSaving() }, 'Close')]));
      return wrap;
    }
    const total = job.items.length;
    const doneCount = job.results.length;
    const title = job.state === 'running' && job.create && !job.created
      ? `Creating "${job.create.name}" in Workday…`
      : job.state === 'running'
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
      : [job.state === 'stopped' && job.items[job.index] ? h('button', { class: 'primary', onclick: () => actions.onResumeSaving() }, 'Continue') : '',
        h('button', { onclick: () => actions.onDismissSaving() }, 'Close')]));
    if (job.next && job.next.length) {
      wrap.append(h('p', { class: 'note small' }, `Next: ${job.next.map((n) => `"${n.createName}"`).join(', ')}.`));
    }
    for (const d of job.done || []) {
      const bad = d.results.filter((r) => !r.ok);
      wrap.append(h('p', { class: 'note small' }, `"${d.schedule}": ${d.results.length - bad.length} added${bad.length ? `, ${bad.length} refused (${bad.map((r) => r.course).join(', ')})` : ''}.`));
    }
    if (job.state === 'done') {
      wrap.append(h('p', { class: 'note small' }, 'Check it in ', h('a', { href: savedSchedulesLink() }, 'View My Saved Schedules'), '. Nothing was registered.'));
    }
    return wrap;
  }

  // Backups for a class, as cards. Only ones that work: open seats (waitlist-only
  // sections are left out) that fit the rest of the week.
  function backupList(r) {
    const all = [
      ...r.options.map((option) => ({ option })),
      ...(r.reqOptions || []).map((t) => ({ option: t.option, why: 'other class, same requirement', eligibility: t.eligibility, replaces: r.course })),
      ...(r.tagOptions || []).map((t) => ({ option: t.option, why: `other class, ${t.sharedTags[0].split('::').pop().trim()}`, eligibility: t.eligibility, replaces: r.course })),
    ];
    const backups = all.filter((b) => !b.option.waitlist);
    const waitlisted = all.length - backups.length;
    const out = [];
    if (backups.length) {
      out.push(h('div', { class: 'meta' }, 'Pick one to swap in. Each has open seats and fits the rest of your week:'));
      out.push(...backups.slice(0, 3).map((b) => backupCard(b.option, b)));
      if (backups.length > 3) {
        const more = h('details', { class: 'hidden-list' }, h('summary', null, `${backups.length - 3} more`));
        more.append(...backups.slice(3).map((b) => backupCard(b.option, b)));
        out.push(more);
      }
      if (r.options.some((o) => o.sections.length > 1 && !o.waitlist)) {
        out.push(h('p', { class: 'note small' }, 'If Workday refuses a lecture + lab pair, try the next one.'));
      }
    } else if (r.rearrangements && r.rearrangements.length) {
      out.push(h('div', { class: 'meta' }, `No ${r.course} section fits around your classes as they are. Moving one class makes room:`));
      for (const x of r.rearrangements) {
        out.push(h('div', { class: 'card' },
          h('div', { class: 'line' }, h('span', null, 'Switch ', h('code', null, labelOf(x.move.from)), ' → ', h('code', null, labelOf(x.move.to))), h('span', { class: 'grow' }),
            h('button', { class: 'primary', onclick: async () => {
              await actions.onBuilderAdd(x.move.to.map((sec) => sec.id));
              await actions.onBuilderAdd(x.option.sections.map((sec) => sec.id));
            } }, 'Use this')),
          h('div', { class: 'meta' }, 'then add ', h('code', null, labelOf(x.option.sections)), ` · ${whenText(x.option.sections)}`),
          h('div', { class: 'note small' }, 'In Workday: register for the new section of the first class, drop its old section only once the new one is yours, then register for the second.')));
      }
    } else if (!r.seenOtherSections) {
      out.push(h('p', { class: 'note' }, `To find backups, open ${catalogName} for this term, search "${r.course}", then come back.`));
    } else if (r.fullFormats && r.fullFormats.length) {
      out.push(h('p', { class: 'note' },
        `Every ${r.course} ${r.fullFormats.map((f) => f.toLowerCase()).join(' and ')} section is full. Join a waitlist or ask the department.`));
    } else if (waitlisted) {
      out.push(h('p', { class: 'note' }, `Only waitlisted ${r.course} sections fit your week. Join a waitlist or ask the department.`));
    } else out.push(h('p', { class: 'note' }, `The open ${r.course} sections all clash with your other classes.`));
    const notes = [];
    if (waitlisted && backups.length) notes.push(`${waitlisted} waitlist-only left out`);
    if (r.options.outsidePrefs) notes.push(`${r.options.outsidePrefs} left out for your preferences`);
    if (notes.length) out.push(h('p', { class: 'note small' }, `${notes.join(' · ')}.`));
    if (r.hidden && r.hidden.length) out.push(hiddenList(r.hidden, 'class'));
    return out;
  }

  // ---- quarters ----
  const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'];

  // This quarter and the next few, plus any quarter seen in Workday, in time order.
  function termChoices(state) {
    const seen = new Set();
    for (const p of Object.values(state.plans)) seen.add(p.period);
    for (const k of Object.keys(state.registered)) seen.add(k);
    for (const sec of Object.values(state.sections)) if (sec.period && sec.period !== 'Unknown period') seen.add(sec.period);
    const now = new Date();
    let y = now.getFullYear();
    let i = now.getMonth() < 3 ? 0 : now.getMonth() < 6 ? 1 : now.getMonth() < 8 ? 2 : 3;
    const nowRank = y * 10 + i + 1;
    if (![...seen].some((t) => /semester/i.test(t))) {
      for (let n = 0; n < 5; n++) {
        seen.add(`${SEASONS[i]} ${y} Quarter`);
        i += 1;
        if (i === 4) { i = 0; y += 1; }
      }
    }
    return [...seen].filter(Boolean)
      .filter((t) => (SRH.periodRank(t) || nowRank) >= nowRank)
      .sort((a, b) => (SRH.periodRank(a) || 0) - (SRH.periodRank(b) || 0));
  }

  // The first quarter after this one: the usual one to plan.
  function nextTerm(state) {
    const list = termChoices(state);
    return list[1] || list[0] || null;
  }

  // Classes to add when the week is below the units goal: ones the major still needs
  // (else ones with a Core tag), offered this quarter with open seats, that fit the
  // week and the preferences, and that the student can take.
  function fillSuggestions(state, builderSections, term, eligible, courseData) {
    const goal = state.prefs && state.prefs.units;
    const { total } = unitsFor(builderSections, courseData);
    if (!goal || total >= goal || !term) return { needed: 0, list: [], seenAny: false };
    const known = Object.values(state.sections);
    const inTerm = known.filter((x) => x.period === term);
    const taken = new Set(builderSections.map((x) => x.course));
    const byCourse = new Map();
    for (const sec of inTerm) {
      if (taken.has(sec.course)) continue;
      if (!byCourse.has(sec.course)) byCourse.set(sec.course, []);
      byCourse.get(sec.course).push(sec);
    }
    const remaining = goal - total;
    const list = [];
    for (const [course, secs] of byCourse) {
      const toward = SRH.countsToward(currentEvaluation, course);
      const tag = (secs.find((x) => x.tags && x.tags.length) || {}).tags;
      if (!toward.length && !tag) continue;
      const check = eligible ? eligible(course, term) : { state: 'ok' };
      if (check.state === 'taken' || check.state === 'blocked') continue;
      const formats = [...new Set(secs.map((x) => x.format))];
      const [best] = SRH.findCourseOptions({ course, period: term, formats, known, fixed: builderSections, limit: 1, prefs: state.prefs });
      if (!best || best.waitlist || (best.prefIssues && best.prefIssues.length)) continue;
      const units = Math.max(...secs.map((x) => parseFloat(x.units) || 0)) || SRH.catalogUnits(courseData, course) || 0;
      list.push({ course, best, units, check, toward, tag: tag ? tag[0].split('::').pop().trim() : null });
    }
    // Major classes first, then ones whose units fit what's left, then more seats.
    const fits = (x) => (x.units && x.units <= remaining ? 1 : 0);
    list.sort((a, b) => (b.toward.length > 0) - (a.toward.length > 0)
      || fits(b) - fits(a)
      || (b.best.seatsLeft || 0) - (a.best.seatsLeft || 0));
    return { needed: remaining, list: list.slice(0, 4), seenAny: inTerm.length > 0 };
  }

  function fillBlock(fill, term) {
    if (!fill.needed) return '';
    const wrap = h('div', { class: 'card' }, h('strong', null, `Add ${fill.needed} more unit${fill.needed === 1 ? '' : 's'} to reach your goal`));
    if (fill.list.length) {
      wrap.append(h('div', { class: 'meta' }, `Open seats in ${term}, fit your week and your times:`));
      for (const x of fill.list) {
        wrap.append(backupCard(x.best, {
          add: true,
          eligibility: x.check,
          why: x.toward.length ? 'your major' : x.tag,
          detail: `${x.units ? `${x.units} unit${x.units === 1 ? '' : 's'}` : 'units unknown'}${x.toward.length ? ` · counts toward ${x.toward[0]}` : ''}`,
        }));
      }
    } else {
      wrap.append(h('p', { class: 'note small' }, fill.seenAny
        ? `None of the classes I've seen for ${term} fit. Search ${catalogName} for more (for example your major's classes), then come back.`
        : `Open ${catalogName} for ${term} and search the classes you want (for example your major's). I'll suggest ones that fit.`));
    }
    return wrap;
  }

  // ---- one class that didn't register, with its backups ----
  function problemBlock(r, changed) {
    const block = h('div', { class: `problem ${r.state}` });
    const what = r.state === 'missing'
      ? "didn't register"
      : r.planSections.filter((s) => s.status && s.status !== 'Open').map((s) => `${s.course}-${s.section} is ${s.status.toLowerCase()}`).join(', ');
    block.append(h('h3', null, `${r.course} `, h('span', { class: 'meta' }, r.title)), h('div', { class: 'warn-text meta' }, what));

    if (changed) {
      block.append(h('p', { class: 'good' }, `You picked ${labelOf(changed)}. Register for it in Workday, or save it in the last step.`));
      return block;
    }

    block.append(...backupList(r));
    return block;
  }

  // A prerequisite we couldn't check ourselves: show it so the student can.
  function checkNote(t) {
    return t.eligibility && t.eligibility.state === 'check'
      ? h('div', { class: 'note small issue' }, t.eligibility.reason)
      : ''; // Element.append would print null
  }

  // The best sections of `course` that fit around the new schedule, with a Swap in button.
  function bestFit(course, state) {
    const known = Object.values(state.sections);
    const mine = known.filter((s) => s.course === course);
    if (!mine.length) return null;
    const period = mine[mine.length - 1].period;
    const b = builderNow && builderNow.period === period ? builderNow : null;
    const fixed = b ? b.sectionIds.map((id) => state.sections[id]).filter((s) => s && s.course !== course) : [];
    const formats = [...new Set(mine.filter((s) => s.period === period).map((s) => s.format))];
    const [best] = SRH.findCourseOptions({ course, period, formats, known, fixed, limit: 1, prefs: state.prefs });
    if (!best) return h('div', { class: 'meta warn-text' }, b ? 'No open sections fit your new schedule' : 'No open sections seen');
    return backupCard(best, { why: b ? 'fits your week' : 'best pick' });
  }

  // Classes left out because the student can't take them (yet), with the reason.
  function hiddenList(hidden, noun) {
    const list = h('details', { class: 'hidden-list' },
      h('summary', null, `${hidden.length} ${noun}${hidden.length === 1 ? '' : 's'} hidden: already taken or prerequisites not met`));
    for (const x of hidden) list.append(h('div', null, h('code', null, x.course), ` – ${x.reason}`));
    return list;
  }

  let currentEvaluation = null; // the student's major progress, for "Counts toward" labels
  let majorOpen = false; // keep the requirement list open or closed across re-draws

  const REQ_LABEL = { done: 'Done', 'on-track': 'On track', missing: 'Needed', manual: 'Check' };

  // "Your major": progress through the major's requirements, from View My Courses
  // plus any AP/transfer credit the student marks.
  function majorBlock({ state, evaluation, programs, roadmap, takenFrom, onSelectProgram, onAddCredit, onRemoveCredit, onToggleMapDone }) {
    const top = h('div', { class: 'major' });
    const c = evaluation && evaluation.counts;
    top.append(h('h2', null, 'Your major'));
    if (!programs.length) {
      top.append(h('p', { class: 'note' }, "This school's majors aren't added yet."));
      return top;
    }

    const chosen = state.program || state.detectedProgram || '';
    const select = h('select', { onchange: (e) => onSelectProgram(e.target.value) },
      h('option', { value: '' }, 'Choose your major…'),
      programs.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => {
        const opt = h('option', { value: p.id }, `${p.name}, ${p.catalogYear} catalog`);
        if (p.id === chosen) opt.selected = true;
        return opt;
      }));
    top.append(select);
    if (!evaluation) {
      top.append(h('p', { class: 'note small' }, 'Choose it to see your classes year by year, and what you still need.'));
      return top;
    }

    const prog = evaluation.program;
    // Where "taken" comes from, in plain words.
    top.append(h('p', { class: 'note small' },
      takenFrom
        ? `Your classes come from Workday\u2019s View My Courses (read ${ago(takenFrom)}), plus classes you mark as taken (click one on the map). `
        : 'I don\u2019t know your classes yet. Click a class on the map to mark it taken, or open ', takenFrom ? '' : h('a', { href: savedSchedulesLink().replace('View%20My%20Saved%20Schedules', 'View%20My%20Courses') }, 'View My Courses'),
      takenFrom ? 'Open it again after grades post to update. ' : ' once and I\u2019ll read them. ',
      'Requirements from the ', h('a', { href: prog.source, target: '_blank', rel: 'noopener' }, `${prog.catalogYear} Bulletin`),
      '. Not official: your Academic Progress page and advisor have the final say.'));
    if (!prog.checked) {
      top.append(h('p', { class: 'note warn' }, 'Not yet checked by a student in this major. Compare it with the Bulletin before relying on it.'));
    }
    if (roadmap) {
      const edit = { credits: state.credits, onAddCredit, onRemoveCredit, onToggleMapDone };
      top.append(roadmapView(roadmap, { edit }));
      if (bigMap) openBigMap(roadmap, edit); // keep the full-size map open, with the change
    }

    const wrap = h('details', { class: 'major' });
    wrap.open = majorOpen;
    wrap.addEventListener('toggle', () => { majorOpen = wrap.open; });
    wrap.append(h('summary', null, `Requirement list: ${c.done} done, ${c.onTrack} on track, ${c.missing} still needed`));
    top.append(wrap);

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
    return top;
  }

  // ---- The major map: classes by year and quarter, arrows from prerequisites ----
  const MAP_STATUS = {
    done: 'Done', 'in-progress': 'Taking now', registered: 'Registered', needed: 'Still needed', slot: 'Core or elective: click to mark it done',
  };
  const YEAR_NAMES = ['First year', 'Second year', 'Third year', 'Fourth year'];

  // What a class's status is based on, for the click menu.
  const FROM = {
    workday: 'From Workday\u2019s View My Courses.',
    implied: 'Counted as done because you\u2019re taking a class that needs it.',
    marked: 'You marked this as taken.',
  };

  // The menu that opens when a class on the map is clicked: mark it taken, or undo that.
  function mapMenu(n, edit, close) {
    const label = n.course || n.slot;
    const menu = h('div', { class: 'pop', onclick: (e) => e.stopPropagation() },
      h('button', { class: 'pop-x', title: 'Close', onclick: close }, '\u00d7'),
      h('strong', null, label), h('span', { class: 'meta' }, ` ${MAP_STATUS[n.status]}${n.as && n.as !== n.course ? ` (${n.as})` : ''}`));
    if (!edit) return menu;
    const line = (...kids) => menu.append(h('div', { class: 'pop-line' }, ...kids));
    if (n.course) {
      const codes = [n.course, ...n.alts];
      if (n.from === 'marked') {
        line(FROM.marked, ' ', h('button', { onclick: () => edit.onRemoveCredit(n.as) }, 'Undo: not taken'));
      } else if (n.from) {
        line(FROM[n.from]);
      } else {
        line(h('span', { class: 'meta' }, 'Took it already (AP, transfer, or before you started)?'));
        line(codes.map((c) => h('button', { class: c === n.course ? 'primary' : '', onclick: () => edit.onAddCredit(c) }, `I took ${c}`)));
      }
    } else if (n.from === 'marked') {
      line(FROM.marked, ' ', h('button', { onclick: () => edit.onToggleMapDone(n.key) }, 'Undo: not done'));
    } else if (n.from) {
      line(`Filled by ${n.as}. `, FROM[n.from]);
    } else {
      line(h('button', { class: 'primary', onclick: () => edit.onToggleMapDone(n.key) }, 'Mark done'));
      line(h('span', { class: 'meta' }, 'Only changes this map, not your requirement list.'));
    }
    return menu;
  }

  function roadmapView(rm, { big = false, edit = null } = {}) {
    const wrap = h('div', { class: `map${big ? ' big' : ''}` });
    const k = rm.counts;
    wrap.append(h('div', { class: 'map-head' },
      h('strong', null, rm.estimated ? 'Your classes in order' : 'Your 4-year plan'),
      h('span', { class: 'meta' }, ` ${k.done} done · ${k['in-progress'] + k.registered} taking or registered · ${k.needed} still needed`),
      big ? '' : h('button', { class: 'map-open', title: 'Open the plan full size', onclick: () => openBigMap(rm, edit) }, 'Full size')));
    wrap.append(h('div', { class: 'legend' }, ['done', 'in-progress', 'needed', 'slot'].map((st) =>
      h('span', null, h('i', { class: `n-${st}` }), st === 'in-progress' ? 'Taking now or registered' : MAP_STATUS[st]))));

    const area = h('div', { class: 'map-area' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'arrows');
    area.append(svg);
    const els = new Map();
    let pinned = big ? bigPinned : mapPinned; // survives Workday's redraws
    let menu = null;
    const showMenu = () => {
      if (menu) menu.remove();
      menu = null;
      if (pinned == null || !els.has(pinned)) return;
      const el = els.get(pinned);
      menu = mapMenu(rm.nodes[pinned], edit, () => pin(null));
      // Under the class, kept inside the map.
      const box = area.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const f = box.width / area.offsetWidth || 1; // the panel's zoom
      menu.style.top = `${(r.bottom - box.top) / f + 4}px`;
      menu.style.left = `${Math.max(0, Math.min((r.left - box.left) / f, area.offsetWidth - 230))}px`;
      area.append(menu);
    };
    const pin = (id) => {
      if (pinned != null && els.has(pinned)) els.get(pinned).classList.remove('pinned');
      pinned = id;
      if (big) bigPinned = pinned; else mapPinned = pinned;
      if (pinned != null) els.get(pinned).classList.add('pinned');
      highlight(pinned);
      showMenu();
    };
    const nodeEl = (n) => {
      const label = n.course || n.slot;
      const sub = n.as && n.course && n.as !== n.course ? `as ${n.as}` : n.as && !n.course ? n.as : '';
      const el = h('div', {
        class: `node n-${n.status === 'registered' ? 'in-progress' : n.status}${n.course ? '' : ' n-spot'}`,
        title: [label + (n.alts.length ? ` (or ${n.alts.join(', ')})` : ''), MAP_STATUS[n.status] + (n.as ? `: ${n.as}` : ''), n.order ? 'The plan lets you take this in any order with the others marked "any order" that year.' : ''].filter(Boolean).join('\n'),
      }, label, sub ? h('small', null, sub) : '');
      els.set(n.id, el);
      el.addEventListener('mouseenter', () => highlight(pinned != null ? pinned : n.id));
      el.addEventListener('mouseleave', () => highlight(pinned));
      // Click (or tap) keeps a class's arrows showing and opens its menu, until clicked again.
      el.addEventListener('click', () => pin(pinned === n.id ? null : n.id));
      return el;
    };
    for (let y = 1; y <= 4; y += 1) {
      const inYear = rm.nodes.filter((n) => n.y === y);
      if (!inYear.length) continue;
      area.append(h('div', { class: 'year' }, YEAR_NAMES[y - 1]));
      const grid = h('div', { class: 'qgrid' });
      for (const q of SRH.QUARTERS) {
        grid.append(h('div', { class: 'qcol' }, h('div', { class: 'qname' }, q), inYear.filter((n) => n.q === q).map(nodeEl)));
      }
      area.append(grid);
      const any = inYear.filter((n) => !n.q);
      if (any.length) area.append(h('div', { class: 'anyq' }, h('span', { class: 'qname' }, 'Any quarter this year'), any.map(nodeEl)));
    }
    wrap.append(area);
    if (rm.estimated) {
      wrap.append(h('p', { class: 'note small' }, 'No sample plan from your department is added yet, so classes are placed by their prerequisites: each one comes after the classes it needs.'));
    } else {
      wrap.append(h('p', { class: 'note small' }, 'Layout from your department’s ', h('a', { href: rm.plan.source, target: '_blank', rel: 'noopener' }, 'sample 4-year plan'),
        ` (updated ${rm.plan.updated}). Click a class to mark it taken and see its arrows (from each prerequisite to the class it unlocks). It’s a suggestion: you can be ahead or behind it.`));
    }

    // Draw the arrows once the boxes have a size, and again if the panel changes size.
    const paths = [];
    function draw() {
      const box = area.getBoundingClientRect();
      if (!box.width) return;
      const f = box.width / area.offsetWidth || 1; // the panel's zoom
      const rect = (el) => { const r = el.getBoundingClientRect(); return { left: (r.left - box.left) / f, right: (r.right - box.left) / f, top: (r.top - box.top) / f, bottom: (r.bottom - box.top) / f, width: r.width / f, height: r.height / f }; };
      svg.setAttribute('width', area.offsetWidth);
      svg.setAttribute('height', area.offsetHeight);
      svg.replaceChildren();
      paths.length = 0;
      for (const e of rm.edges) {
        const a = rect(els.get(e.from));
        const b = rect(els.get(e.to));
        const side = Math.abs(a.top - b.top) < a.height && b.left > a.right; // same row: left to right
        const [x1, y1, x2, y2] = side
          ? [a.right, a.top + a.height / 2, b.left, b.top + b.height / 2]
          : [a.left + a.width / 2, a.bottom, b.left + b.width / 2, b.top];
        const d = side
          ? `M${x1},${y1} C${x1 + 12},${y1} ${x2 - 12},${y2} ${x2},${y2}`
          : `M${x1},${y1} C${x1},${y1 + 18} ${x2},${y2 - 18} ${x2},${y2}`;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('class', rm.nodes[e.to].status === 'needed' ? 'todo' : 'met');
        path.setAttribute('marker-end', 'url(#srh-arrow)');
        svg.append(path);
        paths.push({ e, path });
      }
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defs.innerHTML = '<marker id="srh-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#8c959f"/></marker>';
      svg.prepend(defs);
      if (pinned != null && els.has(pinned)) { els.get(pinned).classList.add('pinned'); highlight(pinned); if (!menu) showMenu(); }
    }
    function highlight(id) {
      wrap.classList.toggle('focus', id != null);
      const near = new Set([id]);
      for (const { e, path } of paths) {
        const on = id != null && (e.from === id || e.to === id);
        path.classList.toggle('hi', on);
        if (on) { near.add(e.from); near.add(e.to); }
      }
      for (const [nid, el] of els) el.classList.toggle('near', id != null && near.has(nid));
    }
    new ResizeObserver(() => draw()).observe(area);
    return wrap;
  }

  let shadowRoot = null; // where the full-size map opens
  let mapPinned = null; // the class clicked on the panel's map
  let bigPinned = null; // and on the full-size map
  let bigMap = null; // the full-size map's overlay while it's open
  function openBigMap(rm, edit) {
    if (!shadowRoot) return;
    // Already open (the panel redrew after a change): swap in the new map, same scroll.
    const scroll = bigMap ? bigMap.querySelector('.sheet').scrollTop : 0;
    if (bigMap) bigMap.remove();
    const close = () => { overlay.remove(); bigMap = null; bigPinned = null; };
    const overlay = h('div', { class: 'overlay', onclick: (e) => { if (e.target === overlay) close(); } },
      h('div', { class: 'sheet' }, h('button', { class: 'close', onclick: close, title: 'Close' }, '×'), roadmapView(rm, { big: true, edit })));
    shadowRoot.append(overlay);
    overlay.querySelector('.sheet').scrollTop = scroll;
    bigMap = overlay;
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
  let prefsSaved = false; // show "Saved" after the Save button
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

  function prefsBlock(state, onSavePrefs, { title = 'Your preferences', lead = 'Backups are picked to fit these. Your year is used for class-standing prerequisites.', term, onSaved } = {}) {
    const p = state.prefs || {};
    const wrap = h('div', null, h('h2', null, title), h('p', { class: 'lead' }, lead));

    const select = (value, options) => {
      const el = h('select', null, options.map(([v, label]) => {
        const opt = h('option', { value: v }, label);
        if (String(v) === String(value == null ? '' : value)) opt.selected = true;
        return opt;
      }));
      return el;
    };
    const quarters = termChoices(state);
    const quarter = select(term || nextTerm(state) || '', quarters.map((t) => [t, t.replace(/ Quarter$/, '')]));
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
        term: quarter.value || null,
        year: year.value || null,
        units: num(units),
        earliest: num(earliest),
        latest: num(latest),
        daysOff: dayBoxes.map((l) => l.firstChild).filter((b) => b.checked).map((b) => b.value),
      });
      prefsSaved = true;
      if (onSaved) onSaved();
    };

    wrap.append(h('div', { class: 'form' },
      h('span', null, 'Quarter'), quarter,
      h('span', null, 'Your year'), year,
      h('span', null, 'Units goal'), h('div', { class: 'units' }, units, 'units'),
      h('span', null, 'Earliest class'), earliest,
      h('span', null, 'Done by'), latest,
      h('span', null, 'Days off'), h('div', { class: 'days' }, dayBoxes),
      h('button', { class: onSaved ? 'save primary' : 'save', onclick: save }, onSaved ? 'Next: your classes' : 'Save')
    ));
    if (prefsSaved) wrap.append(h('p', { class: 'good' }, `Saved. ${prefsSummary(state.prefs).replace('Your preferences: ', '')}`));
    wrap.append(h('p', { class: 'note small' }, "Backups outside your times or days are left out unless nothing else fits."));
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

  // ---- tabs and the four steps ----
  // "Fix" only appears after registering, for classes that didn't register.
  const STEPS_BEFORE = [['you', 'You & quarter'], ['classes', 'Your classes'], ['options', 'Your 3 options'], ['week', 'Your week'], ['save', 'Save to Workday']];
  const STEPS_AFTER = [['you', 'You & quarter'], ['classes', 'Your classes'], ['options', 'Your 3 options'], ['fix', 'Fix what didn\u2019t register'], ['week', 'Your week'], ['save', 'Save to Workday']];
  let tab = 'major';
  let step = null; // a step id, or null = choose automatically
  let shownOption = 0; // which of the 3 options is on screen
  let shownStep = null; // the step drawn last, to scroll to the top when it changes
  let target = null; // the existing saved schedule picked to add to
  const emptyChosen = new Set(); // empty schedules the student chose to start from
  let stepFor = null; // the new schedule the chosen step belongs to
  let newName = null; // the name typed for a new saved schedule
  // Workday pages that are part of saving (the course search alone isn't: you may be browsing).
  const SAVING_STAGES = ['search', 'choose', 'saved', 'form', 'create', 'section'];

  function create({ school, programs = [], courseData = null, onSavePrefs, onBuilderAdd, onBuilderRemove, onBuilderReset, onSaveToWorkday, onStopSaving, onDismissSaving, onResumeSaving, onSetTerm, onUseEmpty, onReplan, onUseOption, onFindClasses, onSaveOptions, onWishAdd, onWishRemove, onWishReset, onWishReady, onSelectPlan, onSelectProgram, onAddCredit, onRemoveCredit, onToggleMapDone, onClear }) {
    if (school && school.catalogReports.length) catalogName = school.catalogReports[0];
    actions = { onBuilderAdd, onBuilderRemove, onBuilderReset, onSaveToWorkday, onStopSaving, onDismissSaving, onResumeSaving, onSetTerm, onUseEmpty, onReplan, onUseOption, onFindClasses, onSaveOptions, onWishAdd, onWishRemove, onWishReset, onWishReady };
    const host = document.createElement('srh-panel');
    const shadow = host.attachShadow({ mode: 'open' });
    shadowRoot = shadow;
    shadow.append(h('style', null, CSS));
    const panel = h('div', { class: 'panel collapsed' });
    const badge = h('span', { class: 'badge', hidden: '' });
    const body = h('div', { class: 'body' });
    // Size buttons: smaller / bigger text and boxes, and back to the default size and place.
    const stop = (e) => e.stopPropagation();
    const sizeButton = (label, title, onclick) => h('button', { class: 'hbtn', title, onpointerdown: stop, onpointerup: stop, onclick }, label);
    const header = h('header', { title: 'Click to open or close. Drag to move it.' },
      h('strong', null, 'Registration Helper'),
      sizeButton('A−', 'Smaller', () => setZoom(ui.zoom - 0.1)),
      sizeButton('A+', 'Bigger', () => setZoom(ui.zoom + 0.1)),
      sizeButton('↺', 'Back to the normal size and place', () => { ui = { top: ui.top, zoom: 1 }; apply(); saveUi(); }),
      badge);
    // Resize handles on every side and corner (the bottom-right one is drawn as a grip).
    const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    const handles = EDGES.map((d) => h('div', { class: `rs rs-${d}${d === 'se' ? ' grip' : ''}`, title: 'Drag to resize' }));
    panel.append(header, body, ...handles);
    shadow.append(panel);
    document.documentElement.append(host);

    // Where the panel is and how big, remembered across pages:
    //   top: the closed tab's spot on the right edge
    //   x, y: the open panel's top-left corner on screen (none = top right)
    //   w, h: its size (none = default), zoom: how big text and boxes are.
    const UI_KEY = 'srh:ui';
    let ui = { zoom: 1 };
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    function apply() {
      const z = ui.zoom || 1;
      panel.style.setProperty('--zoom', z);
      if (ui.top != null) panel.style.setProperty('--tab-top', `${ui.top}px`);
      panel.classList.toggle('placed', ui.x != null);
      panel.classList.toggle('sized', ui.w != null);
      if (ui.x != null) {
        // Keep the header on screen so it can always be dragged back.
        const width = panel.classList.contains('collapsed') ? 0 : (ui.w || 380) * z;
        ui.x = clamp(ui.x, 0, window.innerWidth - Math.min(width, 120));
        ui.y = clamp(ui.y, 0, window.innerHeight - 40);
        // With CSS zoom, left/top are in zoomed pixels.
        panel.style.setProperty('--x', `${ui.x / z}px`);
        panel.style.setProperty('--y', `${ui.y / z}px`);
      }
      if (ui.w != null) {
        panel.style.setProperty('--w', `${ui.w}px`);
        panel.style.setProperty('--h', `${ui.h}px`);
      }
    }
    const saveUi = () => chrome.storage.local.set({ [UI_KEY]: ui });
    function setZoom(z) {
      ui.zoom = Math.round(clamp(z, 0.7, 1.6) * 10) / 10;
      apply();
      saveUi();
    }
    chrome.storage.local.get(UI_KEY).then((d) => { if (d[UI_KEY]) { ui = { zoom: 1, ...d[UI_KEY] }; apply(); } });
    window.addEventListener('resize', () => apply());

    // Click toggles the panel. Dragging the header moves it: the open panel anywhere,
    // the closed tab up or down the right edge (in case it covers something).
    let drag = null;
    header.addEventListener('pointerdown', (e) => {
      const r = panel.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
      header.setPointerCapture(e.pointerId);
    });
    header.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      if (panel.classList.contains('collapsed')) {
        ui.top = clamp(drag.top + dy, 8, window.innerHeight - 48);
      } else {
        ui.x = drag.left + dx;
        ui.y = drag.top + dy;
      }
      apply();
    });
    header.addEventListener('pointerup', () => {
      if (!drag) return;
      const { moved } = drag;
      drag = null;
      if (moved) saveUi();
      else { panel.classList.toggle('collapsed'); apply(); }
    });

    // Dragging a side or corner resizes the open panel from that side; the opposite
    // side stays where it is.
    let sizing = null;
    handles.forEach((el, i) => {
      const dir = EDGES[i];
      el.addEventListener('pointerdown', (e) => {
        const r = panel.getBoundingClientRect();
        sizing = { dir, x: e.clientX, y: e.clientY, r };
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
        e.stopPropagation();
      });
      el.addEventListener('pointermove', (e) => {
        if (!sizing || sizing.dir !== dir) return;
        const z = ui.zoom || 1;
        const { r } = sizing;
        const dx = e.clientX - sizing.x;
        const dy = e.clientY - sizing.y;
        const minW = 300 * z;
        const minH = 200 * z;
        let { left, top, right, bottom } = r;
        if (dir.includes('e')) right = clamp(r.right + dx, left + minW, window.innerWidth);
        if (dir.includes('w')) left = clamp(r.left + dx, 0, right - minW);
        if (dir.includes('s')) bottom = clamp(r.bottom + dy, top + minH, window.innerHeight);
        if (dir.includes('n')) top = clamp(r.top + dy, 0, bottom - minH);
        Object.assign(ui, { x: left, y: top, w: (right - left) / z, h: (bottom - top) / z });
        apply();
      });
      el.addEventListener('pointerup', () => { if (sizing) { sizing = null; saveUi(); } });
    });

    let last = null; // the last render's arguments, to redraw when a tab or step changes
    const go = (change) => { change(); if (last) render(last); };

    // ---- Step 2: the student's class list, with a search to add more ----
    let classSearch = ''; // what's typed in the search box (kept across redraws)
    const STATUS_NOTE = {
      'not-offered': ['warn-text', 'Not offered this quarter (I searched)'],
      'not-looked-up': ['meta', 'Sections not looked up yet'],
      blocked: ['warn-text', null],
    };

    function classesStep({ state, options: opt, term, evaluation }) {
      const short = term ? term.replace(/ Quarter$/, '') : 'this quarter';
      const wrap = h('div', null, h('h2', null, `Your classes for ${short}`));
      if (!evaluation) {
        wrap.append(h('p', { class: 'note warn' }, 'Choose your major first, in the Major tab, so I can suggest classes.'));
      }
      if (!opt) return wrap;
      const cl = opt.classes;
      wrap.append(h('p', { class: 'lead' }, evaluation
        ? 'Suggested from what your major needs next, in your department\u2019s 4-year plan order. Remove any with \u00d7, and search to add others, like a Core class.'
        : 'Search to add the classes you want.'));

      if (opt.registeredNow.length && !opt.replan) {
        const courses = [...new Set(opt.registeredNow.map((x) => x.course))];
        wrap.append(h('p', { class: 'note small' }, `Already registered: ${courses.join(', ')}. These stay, and the rest is built around them.`));
      }

      const list = h('div', { class: 'wish' });
      for (const c of cl.list) {
        const [cls, text] = STATUS_NOTE[c.status] || [];
        list.append(h('div', { class: `wish-row${c.status === 'blocked' ? ' off' : ''}` },
          h('div', { class: 'grow' },
            h('div', null, h('code', null, c.course), ' ', h('span', { class: 'wish-title' }, c.title)),
            h('div', { class: 'meta' }, `${c.units} unit${c.units === 1 ? '' : 's'} \u00b7 `, c.source === 'added' ? h('span', { class: 'tag' }, 'you added') : '',
              c.source === 'added' && c.label === c.title ? '' : `${c.source === 'added' ? ' ' : ''}${c.label}`),
            cls ? h('div', { class: `small ${cls}` }, c.status === 'blocked' ? `${c.reason}. I\u2019ll leave it out.` : text) : ''),
          h('button', { class: 'x', title: 'Take it off my list', onclick: () => actions.onWishRemove(term, c.course) }, '\u00d7')));
      }
      if (!cl.list.length) list.append(h('p', { class: 'note small' }, 'No classes yet. Search below to add some.'));
      wrap.append(list);

      const goal = state.prefs && state.prefs.units;
      wrap.append(h('div', { class: 'line' },
        h('span', { class: `grow ${goal && cl.units > goal ? 'warn-text' : 'meta'}` }, `${cl.units} units${goal ? ` (your goal: ${goal})` : ''}`),
        cl.removed.length || cl.list.some((c) => c.source === 'added')
          ? h('button', { onclick: () => actions.onWishReset(term) }, 'Back to the suggestions') : ''));

      // Search: "math 13", "MATH13" or words from the title.
      const input = h('input', { class: 'search', placeholder: 'Add a class: e.g. math 13, ENGL 2A, ethics', value: classSearch, 'data-keep': 'class-search' });
      const results = h('div', { class: 'results' });
      const onList = new Set(cl.list.map((c) => c.course));
      const all = courseData && courseData.courses ? Object.entries(courseData.courses) : [];
      const find = (q) => {
        const raw = q.trim().toUpperCase();
        if (raw.length < 2) return [];
        const compact = raw.replace(/\s+/g, '');
        const byCode = all.filter(([code]) => code.replace(/\s+/g, '').startsWith(compact));
        const words = raw.split(/\s+/).filter((w) => w.length > 2);
        const byTitle = words.length ? all.filter(([code, c]) => !byCode.some(([x]) => x === code) && c.t && words.every((w) => c.t.toUpperCase().includes(w))) : [];
        const num = (code) => parseInt(code.replace(/^\D+/, ''), 10) || 0;
        byCode.sort((a, b) => a[0].split(' ')[0].localeCompare(b[0].split(' ')[0]) || num(a[0]) - num(b[0]) || a[0].localeCompare(b[0]));
        return [...byCode, ...byTitle].slice(0, 8);
      };
      const add = (code) => { classSearch = ''; actions.onWishAdd(term, code); };
      const show = () => {
        classSearch = input.value;
        const found = find(input.value);
        results.replaceChildren(...found.map(([code, c]) => {
          const there = onList.has(code);
          return h('button', { class: 'result', disabled: there, onclick: () => add(code) },
            h('code', null, code), ' ', h('span', null, c.t || ''),
            h('span', { class: 'meta' }, there ? ' \u00b7 on your list' : c.u ? ` \u00b7 ${c.u} units` : ''));
        }));
        if (input.value.trim().length >= 2 && !found.length) results.append(h('div', { class: 'meta' }, 'No class matches. Try the subject and number, like CSEN 12.'));
      };
      input.addEventListener('input', show);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const first = find(input.value).find(([code]) => !onList.has(code));
          if (first) add(first[0]);
        }
      });
      wrap.append(input, results);
      if (classSearch) show();

      // Next: look up sections for what hasn't been searched, then the options.
      const unsearched = cl.list.filter((c) => c.status === 'not-looked-up').length;
      const usable = cl.list.filter((c) => c.status === 'ok').length;
      const next = h('div', { class: 'next' });
      if (unsearched) {
        next.append(h('button', { class: 'primary big', onclick: async () => { step = 'options'; await actions.onWishReady(term, true); actions.onFindClasses(); } },
          `Look up sections and make my options`),
        h('div', { class: 'meta' }, `Opens ${catalogName} and searches ${unsearched === 1 ? 'one class' : `your ${unsearched} classes`} (it only reads), then arranges them 3 ways.`));
        if (usable) next.append(h('button', { onclick: () => { step = 'options'; actions.onWishReady(term, true); } }, `Make options from the ${usable} already looked up`));
      } else {
        next.append(h('button', { class: 'primary big', disabled: !usable, onclick: () => { step = 'options'; actions.onWishReady(term, true); } }, 'Make my 3 options'),
          h('div', { class: 'meta' }, usable ? 'Open seats only, no overlaps, labs with their lectures.' : 'None of these classes are offered this quarter. Add others above.'));
      }
      wrap.append(next);
      return wrap;
    }

    function render(args) {
      last = args;
      const { state, page, results, evaluation, eligible, builder, options, saving, roadmap = null } = args;
      const takenFrom = Math.max(0, ...Object.values(state.registered).map((r) => r.seenAt || 0)) || null;
      currentEvaluation = evaluation || null;
      savingContext = saving || { job: null, stage: null, scheduleName: null };
      builderNow = builder || null;
      builderIds = new Set(builder ? builder.sectionIds : []);
      const plan = builder ? state.plans[builder.key] : null;
      const builderSections = builder ? builder.sectionIds.map((id) => state.sections[id]).filter(Boolean) : [];
      const original = new Set(plan ? plan.sectionIds : []);
      const originalCourses = new Set([...original].map((id) => (state.sections[id] || {}).course));
      // Courses whose sections the student swapped, e.g. PHYS 31 -> [31-4, 31-15].
      const changed = new Map();
      for (const sec of builderSections) {
        if (!original.has(sec.id)) changed.set(sec.course, (changed.get(sec.course) || []).concat(sec));
      }
      const reg = builder && state.registered[builder.period];
      const regSections = reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : [];
      const after = !!(reg && SRH.registrationDone(builderSections, regSections));
      // After registering: classes that didn't register. Before: closed classes in the plan
      // (shown on the week, not as their own step).
      const problems = (results || []).filter((r) => r.state === (after ? 'missing' : 'at-risk') && !changed.has(r.course));
      badge.textContent = problems.length;
      badge.hidden = problems.length === 0;
      badge.title = after
        ? `${problems.length} class${problems.length === 1 ? '' : 'es'} didn\u2019t register`
        : `${problems.length} class${problems.length === 1 ? ' is' : 'es are'} closed or waitlisted in the schedule you\u2019re planning`;

      // Which step: the student's choice, else the first one that needs them.
      const steps = after ? STEPS_AFTER : STEPS_BEFORE;
      const ids = steps.map(([id]) => id);
      const key = builder ? builder.key : null;
      if (key !== stepFor) { step = null; stepFor = key; }
      const job = savingContext.job;
      const term = builder ? builder.period : state.term || null;
      const auto = SAVING_STAGES.includes(savingContext.stage) || (job && job.state === 'running' && job.kind !== 'scan') ? 'save'
        : !state.prefs || !term ? 'you'
          : (job && job.kind === 'scan' && job.state === 'running') ? 'options'
          : !builder || (!builder.sectionIds.length && !builder.edited && !emptyChosen.has(builder.key)) ? (options && options.classes && !options.classes.ready ? 'classes' : 'options')
            : after && problems.length ? 'fix' : 'week';
      const current = step && ids.includes(step) ? step : auto;
      const at = ids.indexOf(current);
      if (SAVING_STAGES.includes(savingContext.stage) && tab !== 'schedule' && step == null) tab = 'schedule';

      const scrollKey = `${tab}|${current}`;
      const keepScroll = scrollKey === shownStep ? body.scrollTop : 0;
      shownStep = scrollKey;
      // Workday redraws often, and each redraw redraws the panel: keep open sections open.
      const openLists = new Set([...body.querySelectorAll('details[open] > summary')].map((x) => x.textContent));
      const focused = shadow.activeElement && shadow.activeElement.dataset ? shadow.activeElement : null;
      const keepFocus = focused && focused.dataset.keep ? { key: focused.dataset.keep, start: focused.selectionStart, end: focused.selectionEnd } : null;
      body.replaceChildren();
      const tabButton = (id, label, count) => h('button', { class: tab === id ? 'on' : '', onclick: () => go(() => { tab = id; }) },
        label, count ? h('span', { class: 'count' }, count) : '');
      const needed = neededOnPage(page, evaluation, eligible, state);
      body.append(h('div', { class: 'tabs' },
        tabButton('major', 'Major', needed && page.kind === 'catalog' ? '!' : 0),
        tabButton('schedule', 'Schedule', problems.length),
        tabButton('settings', state.prefs ? 'Settings' : 'Settings •')));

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

      if (tab === 'major') {
        body.append(majorBlock({ state, evaluation, programs, roadmap, takenFrom, onSelectProgram, onAddCredit, onRemoveCredit, onToggleMapDone }));
        if (needed) body.append(needed);
        else if (page.kind !== 'catalog') body.append(h('p', { class: 'note small' }, `Open ${catalogName} to see which classes there count toward your major.`));
      } else if (tab === 'settings') {
        body.append(prefsBlock(state, onSavePrefs, { term }));
        body.append(h('p', { class: 'note small' }, school && school.known
          ? `School: ${school.name}`
          : `School: ${school ? school.tenant : 'unknown'} (no school settings yet, using the general rules)`));
        body.append(h('footer', null,
          h('span', null, 'Only reads the pages you open. Never registers you.'),
          h('button', { onclick: onClear }, 'Clear data')));
      } else {
        body.append(h('div', { class: 'steps' }, steps.map(([id, label], i) => h('button', {
          class: i === at ? 'on' : i < at ? 'past' : '',
          onclick: () => go(() => { step = id; }),
        }, h('b', null, String(i + 1)), label))));
        if (term && current !== 'you') {
          body.append(h('p', { class: 'note small' }, 'Planning ', h('strong', null, term), ' · ',
            h('a', { href: '#', onclick: (e) => { e.preventDefault(); go(() => { step = 'you'; }); } }, 'change')));
        }
        const nav = (back, next, nextLabel = 'Next') => h('div', { class: 'nav' },
          back ? h('button', { onclick: () => go(() => { step = ids[at - 1]; }) }, 'Back') : h('span'),
          next ? h('button', { class: 'primary', onclick: () => go(() => { step = ids[at + 1]; }) }, nextLabel) : h('span'));

        if (current === 'you') {
          body.append(prefsBlock(state, onSavePrefs, {
            title: 'First, a few questions',
            lead: 'Which quarter you\u2019re planning, and what you want. Everything after this is picked to fit.',
            term,
            onSaved: () => { step = 'classes'; },
          }));
        } else if (current === 'classes') {
          body.append(classesStep({ state, options, term, evaluation }));
          body.append(nav(true, false));
        } else if (current === 'options') {
          body.append(h('h2', null, `Your 3 options for ${term ? term.replace(/ Quarter$/, '') : 'this quarter'}`),
            h('p', { class: 'lead' }, 'Your classes, arranged 3 ways. Open seats only, no overlaps, labs with their lectures.'));
          const scanning = job && job.kind === 'scan' && job.state === 'running';
          const progress = savingBlock();
          if (progress && job.kind === 'scan') body.append(progress);
          const takenAny = Object.keys(state.registered).length > 0 || state.credits.length > 0;
          if (!evaluation) {
            body.append(h('p', { class: 'note warn' }, 'Choose your major first, in the ',
              h('a', { href: '#', onclick: (e) => { e.preventDefault(); go(() => { tab = 'major'; }); } }, 'Major tab'), '.'));
          } else if (!takenAny) {
            body.append(h('p', { class: 'note warn' }, 'Open ', h('a', { href: savedSchedulesLink().replace('View%20My%20Saved%20Schedules', 'View%20My%20Courses') }, 'View My Courses'),
              ' once so I know what you’ve already taken. Mark AP or transfer credit in the Major tab.'));
          }
          const opt = options;
          if (evaluation && opt && !scanning) {
            const find = opt.schedules.length
              ? h('button', { onclick: () => actions.onFindClasses({ all: true }) }, 'Look up seats again')
              : h('button', { class: 'primary big', onclick: () => actions.onFindClasses() }, `Look up sections for ${term.replace(/ Quarter$/, '')}`);
            const lookedUp = job && job.kind === 'scan' && job.state === 'done' && job.period === term;
            const short = term.replace(/ Quarter$/, '');
            const unitsBy = new Map(); // a course's lecture and lab can both list its units
            for (const x of opt.registeredNow) unitsBy.set(x.course, Math.max(unitsBy.get(x.course) || 0, parseFloat(x.units) || 0));
            const regUnits = [...unitsBy.values()].reduce((n, u) => n + u, 0);
            if (opt.replan) {
              body.append(h('p', { class: 'note small' }, `Planning ${short} from scratch, as if you weren\u2019t registered for it. `,
                h('a', { href: '#', onclick: (e) => { e.preventDefault(); actions.onReplan(term, false); } }, 'Use my registration')));
            } else if (opt.registeredNow.length && !opt.schedules.length) {
              const courses = [...new Set(opt.registeredNow.map((x) => x.course))];
              body.append(h('p', { class: 'note' }, `You\u2019re already registered for ${regUnits ? `${regUnits} units in ` : ''}${short}: ${courses.join(', ')}. That covers what your major needs next, so there\u2019s nothing to add.`),
                h('button', { class: 'primary', onclick: () => actions.onReplan(term, true) }, `Plan ${short} from scratch`),
                h('p', { class: 'note small' }, 'Builds 3 options as if you hadn\u2019t registered, to compare with yours. Or choose the next quarter at the top.'));
            } else if (!opt.schedules.length && lookedUp && !opt.seenTerm) {
              body.append(h('p', { class: 'note warn' }, `I looked up ${job.items.length} classes, but Workday doesn\u2019t list any sections for ${term} yet. SCU posts each quarter\u2019s classes a few weeks before registration, so try again once it\u2019s up.`));
            } else if (!opt.schedules.length && lookedUp) {
              body.append(h('p', { class: 'note warn' }, `I looked up ${job.items.length} classes, but none of them have open sections that fit your answers in ${term}. Try a different earliest class or days off in step 1.`));
            }
            if (!opt.schedules.length && !(opt.registeredNow.length && !opt.replan)) {
              const looking = opt.classes.list.filter((c) => c.status === 'not-looked-up').length;
              body.append(h('p', { class: 'note' }, !opt.classes.list.length
                ? 'Your class list is empty. Add classes in step 2.'
                : looking
                  ? `I need to see which sections of your classes are offered in ${term}. This opens ${catalogName} and searches each one (it only reads).`
                  : 'None of your classes have open sections that fit. Change your list in step 2.'));
              if (looking) body.append(find);
              body.append(h('button', { onclick: () => go(() => { step = 'classes'; }) }, 'Change my classes'));
            }
            // One option at a time, picked with Option 1 | 2 | 3, so the choice and the
            // buttons stay on screen instead of three tall calendars.
            const more = h('details', { class: 'hidden-list more' }, h('summary', null, 'More choices'));
            if (opt.schedules.length) {
              if (shownOption >= opt.schedules.length) shownOption = 0;
              // Same class, same colour in every option.
              const allCourses = [...new Set(opt.schedules.flatMap((sch) => sch.sections.map((x) => x.course)))];
              const colorOf = (course) => COLORS[allCourses.indexOf(course) % COLORS.length];
              body.append(h('div', { class: 'seg' }, opt.schedules.map((sch, i) => h('button', {
                class: i === shownOption ? 'on' : '',
                onclick: () => go(() => { shownOption = i; }),
              }, h('b', null, `Option ${i + 1}`), `${sch.units} units`))));
              const sch = opt.schedules[shownOption];
              const card = h('div', { class: 'card' });
              card.append(weekView(sch.sections, new Set(), colorOf, 0.2));
              for (const r of sch.reasons) {
                const secs = sch.sections.filter((x) => r.courses.includes(x.course.replace(/\s+/g, ' ')));
                const shown = secs.length ? secs : sch.sections.filter((x) => r.courses.some((c) => x.course === c));
                card.append(h('div', { class: 'pick' },
                  h('span', { class: 'dot', style: `background:${colorOf(shown.length ? shown[0].course : '')}` }),
                  h('div', { class: 'grow' }, h('code', null, labelOf(shown)), h('div', { class: 'meta' }, r.label,
                    r.check && r.check.state === 'check' ? h('span', { class: 'issue' }, ' (check prerequisite)') : ''))));
              }
              if (sch.missing && sch.missing.length) {
                card.append(h('p', { class: 'note small warn' }, `Couldn\u2019t fit: ${sch.missing.join(', ')} (full, or clashes with the rest).`));
              }
              body.append(card);
              const goal = state.prefs && state.prefs.units;
              if (goal && opt.schedules[0].units < goal) {
                body.append(h('p', { class: 'note small' }, `These come to fewer than your ${goal} units. You can add a class (for example a Core class) in `,
                  h('a', { href: '#', onclick: (e) => { e.preventDefault(); go(() => { step = 'classes'; }); } }, 'Your classes'), '.'));
              }
              const n = opt.schedules.length;
              body.append(h('div', { class: 'next' },
                h('strong', null, 'What next?'),
                h('button', { class: 'primary big', onclick: () => actions.onSaveOptions(opt.schedules, term) },
                  n === 1 ? 'Save it to Workday' : `Save all ${n} to Workday`),
                h('div', { class: 'meta' }, `Recommended. Makes ${n === 1 ? 'a saved schedule' : `${n} saved schedules`} in Workday, so if one fills up you can register from the next. Nothing gets registered.`),
                h('button', { class: 'big', onclick: () => go(() => { step = 'classes'; }) }, 'Change my classes'),
                h('div', { class: 'meta' }, 'Add or remove classes, and I\u2019ll make new options.')));
              more.append(h('div', { class: 'line' }, find, h('span', { class: 'meta' }, ' if seats changed.')));
              more.append(h('div', { class: 'line' },
                h('button', { onclick: () => { step = 'week'; actions.onUseOption(sch.sections.map((x) => x.id)); } }, `Edit Option ${shownOption + 1} by hand`),
                h('span', { class: 'meta' }, ' swap sections, then save just this one.')));
            }
            const notFound = [...new Map(opt.notOffered.map((n) => [n.course, n])).values()];
            if (notFound.length) {
              const list = h('div', { class: 'meta' }, h('div', null, `Not found for ${term.replace(/ Quarter$/, '')} (not offered, or not looked up yet): `,
                notFound.map((n) => n.course + (n.missing !== n.course ? ` (its ${n.missing})` : '')).join(', ')));
              more.append(list);
            }
            const later = new Set(opt.blocked.map((b) => b.course)).size;
            if (later) more.append(h('div', { class: 'meta' }, `${later} more class${later === 1 ? '' : 'es'} in your major need prerequisites first, so they come in later quarters.`));
            if (more.children.length > 1) body.append(more);
          }

          // Or start from a saved schedule, or empty.
          const plans = Object.entries(state.plans).filter(([, p]) => !term || p.period === term).sort((a, b) => b[1].seenAt - a[1].seenAt);
          const other = h('details', { class: 'hidden-list more' }, h('summary', null, options && options.schedules.length ? 'Start from a saved schedule you have instead' : 'Or start from one of your saved schedules, or empty'));
          for (const [k, p] of plans) {
            const on = builder && builder.key === k;
            other.append(h('div', { class: `plan-row${on ? ' on' : ''}` },
              h('div', { class: 'grow' }, h('strong', null, p.name), h('div', { class: 'meta' }, `${p.period} · ${new Set(p.sectionIds.map((id) => (state.sections[id] || {}).course)).size} classes`)),
              on ? h('span', { class: 'tag' }, '✓ Using') : h('button', { onclick: () => go(() => { step = 'week'; onSelectPlan(k); }) }, 'Use this')));
          }
          const emptyOn = builder && builder.key.startsWith('scratch|') && !builder.sectionIds.length;
          other.append(h('div', { class: `plan-row${emptyOn ? ' on' : ''}` },
            h('div', { class: 'grow' }, h('strong', null, 'Start empty'), h('div', { class: 'meta' }, 'Add classes yourself')),
            h('button', { onclick: () => { emptyChosen.add(`scratch|${term}`); step = 'week'; actions.onUseEmpty(); } }, 'Start empty')));
          body.append(other);
          body.append(nav(true, false));
        } else if (current === 'fix') {
          body.append(h('h2', null, problems.length ? `${problems.length} class${problems.length === 1 ? '' : 'es'} didn’t register` : 'Everything registered'),
            h('p', { class: 'lead' }, 'Compared with View My Courses. Swap in a backup for anything that didn’t register.'));
          if (!problems.length) body.append(h('p', { class: 'good' }, '✓ Everything in this plan registered or has a backup.'));
          body.append(...problems.map((r) => problemBlock(r)));
          const fixedAfterReg = (results || []).filter((r) => r.state === 'missing' && changed.has(r.course));
          body.append(...fixedAfterReg.map((r) => problemBlock(r, changed.get(r.course))));
          if (changed.size) {
            body.append(h('div', { class: 'card' }, h('strong', null, 'Your changes'),
              [...changed].map(([course, secs]) => h('div', { class: 'meta' }, `${course}: now ${labelOf(secs)}`)),
              h('div', { class: 'line' }, h('span', { class: 'grow' }), h('button', { onclick: () => actions.onBuilderReset() }, 'Undo all changes'))));
          }
          body.append(nav(true, true));
        } else if (current === 'week') {
          body.append(h('h2', null, 'Your new schedule'));
          if (!builderSections.length) {
            body.append(h('p', { class: 'lead' }, `No classes yet for ${term || 'this quarter'}. Add some below, or go back and pick a saved schedule.`));
            body.append(fillBlock(fillSuggestions(state, builderSections, term, eligible, courseData), term));
          } else {
            const courses = [...new Set(builderSections.map((x) => x.course))];
            const colorOf = (course) => COLORS[courses.indexOf(course) % COLORS.length];
            const clashing = new Set();
            for (const x of builderSections) for (const y of builderSections) {
              if (x.id < y.id && x.course !== y.course && SRH.sectionsConflict(x, y)) { clashing.add(x.id); clashing.add(y.id); }
            }
            body.append(weekView(builderSections, clashing, colorOf));
            if (clashing.size) body.append(h('p', { class: 'note warn' }, 'Two classes overlap (outlined in red).'));
            if (!after && !problems.length) body.append(h('p', { class: 'good' }, '✓ Every class has open seats and nothing overlaps.'));
            for (const course of courses) {
              const mine = builderSections.filter((x) => x.course === course);
              const full = mine.filter((x) => x.status === 'Closed' || x.status === 'Waitlist');
              const r = !after && problems.find((x) => x.course === course);
              const row = h('div', { class: 'pick' },
                h('span', { class: 'dot', style: `background:${colorOf(course)}` }),
                h('div', { class: 'grow' },
                  h('div', null, h('code', null, labelOf(mine)), changed.has(course) ? h('span', { class: 'tag' }, originalCourses.has(course) ? 'swapped in' : 'added') : ''),
                  h('div', { class: 'meta' }, mine[0].title),
                  full.length ? h('div', { class: 'warn-text meta' }, `${full.map((x) => `${x.course}-${x.section} is ${x.status.toLowerCase()}`).join(', ')}, so this won’t register as is.`) : '',
                  r ? (() => {
                    const pickOpen = h('details', { class: 'hidden-list', open: '' }, h('summary', null, 'Pick an open section instead'));
                    pickOpen.append(...backupList(r));
                    return pickOpen;
                  })() : ''),
                h('button', { title: 'Take this class out of your new schedule', onclick: () => actions.onBuilderRemove(course) }, '×'));
              body.append(row);
            }
            const units = unitsNote('Total', builderSections, courseData, state.prefs);
            if (units) body.append(units);
            body.append(fillBlock(fillSuggestions(state, builderSections, term, eligible, courseData), term));
            if (changed.size) {
              body.append(h('div', { class: 'line' }, h('span', { class: 'grow' }), h('button', { onclick: () => actions.onBuilderReset() }, 'Undo my changes')));
            }
            if (!reg) body.append(h('p', { class: 'note small' }, 'After you register, open View My Courses and I’ll show anything that didn’t register.'));
          }
          body.append(nav(at > 0, builderSections.length > 0, 'Looks good'));
        } else {
          body.append(h('h2', null, 'Save to Workday'));
          const progress = savingBlock();
          if (progress) body.append(progress);
          if (!job || job.state !== 'running') {
            if (after && changed.size) {
              body.append(h('p', { class: 'lead' }, 'You’ve already registered, so you can register for your swapped-in classes directly in Workday:'),
                ...[...changed].map(([, secs]) => h('div', { class: 'line' }, h('code', null, labelOf(secs)), copyButton(labelOf(secs)))),
                h('p', { class: 'note small' }, 'Or save them to a saved schedule below and register from there.'));
            }
            if (savingContext.stage === 'search') {
              const name = savingContext.scheduleName || 'this saved schedule';
              const sameAsPlan = plan && plan.name === name;
              const toAdd = sameAsPlan ? builderSections.filter((x) => changed.has(x.course)) : builderSections;
              const count = new Set(toAdd.map((x) => x.course)).size;
              if (!count) {
                body.append(h('p', { class: 'good' }, `✓ "${name}" already has everything in your new schedule.`));
              } else {
                body.append(h('p', { class: 'lead' }, sameAsPlan
                  ? `This is your plan "${name}". I'll add the ${count} class${count === 1 ? '' : 'es'} you swapped in. Remove the old sections there afterwards with Actions → Edit.`
                  : `I'll add the ${count} classes in your new schedule to "${name}", one at a time, the same way you would. Workday checks each one; anything it refuses is listed here. Nothing gets registered.`),
                h('button', { class: 'primary big', onclick: () => actions.onSaveToWorkday(toAdd) }, `Add ${count} class${count === 1 ? '' : 'es'} to "${name}"`));
              }
            } else if ((savingContext.stage === 'choose' || savingContext.stage === 'saved') && !(job && job.state === 'done')) {
              // (After a finished save Workday can still show its last page; nothing to do there.)
              body.append(h('p', { class: 'lead' }, 'Finish or cancel what’s open in Workday, then click Add Course Sections to come back to the search page.'));
            } else {
              const courseCount = new Set(builderSections.map((x) => x.course)).size;
              const period = builder ? builder.period : '';
              body.append(h('p', { class: 'lead' }, 'Your new schedule only lives in this panel. Put it into a Workday saved schedule to register from it. I make the same clicks you would; nothing gets registered.'));

              // A brand-new saved schedule.
              if (newName == null) newName = plan ? `${plan.name} (new)` : `My ${period.replace(/ Quarter| Semester/, '')} schedule`;
              const nameInput = h('input', { value: newName, maxlength: '60', style: 'width:100%;box-sizing:border-box;font:inherit;padding:3px 6px;margin:4px 0' });
              nameInput.addEventListener('input', () => { newName = nameInput.value; });
              const wrongTerm = savingContext.stage === 'catalog' && !(document.body.innerText || '').includes(period);
              body.append(h('div', { class: 'card' }, h('strong', null, 'Make a new saved schedule'),
                h('div', { class: 'meta' }, 'Name'), nameInput,
                wrongTerm ? h('p', { class: 'note warn' }, `This course search isn't showing ${period}. Start a new search for ${period} first.`) : '',
                h('button', {
                  class: 'primary big',
                  onclick: () => newName.trim() && !wrongTerm && actions.onSaveToWorkday(builderSections, { createName: newName.trim() }),
                }, `Create it with ${courseCount} class${courseCount === 1 ? '' : 'es'}`)));

              // An existing one (the saved schedules seen for this term).
              const names = [...new Set(Object.values(state.plans).filter((p) => p.period === period).map((p) => p.name))];
              if (names.length) {
                if (!names.includes(target)) target = plan && names.includes(plan.name) ? plan.name : names[0];
                const select = h('select', { style: 'margin:4px 0' }, names.map((n) => {
                  const opt = h('option', { value: n }, n);
                  if (n === target) opt.selected = true;
                  return opt;
                }));
                const sameAsPlan = () => plan && plan.name === target;
                const toAdd = () => (sameAsPlan() ? builderSections.filter((x) => changed.has(x.course)) : builderSections);
                const count = () => new Set(toAdd().map((x) => x.course)).size;
                const button = h('button', { class: 'big', onclick: () => count() && actions.onSaveToWorkday(toAdd(), { target }) });
                const hint = h('p', { class: 'note small' });
                const update = () => {
                  button.textContent = count() ? `Add ${count()} class${count() === 1 ? '' : 'es'} to "${target}"` : `"${target}" already has everything`;
                  hint.textContent = sameAsPlan() ? 'This is the plan you started from, so only the classes you swapped in are added. Remove the old sections there afterwards with Actions → Edit.' : '';
                };
                select.addEventListener('change', () => { target = select.value; update(); });
                update();
                body.append(h('div', { class: 'card' }, h('strong', null, 'Or add to a saved schedule you have'), select, button, hint));
              }
              if (!school || !school.links || !school.links.catalog) {
                body.append(h('p', { class: 'note small' }, `If nothing happens, open ${catalogName} (for a new one) or View My Saved Schedules (to add to one), and I'll carry on.`));
              }
            }
          }
          body.append(nav(true, false));
        }
      }
      for (const d of body.querySelectorAll('details')) {
        const summary = d.querySelector(':scope > summary');
        if (summary && openLists.has(summary.textContent)) d.open = true;
      }
      body.scrollTop = keepScroll;
      if (keepFocus) {
        const el = body.querySelector(`[data-keep="${keepFocus.key}"]`);
        if (el) {
          el.focus();
          try { el.setSelectionRange(keepFocus.start, keepFocus.end); } catch (e) { /* not a text box */ }
          el.dispatchEvent(new Event('input'));
        }
      }
    }

    // A question inside the panel (pages can't rely on the browser's own pop-ups).
    // Resolves true for the yes button. With no `yes`, it's just a message with OK.
    function ask(message, { yes = 'Yes', no = 'Cancel' } = {}) {
      panel.classList.remove('collapsed');
      return new Promise((resolve) => {
        const close = (answer) => { box.remove(); resolve(answer); };
        const box = h('div', { class: 'ask' }, h('p', null, message),
          h('div', { class: 'row-buttons' },
            no ? h('button', { onclick: () => close(false) }, no) : '',
            h('button', { class: 'primary', onclick: () => close(true) }, yes)));
        panel.append(box);
      });
    }

    return {
      host,
      render,
      ask,
      expand: () => panel.classList.remove('collapsed'),
      setVisible: (visible) => { host.style.display = visible ? '' : 'none'; },
    };
  }

  root.SRH = Object.assign(root.SRH || {}, { panel: { create } });
})(globalThis);
