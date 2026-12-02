// Ties it together: read the page, save what was seen, check the plan, draw the panel.
// Workday is a single-page app, so this re-reads whenever the page changes.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  let panel;
  let timer;
  let lastProblems = 0;

  function analyze(state) {
    const plan = state.plans[state.activePlan];
    if (!plan) return null;
    const known = Object.values(state.sections);
    const reg = state.registered[plan.period];
    return SRH.analyzePlan({
      plan: plan.sectionIds.map((id) => state.sections[id]).filter(Boolean),
      registered: reg ? reg.sectionIds.map((id) => state.sections[id]).filter(Boolean) : null,
      known,
    });
  }

  async function refresh() {
    const page = SRH.readPage();
    const state = page.sections.length ? await SRH.store.record(page) : await SRH.store.load();
    const results = analyze(state);
    panel.render({ state, page, results });
    const problems = results ? results.filter((r) => r.state !== 'ok' && r.state !== 'registered').length : 0;
    if (problems > lastProblems) panel.expand(); // open by itself when something new needs attention
    lastProblems = problems;
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => refresh().catch((e) => console.warn('[Registration Helper]', e)), 700);
  }

  panel = SRH.panel.create({
    onSelectPlan: async (key) => {
      await SRH.store.setActivePlan(key);
      schedule();
    },
    onClear: async () => {
      if (!confirm('Clear everything Registration Helper has saved?')) return;
      await SRH.store.clear();
      lastProblems = 0;
      schedule();
    },
  });

  new MutationObserver((mutations) => {
    if (mutations.every((m) => m.target === panel.host)) return;
    schedule();
  }).observe(document.body, { childList: true, subtree: true });

  schedule();
})(globalThis);
