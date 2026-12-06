// Puts the classes from the new schedule into a Workday saved schedule, using Workday's
// own pages and the same clicks a student would make. Two ways in:
//
// Into an existing saved schedule (its Actions -> Add Course Sections):
//   search  "Find Course Sections for Saved Schedule": search a section, tick it, Add Sections
//   choose  "Add Course Sections to Saved Schedule": tick the lab or other parts, OK
//   saved   Workday saved it: "Add Course Sections" leads back to search for the next class
//
// Into a new saved schedule (from the course search, e.g. SCU Find Course Sections):
//   catalog  search the first section and open it
//   section  "View Course Section": Add to Saved Schedule
//   form     "Add Course Section to Saved Schedule": Saved Schedule -> Create ...
//   create   "Create Student Registration Saved Schedule": type the name, OK
//   form     the new schedule is selected: Choose Times
//   then choose / saved / search as above for every class.
//
// When the right page isn't open, the job opens it itself (school links in src/schools.js):
//   catalogForm  the course search's opening form: fills in the term and level, OK
//   planList     View My Saved Schedules: the chosen schedule's Actions -> Add Course Sections
//
// Two more kinds of job:
//   scan   look up classes in the course search (search each one; main.js records the
//          sections as the results appear). Reads only.
//   next   a queue of saved schedules to create one after another ("Save all 3").
//
// Workday's answer to each class is kept for the panel. Errors (a time clash, already
// enrolled) stop that class: it is cancelled and the next one tried. Alerts (for example
// "not eligible") don't stop it; they are shown as notes.
// It only runs after the student clicks the button in the panel, only on these pages,
// and never clicks Register or Start Registration.
// The job is kept in chrome.storage.local so it continues if Workday reloads the page.
(function (root) {
  'use strict';
  let KEY = 'srh:job';
  let running = false;
  let onChange = () => {};
  let onScanPage = async () => []; // main.js: read and keep the sections on this page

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

  let defaultListUrl = null; // View My Saved Schedules, for jobs saved before listUrl existed
  function useSchool(tenant, links = {}) {
    KEY = `srh:job:${tenant}`;
    if (links.savedSchedules) defaultListUrl = location.origin + links.savedSchedules;
  }

  // After the extension is reloaded, this copy in an open tab can't reach storage any more
  // ("Extension context invalidated"). Then there's no job: reads give null, writes do
  // nothing, and the run loop ends quietly. The new copy picks the job up after a page load.
  const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } };
  const gone = (e) => !alive() || /context invalidated/i.test(String(e && e.message));

  async function load() {
    if (!alive()) return null;
    try {
      return (await chrome.storage.local.get(KEY))[KEY] || null;
    } catch (e) {
      if (gone(e)) return null;
      throw e;
    }
  }

  // Each start/resume gets a run id. A run that was stopped (or replaced) mustn't write
  // its old state back over the stop, so its saves are refused and it ends.
  class Superseded extends Error {}
  const newRunId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  async function save(job, { force = false } = {}) {
    if (!force) {
      const current = await load();
      if (!current || current.runId !== job.runId || current.state !== 'running') throw new Superseded();
    }
    if (!alive()) throw new Superseded(); // ends the run loop quietly
    try {
      await chrome.storage.local.set({ [KEY]: job });
    } catch (e) {
      if (gone(e)) throw new Superseded();
      throw e;
    }
    onChange(job);
  }

  // ---- reading Workday's pages ----
  const SEARCH_TITLE = /Find Course Sections for Saved Schedule/i;
  const FORM_TITLE = /Add Course Sections? to Saved Schedule/i;
  const CREATE_TITLE = /Create Student Registration Saved Schedule/i;
  const SECTION_TITLE = /View Course Section/i;
  const STUCK_MS = 45000; // no progress for this long: stop and tell the student
  const CREATE_OPTION = 'Create Student Registration Saved Schedule';

  // Workday's pop-ups are position: fixed, so offsetParent can't tell if something shows.
  const visible = (el) => !!el && el.getClientRects().length > 0;

  function buttonWithText(text) {
    return [...document.querySelectorAll('button, [role=button]')].find((b) => (b.innerText || '').trim() === text && visible(b)) || null;
  }

  function okButton() {
    return [...document.querySelectorAll('[data-automation-id=wd-CommandButton_uic_okButton]')].filter(visible).pop() || null;
  }

  // Workday's messages after OK: [{ kind: "error" | "alert", text }]
  function messages() {
    const out = [];
    const seen = new Set();
    for (const field of document.querySelectorAll('[data-automation-id=errorWidgetMessageFieldCanvas]')) {
      const kind = /^\s*error/i.test(field.innerText) ? 'error' : 'alert';
      const box = field.parentElement;
      const msg = box && box.querySelector('[data-automation-id=errorWidgetMessageCanvas]');
      const text = msg ? msg.innerText.trim() : '';
      if (text && !seen.has(text)) {
        seen.add(text);
        out.push({ kind, text });
      }
    }
    // Some versions show the message without a field label: treat it as an error.
    for (const msg of document.querySelectorAll('[data-automation-id=errorWidgetMessageCanvas]')) {
      const text = msg.innerText.trim();
      if (text && !seen.has(text)) {
        seen.add(text);
        out.push({ kind: 'error', text });
      }
    }
    return out;
  }
  const errors = () => messages().filter((m) => m.kind === 'error');

  function pageText() {
    return (document.body.innerText || '').split('\n').map((l) => l.trim()).filter(Boolean);
  }

  // The saved schedule this page adds to, e.g. "Test".
  function scheduleName() {
    const lines = pageText();
    const i = lines.indexOf('Saved Schedule');
    if (i < 0) return null;
    return lines.slice(i + 1).find((l) => l !== 'Saved Schedule') || null;
  }

  function searchBox() {
    return [...document.querySelectorAll('input[data-automation-id=textInputBox]')].find((i) => /search/i.test(i.placeholder || '') && visible(i)) || null;
  }

  // Which step of the flow this page is. Workday's dialogs stack, so the tab title is
  // the top dialog's.
  function stage() {
    const t = SRH.pageTitle ? SRH.pageTitle() : document.title || '';
    if (SEARCH_TITLE.test(t)) return 'search';
    if (/View My Saved Schedules/i.test(t)) return 'planList';
    if (CREATE_TITLE.test(t)) return 'create';
    if (FORM_TITLE.test(t)) {
      if (buttonWithText('Add Course Sections')) return 'saved';
      if (buttonWithText('Choose Times')) return 'form';
      if (okButton()) return 'choose';
      return null;
    }
    if (SECTION_TITLE.test(t) && buttonWithText('Add to Saved Schedule')) return 'section';
    if (/Find Course Sections|Course Section Search|Search Course Sections/i.test(t)) {
      if (searchBox()) return 'catalog';
      if (okButton() && inputForLabel('Academic Periods')) return 'catalogForm';
    }
    return null;
  }

  function pressEnter(input) {
    for (const type of ['keydown', 'keypress', 'keyup']) {
      input.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    }
  }

  // A Workday search-and-pick box: type, press Enter, pick the option that matches.
  async function pickInPrompt(input, text, matches) {
    input.click();
    typeInto(input, text);
    pressEnter(input);
    const option = await waitFor(() => [...document.querySelectorAll('[data-automation-id=promptOption]')]
      .find((o) => visible(o) && matches(o.textContent.trim())), 10000);
    if (!option) return false;
    option.click();
    await sleep(800);
    // Close the list so it doesn't cover the next field.
    document.body.click();
    await sleep(300);
    return true;
  }

  // The course search's opening form: the term being planned, and the academic level.
  // What is already chosen in a form field: the text of its selected items only, not the
  // rest of the page (which can mention the same quarter elsewhere).
  function chosenIn(labelText) {
    const input = inputForLabel(labelText);
    let box = input;
    for (let i = 0; i < 6 && box; i++) {
      box = box.parentElement;
      const picked = box && box.querySelectorAll('[data-automation-id^=selectedItem], [data-automation-id=selectedItemList] [data-automation-id=promptOption]');
      if (picked && picked.length) return [...picked].map((e) => e.textContent.trim()).join('\n');
    }
    return '';
  }

  async function fillCatalogForm(job) {
    const period = await waitFor(() => inputForLabel('Academic Periods'), 10000);
    if (!period) throw new Error('Couldn\u2019t find the Academic Periods box in Workday\u2019s course search.');
    // Picking an option that's already chosen would untick it, so check the field first.
    if (!chosenIn('Academic Periods').includes(job.period)) {
      if (!(await pickInPrompt(period, job.period, (t) => t.startsWith(`${job.period} (`) || t === job.period))) {
        throw new Error(`Couldn't choose ${job.period} in Workday's course search.`);
      }
    }
    if (job.level) {
      const level = inputForLabel('Academic Level');
      if (level && !chosenIn('Academic Level').split('\n').includes(job.level)) {
        await pickInPrompt(level, job.level, (t) => t === job.level);
      }
    }
    okButton().click();
    const outcome = await waitFor(() => (stage() === 'catalog' ? 'ok' : errors().length ? 'error' : null), 20000);
    if (outcome !== 'ok') {
      throw new Error(`Workday's course search didn't accept the term (${errors().map((e) => e.text).join(' ') || 'no answer'}). Choose ${job.period} and ${job.level || 'your level'} there, click OK, then click Continue here.`);
    }
  }

  // View My Saved Schedules: open Add Course Sections for the schedule named job.target.
  async function openAddFromList(job) {
    await sleep(1000);
    const row = await waitFor(() => [...document.querySelectorAll('table tbody tr')]
      .find((tr) => [...tr.querySelectorAll('td')].some((td) => td.innerText.trim() === job.target) && visible(tr)), 10000);
    if (!row) throw new Error(`Couldn't find the saved schedule "${job.target}" in View My Saved Schedules.`);
    const actionsButton = [...row.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Actions');
    if (!actionsButton) throw new Error(`Couldn't find the Actions button for "${job.target}".`);
    actionsButton.click();
    const option = await waitFor(() => [...document.querySelectorAll('[data-automation-id=dropdown-option], [role=option], [role=menuitem]')]
      .find((o) => visible(o) && o.textContent.trim() === 'Add Course Sections'), 10000);
    if (!option) throw new Error('Workday didn\u2019t offer Add Course Sections for that saved schedule.');
    option.click();
    await waitFor(() => stage() === 'search', 20000);
  }

  const startsWithSection = (text, label) => text.startsWith(`${label} - `) || text === label;

  function typeInto(input, value) {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Search Workday's faceted search for a section and wait for fresh results.
  async function search(label, findResult) {
    const input = searchBox();
    const button = document.querySelector('[data-automation-id=advancedSearchButton]');
    if (!input || !button) throw new Error("Couldn't find Workday's search box on this page.");
    const marked = [...document.querySelectorAll('[data-automation-id=compositeContainer], table tbody tr')];
    marked.forEach((el) => { el.dataset.srhOld = '1'; });
    const oldUrl = location.href;
    typeInto(input, label);
    input.blur();
    button.click();
    await waitFor(() => location.href !== oldUrl || /0 item\(s\)/.test(document.body.innerText) ||
      [...document.querySelectorAll('[data-automation-id=compositeContainer], table tbody tr')].some((el) => !el.dataset.srhOld), 15000);
    await sleep(800);
    // Prefer a fresh result; if Workday kept the same one on screen, use that.
    return (await waitFor(() => findResult(true), 6000)) || findResult(false);
  }

  // The input next to a form label, e.g. "Saved Schedule Name".
  function inputForLabel(text) {
    const label = [...document.querySelectorAll('label, [data-automation-id=formLabel]')].find((l) => l.textContent.trim() === text && visible(l));
    let p = label;
    for (let i = 0; i < 6 && p; i++) {
      p = p.parentElement;
      const input = p && [...p.querySelectorAll('input')].find(visible);
      if (input) return input;
    }
    return null;
  }

  // ---- the steps ----

  // Existing saved schedule: search, tick, Add Sections.
  async function searchAndPick(item) {
    const label = item.labels[0];
    const matches = (c) => [...c.querySelectorAll('[data-automation-id=promptOption]')].some((o) => startsWithSection(o.textContent.trim(), label));
    const card = await search(label, (freshOnly) =>
      [...document.querySelectorAll('[data-automation-id=compositeContainer]')].find((c) => (!freshOnly || !c.dataset.srhOld) && matches(c)));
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

  // New saved schedule: find the first section in the course search and open it.
  async function openFromCatalog(item) {
    const label = item.labels[0];
    const link = await search(label, (freshOnly) => [...document.querySelectorAll('table tbody tr')]
      .filter((tr) => !freshOnly || !tr.dataset.srhOld)
      .map((tr) => [...tr.querySelectorAll('[data-automation-id=promptOption], a, [role=link]')].find((e) => startsWithSection(e.textContent.trim(), label)))
      .find(Boolean));
    if (!link) return { ok: false, message: `${label} wasn't found in this course search. Check it's showing the right term.` };
    link.click();
    return null;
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
    // Saved shows the saved schedule with "Add Course Sections"; errors keep the form open.
    const outcome = await waitFor(() => {
      if (stage() === 'saved' || stage() === 'search') return { saved: true };
      const errs = errors();
      return errs.length && okButton() ? { errors: errs } : null;
    }, 25000);
    const alerts = messages().filter((m) => m.kind === 'alert').map((m) => m.text);
    if (outcome && outcome.saved) {
      const notes = [];
      if (missing.length) notes.push(`${missing.join(', ')} wasn't offered with it`);
      if (alerts.length) notes.push(`Workday says: ${alerts.join(' ')}`);
      return { ok: true, message: notes.length ? `Added. ${notes.join('. ')}.` : 'Added' };
    }
    let message = outcome ? outcome.errors.map((e) => e.text).join(' ') : "Workday didn't answer in time.";
    if (/already enrolled/i.test(message)) message = `You're already enrolled in ${item.course}, so Workday won't put another section of it in a saved schedule.`;
    // Back out of this class so the next one can be tried.
    const cancel = [...document.querySelectorAll('[data-automation-id=wd-CommandButton_uic_cancelButton]')].filter(visible).pop();
    if (cancel) cancel.click();
    const discard = await waitFor(() => buttonWithText('Discard') || (stage() === 'search' ? 'gone' : null), 5000);
    if (discard && discard !== 'gone') discard.click();
    return { ok: false, message };
  }

  async function record(job, item, result) {
    job.results.push({ course: item.course, ...result });
    job.index += 1;
    job.step = null;
    await save(job);
  }

  // Run the job from wherever Workday is now. Safe to call on every page change.
  async function run() {
    if (running) return;
    running = true;
    try {
      for (let guard = 0; guard < 300; guard++) {
        const job = await load();
        if (!job || job.state !== 'running') return;
        // Workday draws its pages in steps; give the next one a moment to appear.
        const where = stage() || (await waitFor(() => stage(), 8000));

        if (job.kind === 'scan') {
          if (where === 'catalogForm') { await fillCatalogForm(job); continue; }
          if (where !== 'catalog') {
            // On another Workday page (the saved schedules list, say): go back to the course
            // search. On a page still loading, wait for it.
            if (where && job.url) location.href = job.url;
            return;
          }
          const code = job.items[job.index];
          if (!code) {
            job.state = 'done';
            await save(job);
            return;
          }
          // Wait for this class's own results (or Workday's "No items"), then keep them.
          const shown = await search(code, (fresh) => {
            const rows = [...document.querySelectorAll('table tbody tr')].filter((r) => visible(r) && !(fresh && r.dataset.srhOld));
            return rows.some((r) => {
              const first = ((r.children[0] && r.children[0].innerText) || '').trim();
              return first.startsWith(`${code}-`) || /^No items/i.test(first);
            }) || null;
          });
          await sleep(500);
          const found = shown ? (await onScanPage()).filter((x) => x.course === code).length : 0;
          job.index += 1;
          job.results.push({ course: code, ok: !!shown, found });
          await save(job);
          continue;
        }

        if (!job.listUrl && defaultListUrl) job.listUrl = defaultListUrl;
        const item = job.items[job.index];
        if (!item) {
          // Next saved schedule in the queue, if any.
          if (job.next && job.next.length) {
            const [nextOne, ...rest] = job.next;
            const fresh = {
              ...job, ...nextOne, next: rest, index: 0, results: [], step: null, created: false, target: null, waitSig: null, schedule: nextOne.createName,
              create: { name: nextOne.createName }, done: (job.done || []).concat({ schedule: job.schedule, results: job.results }),
            };
            delete fresh.createName;
            await save(fresh);
            if (job.url) location.href = job.url;
            return;
          }
          job.state = 'done';
          await save(job);
          return;
        }
        const creating = job.create && !job.created;

        if (where === 'catalogForm' && creating) {
          await fillCatalogForm(job);
        } else if (where === 'planList' && !creating && job.target) {
          await openAddFromList(job);
        } else if (where === 'catalog' && creating && job.step !== 'opened') {
          const result = await openFromCatalog(item);
          if (result) {
            // Can't create the schedule without its first class: stop and say why.
            job.state = 'stopped';
            job.error = result.message;
            await save(job);
            return;
          }
          job.step = 'opened';
          await save(job);
          await waitFor(() => stage() === 'section', 15000);
        } else if (where === 'section' && creating) {
          buttonWithText('Add to Saved Schedule').click();
          await waitFor(() => stage() === 'form', 15000);
        } else if (where === 'form' && creating) {
          const field = await waitFor(() => inputForLabel('Saved Schedule'), 10000);
          if (!field) throw new Error("Couldn't find the Saved Schedule box on Workday's form.");
          field.click();
          field.focus();
          const option = await waitFor(() => [...document.querySelectorAll('[data-automation-id=promptOption]')].find((o) => o.textContent.trim() === CREATE_OPTION && visible(o)), 10000);
          if (!option) throw new Error(`Workday didn't offer "${CREATE_OPTION}".`);
          option.click();
          await waitFor(() => stage() === 'create', 15000);
        } else if (where === 'create' && creating) {
          const name = await waitFor(() => inputForLabel('Saved Schedule Name'), 10000);
          if (!name) throw new Error("Couldn't find the name box for the new saved schedule.");
          typeInto(name, job.create.name);
          name.blur();
          await sleep(600);
          okButton().click();
          const back = await waitFor(() => (stage() === 'form' ? 'form' : errors().length ? 'error' : null), 15000);
          if (back !== 'form') throw new Error(errors().map((e) => e.text).join(' ') || "Workday didn't create the saved schedule.");
          job.created = true;
          job.schedule = job.create.name;
          await save(job);
        } else if (where === 'form' && !creating) {
          buttonWithText('Choose Times').click();
          await waitFor(() => stage() === 'choose', 15000);
        } else if (where === 'search' && !creating && job.step !== 'picked' && job.target && job.index === 0 && job.results.length === 0 && scheduleName() !== job.target) {
          throw new Error(`This page adds to "${scheduleName()}", not "${job.target}". Open "${job.target}" instead, or start again.`);
        } else if (where === 'search' && !creating && job.step !== 'picked') {
          const result = await searchAndPick(item);
          if (result) await record(job, item, result);
          else {
            job.step = 'picked';
            await save(job);
            await waitFor(() => stage() === 'choose' || errors().length, 20000);
            if (stage() !== 'choose' && errors().length) await record(job, item, { ok: false, message: errors().map((e) => e.text).join(' ') });
          }
        } else if (where === 'choose') {
          const result = await chooseAndSave(item);
          await record(job, item, result);
          if (!job.items[job.index]) continue; // finished
          // Saved: Add Course Sections leads back to the search for the next class. Not
          // saved (first class of a new schedule refused): the schedule exists, so carry on
          // from the saved schedule if Workday shows it, else stop.
          const again = await waitFor(() => buttonWithText('Add Course Sections') || (stage() === 'search' ? 'here' : null), 15000);
          if (again && again !== 'here') again.click();
          else if (!again && job.listUrl) {
            // Workday went back to the section's page: carry on from the saved schedules list.
            job.target = job.schedule;
            await save(job);
            location.href = job.listUrl;
            return;
          } else if (!again) {
            job.state = 'stopped';
            job.error = `Open "${job.schedule}" in View My Saved Schedules and choose Actions → Add Course Sections, then click Continue in this panel.`;
            await save(job);
            return;
          }
          await waitFor(() => stage() === 'search', 20000);
        } else if (where === 'saved') {
          buttonWithText('Add Course Sections').click();
          await waitFor(() => stage() === 'search', 20000);
        } else {
          // Not on a page of the flow (the student went elsewhere): wait for them.
          if (job.step === 'picked' && where === 'search') {
            job.step = null;
            await save(job);
            continue;
          }
          // A new schedule that already has its first class, but Workday is showing some
          // other page: add the rest from the saved schedules list.
          if (job.created && job.listUrl && where && where !== 'planList' && !location.href.startsWith(job.listUrl)) {
            job.target = job.schedule;
            await save(job);
            location.href = job.listUrl;
            return;
          }
          // Stuck: the same place with no progress for a while. Stop and say so, rather
          // than waiting forever.
          const sig = `${job.index}|${job.step}|${!!job.created}|${where}|${location.pathname}`;
          if (job.waitSig !== sig) {
            job.waitSig = sig;
            job.waitSince = Date.now();
            await save(job);
          } else if (Date.now() - job.waitSince > STUCK_MS) {
            job.state = 'stopped';
            job.error = `I got stuck on this Workday page${item ? ` while adding ${item.labels.join(' + ')}` : ''}. Close any Workday pop-up, then click Continue to try again.`;
            await save(job);
          }
          return;
        }
      }
    } catch (e) {
      if (e instanceof Superseded || gone(e)) return; // stopped from the panel (maybe in another tab), or the extension was reloaded
      const job = await load();
      if (job && job.state === 'running') {
        job.state = 'stopped';
        job.error = e.message;
        await save(job);
      }
    } finally {
      running = false;
    }
  }

  // items: [{ course: "PHYS 31", labels: ["PHYS 31-4", "PHYS 31-15"] }]
  // createName: make a new saved schedule with this name (from the course search page).
  // target: the name of an existing saved schedule to add to.
  // url: a Workday page to open first when the student isn't on the right one.
  // level: the Academic Level for the course search form.
  // next: more saved schedules to create afterwards, [{ createName, items }].
  // listUrl: View My Saved Schedules, to add the rest of a new schedule's classes from.
  async function start({ period, items, createName, target, url, level, next, listUrl }) {
    const job = {
      schedule: createName || target || scheduleName(), period, items, index: 0, results: [], state: 'running', step: null, startedAt: Date.now(), runId: newRunId(),
      target: target || null, level: level || null, url: url || null, next: next || [], listUrl: listUrl || null,
      ...(createName ? { create: { name: createName }, created: false } : {}),
    };
    await save(job, { force: true });
    const ready = createName ? ['catalog', 'catalogForm'] : ['planList', 'search'];
    if (url && !ready.includes(stage())) location.href = url;
    else run().catch(() => {});
  }

  // Look up classes in the course search: codes like ["CSEN 11", "CSEN 11L"].
  async function scan({ period, codes, url, level }) {
    const job = { kind: 'scan', period, items: codes, index: 0, results: [], state: 'running', level: level || null, url: url || null, startedAt: Date.now(), runId: newRunId() };
    await save(job, { force: true });
    if (url && !['catalog', 'catalogForm'].includes(stage())) location.href = url;
    else run().catch(() => {});
  }

  // Carry on after a stop, from the class it stopped at.
  async function resume() {
    const job = await load();
    if (job && job.state === 'stopped' && job.items[job.index]) {
      job.state = 'running';
      job.error = null;
      job.step = null;
      job.runId = newRunId();
      job.waitSig = null;
      await save(job, { force: true });
      run().catch(() => {});
    }
  }

  async function stop() {
    const job = await load();
    if (job && job.state === 'running') {
      job.state = 'stopped';
      job.runId = null;
      await save(job, { force: true });
    }
  }

  async function dismiss() {
    await chrome.storage.local.remove(KEY);
    onChange(null);
  }

  root.SRH = Object.assign(root.SRH || {}, {
    saver: { useSchool, load, start, scan, resume, stop, dismiss, run, stage, scheduleName, setOnChange: (fn) => { onChange = fn; }, setOnScanPage: (fn) => { onScanPage = fn; } },
  });
})(globalThis);
