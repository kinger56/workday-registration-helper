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
  SRH.saver.useSchool(school.tenant, school.links);
  SRH.saver.setOnChange(() => schedule());
  // Looking up classes: keep each search's results as soon as they're on screen.
  SRH.saver.setOnScanPage(async () => {
    const page = SRH.readPage(school);
    if (page.sections.length) await SRH.store.record(page);
    return page.sections;
  });

  let panel = null; // created the first time a registration page is opened
  let timer;
  let lastProblems = 0;

  function currentProgram(state) {
    return programs.find((p) => p.id === (state.program || state.detectedProgram)) || null;
  }

  // Every class registered in any term (past, current or future), plus marked credit.
  // skip: a term whose registration is left out (planning it from scratch).
  function takenCourses(state, skip = null) {
    const ids = Object.entries(state.registered).filter(([period]) => period !== skip).flatMap(([, r]) => r.sectionIds);
    const sections = ids.map((id) => state.sections[id]).filter(Boolean);
    const taken = SRH.takenFromSections(sections, state.credits);
    // Taking MATH 12 means MATH 11 is done, even if Workday doesn't list it.
    return taken.concat(SRH.impliedCredits(taken, courseData));
  }

  // Courses the student is registered for in a term: Workday won't add another section
  // of one to a saved schedule.
  function enrolledIn(state, term) {
    const reg = state.registered[term];
    return new Set(reg ? reg.sectionIds.map((id) => state.sections[id]).filter((s) => s && s.registration === 'Registered').map((s) => s.course) : []);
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
  // Three whole schedules for the quarter being planned, from what the major needs.
  function planOptions(state, evaluation, taken) {
    const term = SRH.store.currentTerm(state);
    if (!term || !evaluation || !state.prefs) return null;
    const known = Object.values(state.sections);
    const reg = state.registered[term];
    const registeredNow = reg ? reg.sectionIds.map((id) => state.sections[id]).filter((s) => s && s.registration === 'Registered') : [];
    // From scratch: as if not registered for this quarter yet.
    const replan = !!(state.replan && state.replan[term]);
    if (replan) {
      taken = takenCourses(state, term);
      evaluation = evaluateMajor(state, taken);
    }
    const fixed = replan ? [] : registeredNow;
    // After the major's classes: Core-tagged classes seen for that quarter.
    const extras = [...new Map(known.filter((s) => s.period === term && s.tags && s.tags.length)
      .map((s) => [s.course, { course: s.course, label: s.tags[0].split('::').pop().trim() }])).values()];
    const plan = SRH.buildSchedules({ evaluation, taken, known, term, data: courseData, prefs: state.prefs, year: state.prefs.year, fixed, extras });
    return {
      term, ...plan, replan, registeredNow,
      toFind: SRH.coursesToFind({ evaluation, taken, term, data: courseData, year: state.prefs.year }),
      seenTerm: known.some((s) => s.period === term),
    };
  }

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
    // Redraw right after a click instead of waiting for the page to settle.
    const act = (fn) => async (...args) => {
      await fn(...args);
      clearTimeout(timer);
      await refresh().catch((e) => console.warn('[Registration Helper]', e));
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
      onReplan: act((term, on) => SRH.store.setReplan(term, on)),
      onUseOption: act((ids) => SRH.store.builderSet(ids)),
      // Look up the classes the major needs next in the course search.
      onFindClasses: async () => {
        const state = await SRH.store.load();
        const term = SRH.store.currentTerm(state);
        const taken = takenCourses(state, state.replan && state.replan[term] ? term : null);
        const codes = SRH.coursesToFind({ evaluation: evaluateMajor(state, taken), taken, term, data: courseData, year: state.prefs && state.prefs.year });
        if (!codes.length) return;
        if (!(await panel.ask(`Look up ${codes.length} classes for ${term} in ${school.catalogReports[0] || 'the course search'}?\n\nI'll search each one and read the results. Nothing is changed in Workday.`, { yes: 'Look them up' }))) return;
        if (root.SRH_DEMO_URL) {
          await panel.ask(`Demo: on Workday this opens ${school.catalogReports[0] || 'the course search'} for ${term} and searches:\n\n${codes.join(', ')}\n\nThe demo already has its classes, so the options below are built from those.`, { yes: 'OK', no: null });
          return;
        }
        await SRH.saver.scan({ period: term, codes, url: school.links.catalog ? location.origin + school.links.catalog : null, level: school.academicLevel });
      },
      // Make a Workday saved schedule for each option, one after another.
      onSaveOptions: async (options, term) => {
        const itemsOf = (sections) => {
          const byCourse = new Map();
          for (const s of sections.slice().sort((a, b) => (a.format === 'Lecture' ? 0 : 1) - (b.format === 'Lecture' ? 0 : 1))) {
            if (!byCourse.has(s.course)) byCourse.set(s.course, []);
            byCourse.get(s.course).push(`${s.course}-${s.section}`);
          }
          return [...byCourse].map(([course, labels]) => ({ course, labels }));
        };
        const short = term.replace(/ Quarter| Semester/, '');
        const state = await SRH.store.load();
        const enrolled = enrolledIn(state, term);
        // Workday also refuses a section that clashes with one the student is registered for.
        const reg = state.registered[term];
        const registered = reg ? reg.sectionIds.map((id) => state.sections[id]).filter((x) => x && x.registration === 'Registered') : [];
        const skipped = new Set();
        const clashes = new Set();
        const keep = (x) => {
          if (enrolled.has(x.course)) { skipped.add(x.course); return false; }
          if (registered.some((r) => SRH.sectionsConflict(r, x))) { clashes.add(`${x.course}-${x.section}`); return false; }
          return true;
        };
        // Options that come out the same once those are left out are saved once.
        const seen = new Set();
        let dupes = 0;
        const kept = [];
        for (const o of options) {
          const items = itemsOf(o.sections.filter(keep));
          const sig = items.map((it) => it.labels.join('+')).sort().join(',');
          if (!items.length) continue;
          if (seen.has(sig)) { dupes += 1; continue; }
          seen.add(sig);
          kept.push(items);
        }
        const jobs = kept.map((items, i) => ({ createName: `Option ${i + 1} - ${short}`, items }));
        let skipNote = '';
        if (skipped.size) skipNote += `\n\nLeft out, because you're already enrolled and Workday won't add them: ${[...skipped].join(', ')}.`;
        if (clashes.size) skipNote += `\n\nLeft out, because they clash with classes you're registered for: ${[...clashes].join(', ')}.`;
        if (dupes) skipNote += `\n\n${dupes} option${dupes === 1 ? ' was' : 's were'} the same as another after that, so I'll save ${jobs.length}.`;
        if (!jobs.length) {
          await panel.ask(`Nothing to save: every class in these options is one you're enrolled in or that clashes with your registration.`, { yes: 'OK', no: null });
          return;
        }
        if (!(await panel.ask(`Create ${jobs.length} saved schedules in Workday?\n\n${jobs.map((j) => `"${j.createName}"`).join('\n')}${skipNote}\n\nI'll make the same clicks you would. Nothing gets registered.`, { yes: 'Create them' }))) return;
        if (root.SRH_DEMO_URL) {
          await panel.ask('Demo: on Workday this opens the course search, creates each saved schedule with Workday\u2019s Create button and adds its classes, then moves on to the next one.', { yes: 'OK', no: null });
          return;
        }
        await SRH.saver.start({
          period: term, items: jobs[0].items, createName: jobs[0].createName, next: jobs.slice(1),
          url: school.links.catalog ? location.origin + school.links.catalog : null, level: school.academicLevel,
          listUrl: school.links.savedSchedules ? location.origin + school.links.savedSchedules : null,
        });
      },
      onBuilderAdd: act((ids, replaces) => SRH.store.builderAdd(ids, replaces)),
      onBuilderRemove: act((course) => SRH.store.builderRemove(course)),
      onBuilderReset: act(() => SRH.store.builderReset()),
      // Put the new schedule into a Workday saved schedule: a new one (createName) or an
      // existing one (target). If the right Workday page isn't open, the saver opens it.
      onSaveToWorkday: async (all, { createName, target } = {}) => {
        const enrolled = enrolledIn(await SRH.store.load(), all[0] && all[0].period);
        const sections = all.filter((x) => !enrolled.has(x.course));
        const skipped = [...new Set(all.filter((x) => enrolled.has(x.course)).map((x) => x.course))];
        const skipNote = skipped.length ? `\n\nLeft out, because you're already enrolled and Workday won't add them: ${skipped.join(', ')}.` : '';
        if (!sections.length) {
          await panel.ask(`Nothing to save: you're already enrolled in ${skipped.join(', ')}.`, { yes: 'OK', no: null });
          return;
        }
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
        if (!(await panel.ask(`${question}${skipNote}\n\nI'll open the Workday pages and make the same clicks you would. It never registers you.`, { yes: createName ? 'Create it' : 'Add them' }))) return;
        if (root.SRH_DEMO_URL) {
          await panel.ask('Demo: on Workday this opens the right page and does it for you.', { yes: 'OK', no: null });
          return;
        }
        const path = createName ? school.links.catalog : onSearchPage ? null : school.links.savedSchedules;
        await SRH.saver.start({
          period: sections[0].period,
          items,
          createName,
          target: createName ? null : (onSearchPage ? null : target),
          url: path ? location.origin + path : null,
          listUrl: school.links.savedSchedules ? location.origin + school.links.savedSchedules : null,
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
      onToggleMapDone: act((key) => SRH.store.toggleMapDone(key)),
      onClear: async () => {
        if (!(await panel.ask('Clear everything Registration Helper has saved for this school?', { yes: 'Clear it' }))) return;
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
    const options = planOptions(state, evaluation, taken);
    const program = currentProgram(state);
    const roadmap = program && evaluation
      ? SRH.buildRoadmap({ program, plan: (SRH.fourYearPlans || {})[program.id] || null, taken, evaluation, data: courseData, marked: state.mapDone || [] })
      : null;
    const p = ensurePanel();
    p.setVisible(true);
    p.render({ state, page, results, evaluation, eligible, builder, options, roadmap, saving: { job, stage: SRH.saver.stage(), scheduleName: page.kind === 'addSearch' ? SRH.saver.scheduleName() : null } });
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

  // A running job (looking up classes, saving schedules) must keep going even when the
  // page stops changing, so check on it every couple of seconds.
  setInterval(async () => {
    const job = await SRH.saver.load();
    if (job && job.state === 'running') SRH.saver.run();
  }, 2000);
})(globalThis);
