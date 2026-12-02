// Reads Workday tables on the page into section objects.
// Read-only: it never clicks, types or submits anything.
(function (root) {
  'use strict';
  const SRH = root.SRH;
  const PERIOD = /^(Fall|Winter|Spring|Summer) \d{4} Quarter$/;

  function headerText(th) {
    return (th.innerText || th.textContent || '').split('\n')[0].trim();
  }

  // Workday uses one or two header rows. With two, a group header such as
  // "Sections" (colspan 7) sits above its own column names.
  function leafHeaders(table) {
    const rows = [...table.querySelectorAll('thead tr')];
    if (!rows.length) return [];
    if (rows.length === 1) return [...rows[0].children].map(headerText);
    const second = [...rows[1].children].map(headerText);
    const out = [];
    let k = 0;
    for (const th of rows[0].children) {
      if (th.colSpan > 1) for (let i = 0; i < th.colSpan; i++) out.push(second[k++] || '');
      else out.push(headerText(th));
    }
    return out;
  }

  // The period label ("Winter 2027 Quarter") that comes before this table on the page.
  function periodBefore(table) {
    let found = null;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING) {
        if (PERIOD.test(node.textContent.trim())) found = node.textContent.trim();
      } else break;
    }
    return found;
  }

  function pageKind() {
    const title = document.title || '';
    if (/Saved Schedule/i.test(title) && !/View My Saved Schedules/i.test(title)) return 'plan';
    if (/View My Courses/i.test(title)) return 'registered';
    if (/Find Course Sections/i.test(title)) return 'catalog';
    return 'other';
  }

  function savedScheduleName() {
    const text = document.body.innerText || '';
    const m = /Saved Schedule Name\s+(?:Saved Schedule Name\s+)?([^\n]+)/.exec(text);
    return m ? m[1].trim() : 'Saved schedule';
  }

  // Returns { kind, planName, sections } for the current page.
  function readPage() {
    const kind = pageKind();
    const sections = [];
    if (kind === 'other') return { kind, sections };

    for (const table of document.querySelectorAll('table')) {
      const headers = leafHeaders(table);
      if (!headers.some((h) => h === 'Section' || h === 'Course Section')) continue;
      const period = headers.includes('Academic Period') ? null : periodBefore(table);

      let carry = {}; // rows after the first in a course leave Course and Units blank
      for (const tr of table.querySelectorAll('tbody tr')) {
        const cells = [...tr.children];
        if (cells.length !== headers.length) continue;
        const row = {};
        headers.forEach((h, i) => {
          if (h) row[h] = (cells[i].innerText || '').trim();
        });
        for (const key of ['Course', 'Course Listing', 'Units']) {
          if (key in row) {
            if (row[key]) carry[key] = row[key];
            else row[key] = carry[key] || '';
          }
        }
        const section = SRH.normalizeSection(row, { period });
        if (section) sections.push(section);
      }
    }

    // Workday's standard "Find Course Sections" report shows cards with no seat
    // counts or lecture/lab type. Only the "SCU Find Course Sections" table has them.
    const unsupported = kind === 'catalog' && sections.length === 0 && !/^SCU /i.test(document.title);

    // A page we expect to read has table rows, but none became a section: most likely
    // Workday renamed a column or changed its layout. Say so instead of staying silent.
    const tableRows = document.querySelectorAll('table tbody tr').length;
    const unreadable = !unsupported && sections.length === 0 && tableRows > 0;

    return { kind, planName: kind === 'plan' ? savedScheduleName() : null, sections, unsupported, unreadable };
  }

  root.SRH = Object.assign(root.SRH || {}, { readPage, leafHeaders, pageKind });
})(globalThis);
