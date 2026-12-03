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
    // builder: the schedule being put together in the panel ({ period, sectionIds })
    return { sections: {}, plans: {}, registered: {}, activePlan: null, program: null, detectedProgram: null, credits: [], prefs: null, builder: null };
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    return Object.assign(empty(), data[KEY] || {});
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

  // The schedule builder. Adding sections of a course replaces that course's sections
  // already there (picking a backup swaps it in). A different term starts a new one.
  const builderAdd = (sectionIds) => update((s) => {
    const adding = sectionIds.map((id) => s.sections[id]).filter(Boolean);
    if (!adding.length) return;
    const period = adding[0].period;
    if (!s.builder || s.builder.period !== period) s.builder = { period, sectionIds: [] };
    const courses = new Set(adding.map((x) => x.course));
    s.builder.sectionIds = s.builder.sectionIds
      .filter((id) => !(s.sections[id] && courses.has(s.sections[id].course)))
      .concat(adding.map((x) => x.id));
  });
  const builderRemove = (course) => update((s) => {
    if (s.builder) s.builder.sectionIds = s.builder.sectionIds.filter((id) => !(s.sections[id] && s.sections[id].course === course));
  });
  const builderFromPlan = (planKey) => update((s) => {
    const plan = s.plans[planKey];
    if (plan) s.builder = { period: plan.period, sectionIds: plan.sectionIds.slice() };
  });
  const builderClear = () => update((s) => { s.builder = null; });

  async function clear() {
    await chrome.storage.local.remove(KEY);
    return empty();
  }

  root.SRH = Object.assign(root.SRH || {}, { store: { useSchool, load, record, setActivePlan, setProgram, setDetectedProgram, addCredit, removeCredit, setPrefs, builderAdd, builderRemove, builderFromPlan, builderClear, clear } });
})(globalThis);
