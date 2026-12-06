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
    const classes = classList(state, evaluation, taken, term, fixed);
    const wanted = classes.list.filter((c) => c.status !== 'blocked').map((c) => c.course);
    const plan = wanted.length
      ? SRH.buildSchedules({ evaluation, taken, known, term, data: courseData, prefs: state.prefs, year: state.prefs.year, fixed, extras, wanted })
      : { schedules: [], notOffered: [], blocked: [] };
    const toFind = [...new Set([...SRH.coursesToFind({ evaluation, taken, term, data: courseData, year: state.prefs.year }), ...classes.withLabs])];
    return {
      term, ...plan, replan, registeredNow, classes,
      toFind,
      // Not searched yet: the classes on the list first, then the rest of what the major needs
      // (so a suggestion that isn't offered can be replaced by one that is).
      // A few backups only: each search takes a few seconds.
      toLookUp: [...new Set([...classes.withLabs.filter((c) => !classes.looked.has(c)), ...toFind.filter((c) => !classes.looked.has(c) && !classes.withLabs.includes(c)).slice(0, 6)])],
      seenTerm: known.some((s) => s.period === term),
    };
  }

  const keyOf = (code) => {
    const p = SRH.courseParts(code);
    return p ? `${p.subject} ${p.number}${p.suffix}` : String(code);
  };

  // The student's class list for a quarter: suggestions from the major (in the order of the
  // sample 4-year plan) up to the units goal, minus the ones they removed, plus the ones
  // they added. Each: { course, title, label, units, source: 'suggested' | 'added', status, reason }.
  //   status: ok | not-offered (searched, no sections) | not-looked-up | blocked
  function classList(state, evaluation, taken, term, fixed) {
    const wish = (state.wish || {})[term] || { add: [], remove: [], ready: false };
    const looked = new Set(((state.lookedUp || {})[term] || []).map(keyOf));
    const offered = new Set(Object.values(state.sections).filter((s) => s.period === term).map((s) => keyOf(s.course)));
    const program = currentProgram(state);
    const planOrder = program ? SRH.planOrderOf((SRH.fourYearPlans || {})[program.id]) : null;
    const year = state.prefs.year;
    const unitsOf = (c) => {
      const info = courseData && courseData.courses ? courseData.courses[c] : null;
      return [c, ...((info && info.co) || []).map(keyOf)].reduce((n, x) => n + (SRH.catalogUnits(courseData, x) || 0), 0) || 4;
    };
    const fixedCourses = new Set(fixed.map((s) => keyOf(s.course)));
    const fixedUnits = [...fixedCourses].reduce((n, c) => n + (SRH.catalogUnits(courseData, c) || 0), 0);
    const added = wish.add.filter((c) => !fixedCourses.has(c));
    const addedUnits = added.reduce((n, c) => n + unitsOf(c), 0);
    // A quarter Workday hasn't posted yet has no sections at all: then "not found" means
    // "not posted", not "not offered", and nothing is swapped out.
    const posted = offered.size > 0;
    const notOffered = (c) => posted && looked.has(c) && !offered.has(c);
    const suggested = SRH.suggestCourses({
      evaluation, taken, term, data: courseData, year, planOrder,
      goal: (state.prefs.units || 16) - fixedUnits - addedUnits,
      skip: (c) => wish.remove.includes(c) || added.includes(c) || fixedCourses.has(c) || notOffered(c),
    });
    const info = (c) => (courseData && courseData.courses ? courseData.courses[c] : null) || {};
    const entry = (course, source, label) => {
      const check = SRH.checkCourse(course, { data: courseData, taken, period: term, year });
      const status = check.state === 'blocked' ? 'blocked'
        : offered.has(course) ? 'ok' : looked.has(course) ? (posted ? 'not-offered' : 'not-posted') : 'not-looked-up';
      return { course, title: info(course).t || '', label, units: unitsOf(course), source, status, reason: check.state === 'taken' ? check.reason : check.reason };
    };
    const list = [
      ...suggested.map((x) => entry(x.course, 'suggested', x.label)),
      ...added.map((c) => entry(c, 'added', SRH.labelFor(c, evaluation, courseData))),
    ];
    // Labs and other corequisites are looked up and scheduled with their class.
    const withLabs = [...new Set(list.flatMap((x) => [x.course, ...(info(x.course).co || []).map(keyOf)]))];
    return { list, withLabs, looked, posted, ready: !!wish.ready, units: list.reduce((n, x) => n + x.units, 0) + fixedUnits, fixedUnits, removed: wish.remove };
  }

  function analyze(state, evaluation, eligible, builder) {
    if (!builder || !builder.sectionIds.length) return null;
    const known = Object.values(state.sections).filter(Boolean);
    const reg = state.registered[builder.period];
    return SRH.analyzePlan({
      plan: builder.sectionIds.map((id) => state.sections[id]).filter(Boolean),
      registered: reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : null,
      known,
      prefs: state.prefs,
      eligible,
      alternatives: evaluation
        // A failure here only loses the "same requirement" backups, never the panel.
        ? (args) => {
          try {
            return SRH.findRequirementAlternatives({ ...(args || {}), evaluation, known });
          } catch (e) {
            console.warn('[Registration Helper] backups for the same requirement', e && e.stack ? e.stack : e);
            return [];
          }
        }
        : null,
    });
  }

  function ensurePanel() {
    if (panel) return panel;
    // Redraw right after a click instead of waiting for the page to settle.
    const act = (fn) => async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        report(e);
        return;
      }
      clearTimeout(timer);
      await refresh().catch(report);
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
      onWishAdd: act((term, code) => SRH.store.wishAdd(term, code)),
      onWishRemove: act((term, code) => SRH.store.wishRemove(term, code)),
      onWishReset: act((term) => SRH.store.wishReset(term)),
      onWishReady: act((term, ready) => SRH.store.wishReady(term, ready)),
      // Look up the classes the major needs next in the course search.
      // all: search everything again (seats change), else only what hasn't been searched.
      onFindClasses: async ({ all = false } = {}) => {
        const state = await SRH.store.load();
        const term = SRH.store.currentTerm(state);
        const taken = takenCourses(state, state.replan && state.replan[term] ? term : null);
        const opt = planOptions(state, evaluateMajor(state, taken), taken);
        if (!opt) return;
        const codes = all ? opt.classes.withLabs : opt.toLookUp;
        if (!codes.length) return;
        if (!(await panel.ask(`Search ${school.catalogReports[0] || 'the course search'} for ${codes.length} classes? It only reads; nothing changes in Workday.`, { yes: 'Search' }))) return;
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
          await panel.ask(skipped.length ? `You're already enrolled in ${skipped.join(', ')}, so there's nothing to add.` : 'There are no classes to add.', { yes: 'OK', no: null });
          return;
        }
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
    if (job && job.state === 'running') SRH.saver.run().catch(report);
    let state = page.sections.length ? await SRH.store.record(page) : await SRH.store.load();
    // Remember which classes a lookup has searched so far (a later job replaces this one).
    if (job && job.kind === 'scan' && job.period) {
      const searched = job.items.slice(0, job.state === 'done' ? job.items.length : job.index);
      const have = new Set((state.lookedUp || {})[job.period] || []);
      if (searched.some((c) => !have.has(c))) state = await SRH.store.addLookedUp(job.period, searched);
    }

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

  // After the extension is reloaded or updated, this copy in an already-open tab can no
  // longer reach its storage ("Extension context invalidated"). Stop it quietly instead of
  // filling chrome://extensions with errors; the new copy runs once the tab is reloaded.
  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } };
  let stopped = false;
  function shutDown() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    clearInterval(poll);
    observer.disconnect();
    if (panel && panel.host) panel.host.remove();
  }
  const report = (e) => {
    if (!alive() || /context invalidated/i.test(String(e && e.message))) shutDown();
    else console.warn('[Registration Helper]', e && e.stack ? e.stack : e);
  };

  function schedule() {
    if (stopped) return;
    if (!alive()) { shutDown(); return; }
    clearTimeout(timer);
    timer = setTimeout(() => refresh().catch(report), 700);
  }

  const observer = new MutationObserver((mutations) => {
    if (panel && mutations.every((m) => m.target === panel.host)) return;
    schedule();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // A running job (looking up classes, saving schedules) must keep going even when the
  // page stops changing, so check on it every couple of seconds.
  const poll = setInterval(async () => {
    if (!alive()) { shutDown(); return; }
    try {
      const job = await SRH.saver.load();
      if (job && job.state === 'running') SRH.saver.run().catch(report);
    } catch (e) { report(e); }
  }, 2000);

  schedule();
})(globalThis);
