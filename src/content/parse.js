// Reads Workday tables on the page into section objects.
// Read-only: it never clicks, types or submits anything (src/content/saver.js does that, only when asked).
(function (root) {
  'use strict';
  const SRH = root.SRH;

  function headerText(th) {
    return (th.innerText || th.textContent || '').split('\n')[0].trim();
  }

  // Workday uses one or two header rows. With two, a group header such as
  // "Sections" (colspan 7) sits above its own column names, and the columns
  // outside the group (Course, Units...) describe the whole course.
  // Returns [{ name, courseLevel }] in column order.
  function leafHeaders(table) {
    const rows = [...table.querySelectorAll('thead tr')];
    if (!rows.length) return [];
    if (rows.length === 1) return [...rows[0].children].map((th) => ({ name: headerText(th), courseLevel: false }));
    const second = [...rows[1].children].map(headerText);
    const out = [];
    let k = 0;
    for (const th of rows[0].children) {
      if (th.colSpan > 1) for (let i = 0; i < th.colSpan; i++) out.push({ name: second[k++] || '', courseLevel: false });
      else out.push({ name: headerText(th), courseLevel: true });
    }
    return out;
  }

  // The term ("Winter 2027 Quarter", "Fall 2026 Semester"...) that this table belongs to.
  // A value labelled "Academic Period" wins, because other text on the page can look
  // like a term too. For example, a saved schedule named "Winter 2027 quarter".
  // Otherwise use the last term heading before the table (View My Courses has one per term).
  function periodBefore(table) {
    let heading = null;
    let labelled = null;
    let afterLabel = false;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!(node.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
      const text = node.textContent.trim();
      if (!text) continue;
      if (/^(academic period|academic term|term)$/i.test(text)) {
        afterLabel = true;
        continue;
      }
      if (SRH.isPeriodLabel(text)) {
        if (afterLabel) labelled = SRH.normalizePeriod(text);
        else heading = SRH.normalizePeriod(text);
      }
      afterLabel = false;
    }
    return labelled || heading;
  }

  function savedScheduleName() {
    const text = document.body.innerText || '';
    const m = /Saved Schedule Name\s+(?:Saved Schedule Name\s+)?([^\n]+)/.exec(text);
    const name = m ? m[1].trim() : '';
    // On a pop-up the label can be followed by its buttons ("Cancel", "OK"), not a name.
    return name && !SRH.isButtonText(name) ? name : 'Saved schedule';
  }

  function isSectionColumn(name) {
    return ['section', 'course section', 'course section listing', 'section listing'].includes(name.toLowerCase());
  }

  // The page's name. Workday usually puts it in the tab title, but on a fresh load of a
  // task (e.g. SCU Find Course Sections) the title stays "Workday scu", so fall back to
  // the heading of the top dialog or page.
  function pageTitle() {
    const t = (document.title || '').trim();
    if (t && !/^Workday\b/i.test(t)) return t;
    const heads = [...document.querySelectorAll('[data-automation-id=pageHeaderTitleText]')]
      .filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean);
    return heads.length ? heads[heads.length - 1] : t;
  }

  // Returns what this page holds:
  //   { kind, planName, sections, unsupported, unreadable }
  function readPage(school) {
    const kind = SRH.pageKindFromTitle(pageTitle(), school);
    const sections = [];
    if (kind === 'other' || kind === 'planList' || kind === 'addSearch' || kind === 'addChoose') return { kind, sections };

    for (const table of document.querySelectorAll('table')) {
      const headers = leafHeaders(table);
      if (!headers.some((h) => isSectionColumn(h.name))) continue;
      const hasPeriodColumn = headers.some((h) => ['academic period', 'term', 'academic term'].includes(h.name.toLowerCase()));
      const period = hasPeriodColumn ? null : periodBefore(table);

      const carry = {}; // later rows of a course leave the course-level cells blank
      for (const tr of table.querySelectorAll('tbody tr')) {
        const cells = [...tr.children];
        if (cells.length !== headers.length) continue;
        const row = {};
        headers.forEach((h, i) => {
          if (!h.name) return;
          let value = (cells[i].innerText || '').trim();
          if (h.courseLevel) {
            if (value) carry[h.name] = value;
            else value = carry[h.name] || '';
          }
          row[h.name] = value;
        });
        const section = SRH.normalizeSection(row, { period, columns: school.columns });
        if (section) sections.push(section);
      }
    }

    // Rows that hold data (not Workday's "No items available." placeholder).
    const tableRows = [...document.querySelectorAll('table tbody tr')].filter((tr) => tr.children.length > 1).length;
    // A course search with no table at all usually shows cards, which leave out
    // seats and lecture/lab type.
    const unsupported = kind === 'catalog' && sections.length === 0 && tableRows === 0 &&
      /section details/i.test(document.body.innerText || '');
    // Rows are there but none became a class: Workday probably changed its layout.
    const unreadable = !unsupported && sections.length === 0 && tableRows > 0;

    return { kind, planName: kind === 'plan' ? savedScheduleName() : null, sections, unsupported, unreadable };
  }

  root.SRH = Object.assign(root.SRH || {}, { readPage, leafHeaders, pageTitle });
})(globalThis);
