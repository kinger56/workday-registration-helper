// Per-school settings. Most Workday schools work with the general rules in
// src/lib/schedule.js; a school only needs an entry here for things that can't
// be guessed, like the name of its own course-search report.
//
// To add a school:
//   1. Find its Workday "tenant": the first part of the path after myworkday.com.
//      For https://wd5.myworkday.com/ucla/d/home.htmld the tenant is "ucla".
//   2. Copy the SCU entry, change the key to the tenant, and fill in what differs.
//   3. Add a test in test/schools.test.js with a row copied from that school's page
//      (with names and IDs removed).
(function (root) {
  'use strict';

  const SCHOOLS = {
    scu: {
      name: 'Santa Clara University',
      // SCU's own report shows seats, lecture/lab and Core tags. Workday's standard
      // "Find Course Sections" at SCU shows cards without them.
      catalogReports: ['SCU Find Course Sections'],
      // Extra column names, by field (see COLUMNS in src/lib/schedule.js). None needed.
      columns: {},
      // Extra page titles (text the browser tab title contains), by page type. None needed.
      pageTitles: {},
      // Direct links to Workday tasks, so saving to a saved schedule can open them itself.
      // (Workday task links differ by school; without them the panel asks the student to open the page.)
      links: {
        catalog: '/scu/d/task/1422$3915.htmld', // SCU Find Course Sections
        savedSchedules: '/scu/d/task/2998$45124.htmld', // View My Saved Schedules
      },
      // The Academic Level to search with in the course search form.
      academicLevel: 'Undergraduate',
    },
  };

  // Page titles that are the same at every Workday school (Workday's own task names).
  const PAGE_TITLES = {
    // The two pages of a saved schedule's "Add Course Sections" (see src/content/saver.js).
    addSearch: [/Find Course Sections for Saved Schedule/i],
    addChoose: [/Add Course Sections? to Saved Schedule/i],
    planList: [/View My Saved Schedules/i],
    plan: [/Saved Schedule/i],
    registered: [/View My Courses/i, /My Enrolled Courses/i, /View My Enrolled/i],
    catalog: [/Find Course Sections/i, /Course Section Search/i, /Search Course Sections/i, /Browse (Course )?Sections/i],
  };

  // "https://wd5.myworkday.com/ucla/d/home.htmld" -> "ucla"
  function tenantFromUrl(href) {
    try {
      const url = new URL(href);
      return url.pathname.split('/').filter(Boolean)[0] || null;
    } catch (e) {
      return null;
    }
  }

  // Settings for the school at this URL. Unknown schools get the general rules.
  function schoolFor(href) {
    const tenant = tenantFromUrl(href);
    const entry = (tenant && SCHOOLS[tenant]) || null;
    return {
      tenant: tenant || 'unknown',
      known: !!entry,
      name: entry ? entry.name : tenant || 'this school',
      catalogReports: (entry && entry.catalogReports) || [],
      columns: (entry && entry.columns) || {},
      pageTitles: (entry && entry.pageTitles) || {},
      links: (entry && entry.links) || {},
      academicLevel: (entry && entry.academicLevel) || null,
    };
  }

  // Which kind of registration page a browser tab title belongs to:
  //   planList (list of saved schedules), plan (one saved schedule),
  //   registered (my courses), catalog (course search), addSearch / addChoose (adding
  //   sections to a saved schedule), or other.
  function pageKindFromTitle(title, school) {
    const t = String(title || '');
    const extra = (school && school.pageTitles) || {};
    const has = (kind) =>
      PAGE_TITLES[kind].some((re) => re.test(t)) || (extra[kind] || []).some((s) => t.includes(s));
    if (has('addSearch')) return 'addSearch';
    if (has('addChoose')) return 'addChoose';
    if (has('planList')) return 'planList';
    if ((school && school.catalogReports || []).some((r) => t.includes(r))) return 'catalog';
    if (has('plan')) return 'plan';
    if (has('registered')) return 'registered';
    if (has('catalog')) return 'catalog';
    return 'other';
  }

  // Text that is only Workday button labels, e.g. "CancelOK" or "Cancel OK".
  function isButtonText(text) {
    return /^(?:cancel|ok|submit|save|done|close)+$/i.test(String(text || '').replace(/[\s|·]+/g, ''));
  }

  const api = { SCHOOLS, tenantFromUrl, schoolFor, pageKindFromTitle, isButtonText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
