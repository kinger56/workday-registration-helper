// Everything is kept in chrome.storage.local, on this computer only.
// Nothing is ever sent anywhere.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  // One storage slot per school, so a student who uses two schools' Workday
  // (or a shared computer) never mixes their classes.
  let KEY = 'srh:v1';

  function useSchool(tenant) {
    KEY = `srh:v1:${tenant}`;
  }

  function empty() {
    // program: the major chosen in the panel (overrides the one read from Workday)
    // detectedProgram: the major Workday shows; credits: AP/transfer credit the student marked
    // prefs: answers to the preferences questions ({ year, units, earliest, latest, daysOff }), null until saved
    // builders: "your new schedule" for each saved schedule, by plan key ({ period, sectionIds }).
    //   It starts as a copy of the saved schedule and changes as backups are swapped in.
    //   "scratch|<term>" is one started empty for a quarter.
    // mapDone: Core and elective spots on the major map the student marked as done.
    // wish: the student's class list for each quarter, as changes to the suggestions:
    //   { add: [codes], remove: [codes], ready: true once they've gone on to the options }.
    // lookedUp: courses searched in the course search, by quarter.
    // term: the quarter being planned, e.g. "Spring 2027 Quarter".
    return { sections: {}, plans: {}, registered: {}, activePlan: null, program: null, detectedProgram: null, credits: [], mapDone: [], wish: {}, lookedUp: {}, prefs: null, builders: {}, term: null };
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    const state = Object.assign(empty(), data[KEY] || {});
    // Older versions could read a pop-up's buttons as a saved schedule's name ("CancelOK").
    for (const [k, plan] of Object.entries(state.plans)) {
      if (SRH.isButtonText(plan.name)) {
        delete state.plans[k];
        delete state.builders[k];
        if (state.activePlan === k) state.activePlan = null;
        if (state.lastPlanPage === k) state.lastPlanPage = null;
      }
    }
    delete state.builder; // replaced by builders (v0.3 development builds)
    // Drop any empty section entries (a bad save would break the backups search).
    for (const [id, sec] of Object.entries(state.sections)) if (!sec || typeof sec !== 'object') delete state.sections[id];
    return state;
  }

  // The key of the new schedule being worked on, and the schedule itself. Until the
  // student changes something, it is the saved schedule as it is.
  // The quarter being planned: the one chosen, else the open saved schedule's.
  function currentTerm(state) {
    const plan = state.activePlan && state.plans[state.activePlan];
    return state.term || (plan ? plan.period : null);
  }

  function builderKey(state) {
    const term = currentTerm(state);
    const plan = state.activePlan && state.plans[state.activePlan];
    if (plan && (!term || plan.period === term)) return state.activePlan;
    return term ? `scratch|${term}` : null;
  }

  function currentBuilder(state) {
    const key = builderKey(state);
    if (!key) return null;
    if (state.builders[key]) return { key, ...state.builders[key], edited: true };
    const plan = state.plans[key];
    if (plan) return { key, period: plan.period, sectionIds: plan.sectionIds.slice(), edited: false };
    return { key, period: currentTerm(state), sectionIds: [], edited: false };
  }

  async function save(state) {
    await chrome.storage.local.set({ [KEY]: state });
  }

  // Fold what was just read from the page into the saved state.
  async function record(page) {
    const state = await load();
    const now = Date.now();
    for (const s of page.sections) {
      state.sections[s.id] = SRH.mergeSection(state.sections[s.id], { ...s, seenAt: now });
    }

    if (page.kind === 'plan' && page.sections.length) {
      const period = page.sections[0].period;
      const key = `${period}|${page.planName}`;
      state.plans[key] = { name: page.planName, period, sectionIds: page.sections.map((s) => s.id), seenAt: now };
      // Opening a saved schedule makes it the one being planned. Re-reading the same page
      // (Workday redraws often) doesn't undo a choice made in the panel since.
      if (state.lastPlanPage !== key) {
        state.activePlan = key;
        state.term = period;
      }
    }
    state.lastPlanPage = page.kind === 'plan' && page.sections.length ? `${page.sections[0].period}|${page.planName}` : null;

    if (page.kind === 'registered') {
      const byPeriod = {};
      for (const s of page.sections) (byPeriod[s.period] = byPeriod[s.period] || []).push(s.id);
      for (const [period, ids] of Object.entries(byPeriod)) {
        state.registered[period] = { sectionIds: ids, seenAt: now };
      }
    }

    await save(state);
    return state;
  }

  async function setActivePlan(key) {
    const state = await load();
    state.activePlan = key;
    if (key && state.plans[key]) state.term = state.plans[key].period;
    await save(state);
    return state;
  }

  async function update(change) {
    const state = await load();
    change(state);
    await save(state);
    return state;
  }

  const setProgram = (id) => update((s) => { s.program = id || null; });
  const setDetectedProgram = (id) => update((s) => { s.detectedProgram = id; });
  const addCredit = (code) => update((s) => { if (!s.credits.includes(code)) s.credits.push(code); });
  const removeCredit = (code) => update((s) => { s.credits = s.credits.filter((c) => c !== code); });
  const toggleMapDone = (key) => update((s) => {
    s.mapDone = s.mapDone.includes(key) ? s.mapDone.filter((k) => k !== key) : [...s.mapDone, key];
  });
  const wishOf = (s, term) => {
    s.wish = s.wish || {};
    return (s.wish[term] = s.wish[term] || { add: [], remove: [], ready: false });
  };
  const wishAdd = (term, code) => update((s) => {
    const w = wishOf(s, term);
    w.remove = w.remove.filter((c) => c !== code);
    if (!w.add.includes(code)) w.add.push(code);
  });
  const wishRemove = (term, code) => update((s) => {
    const w = wishOf(s, term);
    if (w.add.includes(code)) w.add = w.add.filter((c) => c !== code);
    else if (!w.remove.includes(code)) w.remove.push(code);
  });
  const wishReset = (term) => update((s) => { delete (s.wish || {})[term]; });
  const wishReady = (term, ready = true) => update((s) => { wishOf(s, term).ready = ready; });
  const addLookedUp = (term, codes) => update((s) => {
    s.lookedUp = s.lookedUp || {};
    s.lookedUp[term] = [...new Set([...(s.lookedUp[term] || []), ...codes])];
  });
  const setPrefs = (prefs) => update((s) => { s.prefs = prefs; });

  // Swapping a backup in replaces that course's sections in the new schedule. Sections
  // from another term start a scratch schedule for that term.
  // replaces: another course this one takes the place of (a backup that is a different
  // class filling the same requirement).
  const builderAdd = (sectionIds, replaces) => update((s) => {
    const adding = sectionIds.map((id) => s.sections[id]).filter(Boolean);
    if (!adding.length) return;
    let b = currentBuilder(s);
    if (!b || b.period !== adding[0].period) {
      // Sections from another quarter: plan that quarter instead, starting empty.
      s.term = adding[0].period;
      s.activePlan = null;
      b = currentBuilder(s);
    }
    const courses = new Set(adding.map((x) => x.course).concat(replaces ? [replaces] : []));
    const sectionIds2 = b.sectionIds
      .filter((id) => !(s.sections[id] && courses.has(s.sections[id].course)))
      .concat(adding.map((x) => x.id));
    s.builders[b.key] = { period: b.period, sectionIds: sectionIds2 };
  });
  const builderRemove = (course) => update((s) => {
    const b = currentBuilder(s);
    if (b) s.builders[b.key] = { period: b.period, sectionIds: b.sectionIds.filter((id) => !(s.sections[id] && s.sections[id].course === course)) };
  });
  // Undo every change: back to the saved schedule as it is in Workday.
  const builderReset = () => update((s) => { delete s.builders[builderKey(s)]; });
  // Plan a quarter. Keeps the open saved schedule only if it's for that quarter.
  const setTerm = (term) => update((s) => {
    s.term = term;
    const plan = s.activePlan && s.plans[s.activePlan];
    if (plan && plan.period !== term) s.activePlan = null;
  });
  // Use a generated option as the new schedule for the current quarter.
  const builderSet = (sectionIds) => update((s) => {
    const term = currentTerm(s);
    s.activePlan = null;
    s.builders[`scratch|${term}`] = { period: term, sectionIds: sectionIds.slice() };
  });
  // Start an empty schedule for the current quarter instead of a saved schedule.
  const useEmpty = () => update((s) => {
    s.term = currentTerm(s);
    s.activePlan = null;
  });

  // Plan a quarter as if not registered for it yet (re-planning, or trying the options).
  const setReplan = (term, on) => update((s) => {
    s.replan = Object.assign({}, s.replan);
    if (on) s.replan[term] = true;
    else delete s.replan[term];
  });

  async function clear() {
    await chrome.storage.local.remove(KEY);
    return empty();
  }

  root.SRH = Object.assign(root.SRH || {}, { store: { useSchool, load, record, setActivePlan, setProgram, setDetectedProgram, addCredit, removeCredit, toggleMapDone, wishAdd, wishRemove, wishReset, wishReady, addLookedUp, setPrefs, builderAdd, builderRemove, builderReset, currentBuilder, currentTerm, setTerm, useEmpty, builderSet, setReplan, clear } });
})(globalThis);
