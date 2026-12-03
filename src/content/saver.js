// Puts the classes from My schedule into a Workday saved schedule, using Workday's own
// "Add Course Sections" pages, the same clicks a student would make:
//   1. Find Course Sections for Saved Schedule: search a section, tick it, Add Sections.
//   2. Add Course Sections to Saved Schedule: tick the lab or other parts, OK.
//   3. Workday either saves it (then "Add Course Sections" leads back to step 1 for the
//      next class) or shows errors (a time clash, already enrolled...), which are kept
//      for the panel; that class is cancelled and the next one tried.
// It only runs after the student clicks Start, only on those two pages, and never
// clicks Register, Start Registration or anything outside them.
// The job is kept in chrome.storage.local so it continues if Workday reloads the page.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  let KEY = 'srh:job';
  let running = false;
  let onChange = () => {};

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitFor(fn, ms = 20000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const v = fn();
      if (v) return v;
      await sleep(300);
    }
    return null;
  }

  function useSchool(tenant) {
    KEY = `srh:job:${tenant}`;
  }

  async function load() {
    return (await chrome.storage.local.get(KEY))[KEY] || null;
  }

  async function save(job) {
    await chrome.storage.local.set({ [KEY]: job });
    onChange(job);
  }

  // ---- reading Workday's pages ----
  const SEARCH_TITLE = /Find Course Sections for Saved Schedule/i;
  const CHOOSE_TITLE = /Add Course Sections? to Saved Schedule/i;

  function buttonWithText(text) {
    return [...document.querySelectorAll('button, [role=button]')].find((b) => (b.innerText || '').trim() === text && b.offsetParent !== null) || null;
  }

  function okButton() {
    const b = document.querySelector('[data-automation-id=wd-CommandButton_uic_okButton]');
    return b && b.offsetParent !== null ? b : null;
  }

  function errorMessages() {
    return [...document.querySelectorAll('[data-automation-id=errorWidgetMessageCanvas]')]
      .map((e) => e.innerText.trim()).filter(Boolean);
  }

  // The saved schedule this page adds to, e.g. "Test".
  function scheduleName() {
    const lines = (document.body.innerText || '').split('\n').map((l) => l.trim()).filter(Boolean);
    const i = lines.indexOf('Saved Schedule');
    if (i < 0) return null;
    return lines.slice(i + 1).find((l) => l !== 'Saved Schedule') || null;
  }

  // Which step of the flow this page is.
  function stage() {
    const t = document.title || '';
    if (SEARCH_TITLE.test(t)) return 'search';
    if (CHOOSE_TITLE.test(t)) {
      if (okButton()) return 'choose';
      if (buttonWithText('Add Course Sections')) return 'saved';
    }
    return null;
  }

  const startsWithSection = (text, label) => text.startsWith(`${label} - `) || text === label;

  // ---- the steps ----
  async function searchAndPick(item) {
    const input = [...document.querySelectorAll('input[data-automation-id=textInputBox]')].find((i) => /search/i.test(i.placeholder || ''));
    const button = document.querySelector('[data-automation-id=advancedSearchButton]');
    if (!input || !button) throw new Error("Couldn't find Workday's search box on this page.");
    const label = item.labels[0];
    // Results from an earlier search stay on screen until the new ones arrive, and a
    // box ticked on an old result is lost. Mark the old results and wait for new ones.
    const cards = () => [...document.querySelectorAll('[data-automation-id=compositeContainer]')];
    cards().forEach((c) => { c.dataset.srhOld = '1'; });
    const oldUrl = location.href;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, label);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    button.click();
    await waitFor(() => location.href !== oldUrl || cards().some((c) => !c.dataset.srhOld) || /0 item\(s\)/.test(document.body.innerText), 15000);
    await sleep(800);
    const matches = (c) => [...c.querySelectorAll('[data-automation-id=promptOption]')].some((o) => startsWithSection(o.textContent.trim(), label));
    // Prefer a fresh result; if Workday kept the same one on screen, use that.
    const card = (await waitFor(() => cards().find((c) => !c.dataset.srhOld && matches(c)), 6000)) || cards().find(matches);
    if (!card) return { ok: false, message: `${label} wasn't found in Workday's search for this term.` };
    const ticked = await waitFor(() => {
      const box = card.isConnected ? card.querySelector('input[type=checkbox]') : null;
      if (!box) return null;
      if (!box.checked) box.click();
      return box.checked && /\b1 selected\b/.test(document.body.innerText) ? box : null;
    }, 5000);
    if (!ticked) throw new Error(`Couldn't tick ${label} in Workday's results.`);
    await sleep(400);
    const add = buttonWithText('Add Sections');
    if (!add) throw new Error("Couldn't find Workday's Add Sections button.");
    add.click();
    return null; // continues on the next page
  }

  async function chooseAndSave(item) {
    await sleep(1200); // let the tables finish drawing
    const rows = [...document.querySelectorAll('tbody tr')].map((tr) => ({
      label: [...tr.querySelectorAll('td')].map((td) => td.innerText.trim()).find((t) => /^[A-Z][A-Z ]*\d+[A-Z]*-\w+ - /.test(t)) || '',
      box: tr.querySelector('input[type=checkbox]'),
    })).filter((r) => r.label && r.box);
    const missing = [];
    for (const label of item.labels) {
      const row = rows.find((r) => startsWithSection(r.label, label));
      if (!row) missing.push(label);
      else if (!row.box.checked) {
        row.box.click();
        await sleep(400);
      }
    }
    okButton().click();
    const outcome = await waitFor(() => {
      const errors = errorMessages();
      if (errors.length) return { errors };
      if (stage() === 'saved' || stage() === 'search') return { saved: true };
      return null;
    }, 20000);
    if (outcome && outcome.saved) {
      return { ok: true, message: missing.length ? `Added, but ${missing.join(', ')} wasn't offered with it.` : 'Added' };
    }
    const message = outcome ? outcome.errors.join(' ') : "Workday didn't answer in time.";
    // Back out of this class so the next one can be tried.
    const cancel = document.querySelector('[data-automation-id=wd-CommandButton_uic_cancelButton]');
    if (cancel) cancel.click();
    const discard = await waitFor(() => buttonWithText('Discard') || (stage() === 'search' ? 'gone' : null), 5000);
    if (discard && discard !== 'gone') discard.click();
    return { ok: false, message };
  }

  // Run the job from wherever Workday is now. Safe to call on every page change.
  async function run() {
    if (running) return;
    running = true;
    try {
      for (let guard = 0; guard < 200; guard++) {
        const job = await load();
        if (!job || job.state !== 'running') return;
        const item = job.items[job.index];
        if (!item) {
          job.state = 'done';
          await save(job);
          return;
        }
        const where = stage();
        if (where === 'search' && job.step !== 'picked') {
          const result = await searchAndPick(item);
          if (result) {
            job.results.push({ course: item.course, ...result });
            job.index += 1;
          } else job.step = 'picked';
          await save(job);
          if (!result) await waitFor(() => stage() === 'choose' || errorMessages().length, 20000);
          if (!result && stage() !== 'choose' && errorMessages().length) {
            job.results.push({ course: item.course, ok: false, message: errorMessages().join(' ') });
            job.index += 1;
            job.step = null;
            await save(job);
          }
        } else if (where === 'choose') {
          const result = await chooseAndSave(item);
          job.results.push({ course: item.course, ...result });
          job.index += 1;
          job.step = null;
          await save(job);
          if (result.ok && job.items[job.index]) {
            const again = await waitFor(() => buttonWithText('Add Course Sections') || (stage() === 'search' ? 'here' : null), 15000);
            if (again && again !== 'here') again.click();
          }
          await waitFor(() => stage() === 'search' || !job.items[job.index], 20000);
        } else if (where === 'saved' && job.items[job.index]) {
          job.step = null;
          await save(job);
          buttonWithText('Add Course Sections').click();
          await waitFor(() => stage() === 'search', 20000);
        } else {
          // Not on one of the two pages (the student navigated away): wait for them.
          if (job.step === 'picked' && where === 'search') job.step = null;
          await save(job);
          return;
        }
      }
    } catch (e) {
      const job = await load();
      if (job) {
        job.state = 'stopped';
        job.error = e.message;
        await save(job);
      }
    } finally {
      running = false;
    }
  }

  // items: [{ course: "PHYS 31", labels: ["PHYS 31-4", "PHYS 31-15"] }]
  async function start({ period, items }) {
    const job = { schedule: scheduleName(), period, items, index: 0, results: [], state: 'running', step: null, startedAt: Date.now() };
    await save(job);
    run();
  }

  async function stop() {
    const job = await load();
    if (job && job.state === 'running') {
      job.state = 'stopped';
      await save(job);
    }
  }

  async function dismiss() {
    await chrome.storage.local.remove(KEY);
    onChange(null);
  }

  root.SRH = Object.assign(root.SRH || {}, {
    saver: { useSchool, load, start, stop, dismiss, run, stage, scheduleName, setOnChange: (fn) => { onChange = fn; } },
  });
})(globalThis);
