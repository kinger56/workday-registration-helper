// Can this student take this course in this term? Uses the school's course data
// (prerequisites and units from its catalog, see src/data/) and what the student has
// taken, is taking or is registered for. Pure logic, no DOM.
//
// Grades are never known, so "a grade of C- or better in CSEN 11" only checks that
// CSEN 11 was taken. A course the data doesn't cover is never hidden.
(function (root) {
  'use strict';
  const R = typeof module !== 'undefined' && module.exports ? require('./requirements.js') : root.SRH;

  const YEARS = { 'first-year': 1, sophomore: 2, junior: 3, senior: 4 };
  const STANDING_NAME = { 2: 'sophomore', 3: 'junior', 4: 'senior' };
  const SEASONS = { winter: 1, spring: 2, summer: 3, fall: 4, autumn: 4 };

  // "Winter 2027 Quarter" -> 20271, so terms sort in time order. Unknown -> null.
  function periodRank(period) {
    const m = /(winter|spring|summer|fall|autumn)\D*(\d{4})/i.exec(String(period || ''));
    return m ? Number(m[2]) * 10 + SEASONS[m[1].toLowerCase()] : null;
  }

  // The academic year (starting each fall) a term or date belongs to: Fall 2026 and
  // Winter 2027 are both 2026.
  function academicYear(period) {
    const m = /(winter|spring|summer|fall|autumn)\D*(\d{4})/i.exec(String(period || ''));
    if (!m) return null;
    return SEASONS[m[1].toLowerCase()] === 4 ? Number(m[2]) : Number(m[2]) - 1;
  }

  function academicYearOfDate(now) {
    const d = new Date(now);
    return d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1; // September on
  }

  // The student's year (1-4) in the term being planned: a sophomore now is a junior next fall.
  function yearIn(period, year, now = Date.now()) {
    const current = YEARS[year];
    if (!current) return null;
    const target = academicYear(period);
    return target == null ? current : current + Math.max(0, target - academicYearOfDate(now));
  }

  function key(code) {
    const p = R.courseParts(code);
    return p ? `${p.subject} ${p.number}${p.suffix}` : String(code || '').trim().toUpperCase();
  }

  function lookup(data, code) {
    return data && data.courses ? data.courses[key(code)] || null : null;
  }

  // Units from the catalog, e.g. 4 for "CSEN 12". null if not known.
  function catalogUnits(data, code) {
    const c = lookup(data, code);
    return c && typeof c.u === 'number' ? c.u : null;
  }

  // taken: from takenFromSections ({ course, status, period }), including marked credit.
  // A prerequisite counts if it's done, credited, in progress now, or registered for
  // an earlier term than `period`.
  function hasFor(taken, code, period) {
    const target = periodRank(period);
    return taken.some((t) => {
      if (!R.sameCourse(t.course, code)) return false;
      if (t.status !== 'planned') return true;
      const when = periodRank(t.period);
      return target != null && when != null && when < target;
    });
  }

  //   state: "ok" (nothing stops it), "taken" (already taken or registered),
  //          "blocked" (a prerequisite or class standing is missing),
  //          "check" (the prerequisite needs a person to read it)
  //   reason: short text for the panel; permission: instructor permission is another way in
  //   unlikely: a "check" the student probably doesn't meet yet (planner leaves it for later)
  function checkCourse(code, { data, taken = [], period, year, now = Date.now() } = {}) {
    if (taken.some((t) => R.sameCourse(t.course, code))) {
      const t = taken.find((x) => R.sameCourse(x.course, code));
      const how = { done: 'Already taken', credit: 'You have credit', 'in-progress': 'Taking it now', planned: `Registered${t.period ? ` for ${t.period}` : ''}` };
      return { state: 'taken', reason: how[t.status] || 'Already taken' };
    }
    const c = lookup(data, code);
    if (!c || !c.p) {
      // Senior design and other 190s with nothing printed: a senior-year class.
      const parts = R.courseParts(code);
      const y = yearIn(period, year, now);
      if (parts && Number(parts.number) >= 190 && Number(parts.number) <= 199 && y != null && y < 4) {
        return { state: 'check', reason: 'Usually taken senior year', unlikely: true };
      }
      return { state: 'ok', reason: null };
    }
    if (!c.all && !c.standing) {
      // A prerequisite that needs reading. If it names courses and the student has none
      // of them, it's probably not for them yet (still shown, never hidden).
      const unlikely = !!(c.m && c.m.length && !c.m.some((g) => hasFor(taken, g, period)));
      return { state: 'check', reason: `Prerequisite: ${c.p}`, ...(unlikely ? { unlikely } : {}) };
    }

    const missing = [];
    for (const group of c.all || []) {
      if (!group.some((g) => hasFor(taken, g, period))) missing.push(group.join(' or '));
    }
    if (c.standing) {
      const y = yearIn(period, year, now);
      if (y == null) {
        if (!missing.length) return { state: 'check', reason: `Needs ${STANDING_NAME[c.standing]} standing (set your year in Preferences)` };
      } else if (y < c.standing) missing.push(`${STANDING_NAME[c.standing]} standing`);
    }
    if (!missing.length) return { state: 'ok', reason: null };
    return {
      state: 'blocked',
      reason: `Needs ${missing.join(' and ')}${c.perm ? ' (or instructor permission)' : ''}`,
      permission: !!c.perm,
    };
  }

  // Classes the student must have done to be taking what they're taking: MATH 12 means
  // MATH 11 is done (AP credit Workday doesn't show, for example). Only prerequisites with
  // one possible course count, followed down the chain. Returns extra taken entries.
  function impliedCredits(taken, data) {
    if (!data || !data.courses) return [];
    const have = new Set(taken.map((t) => key(t.course)));
    const out = [];
    const queue = taken.map((t) => key(t.course));
    while (queue.length) {
      const c = lookup(data, queue.shift());
      if (!c || !c.all) continue;
      for (const group of c.all) {
        if (group.length !== 1) continue;
        const pre = key(group[0]);
        if (have.has(pre)) continue;
        have.add(pre);
        out.push({ course: pre, status: 'credit', implied: true });
        queue.push(pre);
      }
    }
    return out;
  }

  const api = { YEARS, periodRank, academicYear, yearIn, catalogUnits, checkCourse, impliedCredits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
