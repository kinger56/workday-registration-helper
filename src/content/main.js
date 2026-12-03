// Ties it together: read the page, save what was seen, check the plan and the major,
// draw the panel. Workday is a single-page app, so this re-reads whenever the page changes.
// It runs on every Workday site, but the panel only appears on registration pages.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  // dev/demo.html sets SRH_DEMO_URL to act as a school's Workday page.
  const school = SRH.schoolFor(root.SRH_DEMO_URL || location.href);
  const programs = SRH.programsFor(SRH.programs, school.tenant);
  SRH.store.useSchool(school.tenant);

  let panel = null; // created the first time a registration page is opened
  let timer;
  let lastProblems = 0;

  function currentProgram(state) {
    return programs.find((p) => p.id === (state.program || state.detectedProgram)) || null;
  }

  // Every class registered in any term (past, current or future), plus marked credit.
  function evaluateMajor(state) {
    const program = currentProgram(state);
    if (!program) return null;
    const ids = Object.values(state.registered).flatMap((r) => r.sectionIds);
    const sections = ids.map((id) => state.sections[id]).filter(Boolean);
    return SRH.evaluateProgram(program, SRH.takenFromSections(sections, state.credits));
  }

  function analyze(state, evaluation) {
    const plan = state.plans[state.activePlan];
    if (!plan) return null;
    const known = Object.values(state.sections);
    const reg = state.registered[plan.period];
    return SRH.analyzePlan({
      plan: plan.sectionIds.map((id) => state.sections[id]).filter(Boolean),
      registered: reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : null,
      known,
      alternatives: evaluation
        ? ({ course, period, fixed, exclude }) => SRH.findRequirementAlternatives({ course, period, evaluation, known, fixed, exclude })
        : null,
    });
  }

  function ensurePanel() {
    if (panel) return panel;
    const act = (fn) => async (...args) => {
      await fn(...args);
      schedule();
    };
    panel = SRH.panel.create({
      school,
      programs,
      onSelectPlan: act((key) => SRH.store.setActivePlan(key)),
      onSelectProgram: act((id) => SRH.store.setProgram(id)),
      onAddCredit: act((code) => SRH.store.addCredit(code)),
      onRemoveCredit: act((code) => SRH.store.removeCredit(code)),
      onClear: async () => {
        if (!confirm('Clear everything Registration Helper has saved for this school?')) return;
        await SRH.store.clear();
        lastProblems = 0;
        schedule();
      },
    });
    return panel;
  }

  async function refresh() {
    const page = SRH.readPage(school);
    if (page.kind === 'other') {
      if (panel) panel.setVisible(false);
      return;
    }
    let state = page.sections.length ? await SRH.store.record(page) : await SRH.store.load();

    // Workday names the student's major ("... Major (BS)") on My Courses and saved schedules.
    if (page.kind !== 'catalog') {
      const found = SRH.detectProgram(programs, (document.body.innerText || '').slice(0, 20000));
      if (found && found.id !== state.detectedProgram) state = await SRH.store.setDetectedProgram(found.id);
    }

    const evaluation = evaluateMajor(state);
    const results = analyze(state, evaluation);
    const p = ensurePanel();
    p.setVisible(true);
    p.render({ state, page, results, evaluation });
    const problems = results ? results.filter((r) => r.state === 'missing' || r.state === 'at-risk').length : 0;
    if (problems > lastProblems) p.expand(); // open by itself when something new needs attention
    lastProblems = problems;
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => refresh().catch((e) => console.warn('[Registration Helper]', e)), 700);
  }

  new MutationObserver((mutations) => {
    if (panel && mutations.every((m) => m.target === panel.host)) return;
    schedule();
  }).observe(document.body, { childList: true, subtree: true });

  schedule();
})(globalThis);
