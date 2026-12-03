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
    //   "scratch" is one built without a saved schedule.
    return { sections: {}, plans: {}, registered: {}, activePlan: null, program: null, detectedProgram: null, credits: [], prefs: null, builders: {} };
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    const state = Object.assign(empty(), data[KEY] || {});
    delete state.builder; // replaced by builders (v0.3 development builds)
    return state;
  }

  // The key of the new schedule being worked on, and the schedule itself. Until the
  // student changes something, it is the saved schedule as it is.
  function builderKey(state) {
    return state.activePlan && state.plans[state.activePlan] ? state.activePlan : 'scratch';
  }

  function currentBuilder(state) {
    const key = builderKey(state);
    if (state.builders[key]) return { key, ...state.builders[key], edited: true };
    const plan = state.plans[key];
    return plan ? { key, period: plan.period, sectionIds: plan.sectionIds.slice(), edited: false } : null;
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
      state.activePlan = key;
    }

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
      s.activePlan = b && b.period !== adding[0].period ? null : s.activePlan;
      b = { key: 'scratch', period: adding[0].period, sectionIds: [] };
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

  async function clear() {
    await chrome.storage.local.remove(KEY);
    return empty();
  }

  root.SRH = Object.assign(root.SRH || {}, { store: { useSchool, load, record, setActivePlan, setProgram, setDetectedProgram, addCredit, removeCredit, setPrefs, builderAdd, builderRemove, builderReset, currentBuilder, clear } });
})(globalThis);
