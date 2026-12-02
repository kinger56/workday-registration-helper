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
    return { sections: {}, plans: {}, registered: {}, activePlan: null };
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

  async function clear() {
    await chrome.storage.local.remove(KEY);
    return empty();
  }

  root.SRH = Object.assign(root.SRH || {}, { store: { useSchool, load, record, setActivePlan, clear } });
})(globalThis);
