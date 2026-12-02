// Ties it together: read the page, save what was seen, check the plan, draw the panel.
// Workday is a single-page app, so this re-reads whenever the page changes.
// It runs on every Workday site, but the panel only appears on registration pages.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  const school = SRH.schoolFor(location.href);
  SRH.store.useSchool(school.tenant);

  let panel = null; // created the first time a registration page is opened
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

  function ensurePanel() {
    if (panel) return panel;
    panel = SRH.panel.create({
      school,
      onSelectPlan: async (key) => {
        await SRH.store.setActivePlan(key);
        schedule();
      },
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
    const state = page.sections.length ? await SRH.store.record(page) : await SRH.store.load();
    const results = analyze(state);
    const p = ensurePanel();
    p.setVisible(true);
    p.render({ state, page, results });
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
