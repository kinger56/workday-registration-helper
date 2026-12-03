// Ties it together: read the page, save what was seen, check the plan and the major,
// draw the panel. Workday is a single-page app, so this re-reads whenever the page changes.
// It runs on every Workday site, but the panel only appears on registration pages.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  // dev/demo.html sets SRH_DEMO_URL to act as a school's Workday page.
  const school = SRH.schoolFor(root.SRH_DEMO_URL || location.href);
  const programs = SRH.programsFor(SRH.programs, school.tenant);
  // Units and prerequisites from the school's catalog (src/data/), if we have them.
  const courseData = (SRH.courseData || {})[school.tenant] || null;
  SRH.store.useSchool(school.tenant);
  SRH.saver.useSchool(school.tenant);
  SRH.saver.setOnChange(() => schedule());

  let panel = null; // created the first time a registration page is opened
  let timer;
  let lastProblems = 0;

  function currentProgram(state) {
    return programs.find((p) => p.id === (state.program || state.detectedProgram)) || null;
  }

  // Every class registered in any term (past, current or future), plus marked credit.
  function takenCourses(state) {
    const ids = Object.values(state.registered).flatMap((r) => r.sectionIds);
    const sections = ids.map((id) => state.sections[id]).filter(Boolean);
    return SRH.takenFromSections(sections, state.credits);
  }

  function evaluateMajor(state, taken) {
    const program = currentProgram(state);
    return program ? SRH.evaluateProgram(program, taken) : null;
  }

  // (course, period) -> can the student take it? (prerequisites, standing, already taken)
  function eligibility(state, taken) {
    const year = state.prefs ? state.prefs.year : null;
    return (course, period) => SRH.checkCourse(course, { data: courseData, taken, period, year });
  }

  // Checks the new schedule (the saved schedule plus any backups swapped in), so a
  // class stops being a problem once a backup that fits replaces it.
  function analyze(state, evaluation, eligible, builder) {
    if (!builder || !builder.sectionIds.length) return null;
    const known = Object.values(state.sections);
    const reg = state.registered[builder.period];
    return SRH.analyzePlan({
      plan: builder.sectionIds.map((id) => state.sections[id]).filter(Boolean),
      registered: reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : null,
      known,
      prefs: state.prefs,
      eligible,
      alternatives: evaluation
        ? (args) => SRH.findRequirementAlternatives({ ...args, evaluation, known })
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
      courseData,
      // The survey: preferences plus the quarter being planned.
      onSavePrefs: act(async ({ term, ...prefs }) => {
        await SRH.store.setPrefs(prefs);
        if (term) await SRH.store.setTerm(term);
      }),
      onSetTerm: act((term) => SRH.store.setTerm(term)),
      onUseEmpty: act(() => SRH.store.useEmpty()),
      onBuilderAdd: act((ids, replaces) => SRH.store.builderAdd(ids, replaces)),
      onBuilderRemove: act((course) => SRH.store.builderRemove(course)),
      onBuilderReset: act(() => SRH.store.builderReset()),
      // Put the new schedule into a Workday saved schedule: a new one (createName) or an
      // existing one (target). If the right Workday page isn't open, the saver opens it.
      onSaveToWorkday: async (sections, { createName, target } = {}) => {
        const byCourse = new Map();
        for (const s of sections.slice().sort((a, b) => (a.format === 'Lecture' ? 0 : 1) - (b.format === 'Lecture' ? 0 : 1))) {
          if (!byCourse.has(s.course)) byCourse.set(s.course, []);
          byCourse.get(s.course).push(`${s.course}-${s.section}`);
        }
        const items = [...byCourse].map(([course, labels]) => ({ course, labels }));
        const n = `${items.length} class${items.length === 1 ? '' : 'es'}`;
        const onSearchPage = SRH.saver.stage() === 'search';
        const name = createName || target || SRH.saver.scheduleName() || 'this saved schedule';
        const question = createName
          ? `Create a new saved schedule "${name}" in Workday and add ${n} to it?`
          : `Add ${n} to your saved schedule "${name}"?`;
        if (!confirm(`${question}\n\nRegistration Helper will open the Workday pages and make the same clicks you would. It never registers you.`)) return;
        const path = createName ? school.links.catalog : onSearchPage ? null : school.links.savedSchedules;
        await SRH.saver.start({
          period: sections[0].period,
          items,
          createName,
          target: createName ? null : (onSearchPage ? null : target),
          url: path ? location.origin + path : null,
          level: school.academicLevel,
        });
      },
      onStopSaving: () => SRH.saver.stop(),
      onDismissSaving: () => SRH.saver.dismiss(),
      onResumeSaving: () => SRH.saver.resume(),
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
    const job = await SRH.saver.load();
    if (page.kind === 'other' && !(job && job.state === 'running')) {
      if (panel) panel.setVisible(false);
      return;
    }
    // Creating a saved schedule passes through the course search and a section's page too.
    if (job && job.state === 'running') SRH.saver.run();
    let state = page.sections.length ? await SRH.store.record(page) : await SRH.store.load();

    // Workday names the student's major ("... Major (BS)") on My Courses and saved schedules.
    if (page.kind !== 'catalog') {
      const found = SRH.detectProgram(programs, (document.body.innerText || '').slice(0, 20000));
      if (found && found.id !== state.detectedProgram) state = await SRH.store.setDetectedProgram(found.id);
    }

    const taken = takenCourses(state);
    const evaluation = evaluateMajor(state, taken);
    const eligible = eligibility(state, taken);
    const builder = SRH.store.currentBuilder(state);
    const results = analyze(state, evaluation, eligible, builder);
    const p = ensurePanel();
    p.setVisible(true);
    p.render({ state, page, results, evaluation, eligible, builder, saving: { job, stage: SRH.saver.stage(), scheduleName: page.kind === 'addSearch' ? SRH.saver.scheduleName() : null } });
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
