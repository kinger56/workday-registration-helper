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
    // prefs: answers to the preferences questions ({ year, minUnits, maxUnits, earliest, latest, daysOff }), null until saved
    return { sections: {}, plans: {}, registered: {}, activePlan: null, program: null, detectedProgram: null, credits: [], prefs: null };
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

  async function clear() {
    await chrome.storage.local.remove(KEY);
    return empty();
  }

  root.SRH = Object.assign(root.SRH || {}, { store: { useSchool, load, record, setActivePlan, setProgram, setDetectedProgram, addCredit, removeCredit, setPrefs, clear } });
})(globalThis);
