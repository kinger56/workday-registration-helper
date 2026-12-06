// Builds whole schedules for a quarter from what the student's major still needs.
// Pure logic, no DOM.
//
//   1. needSlots: the unmet major requirements, in the order the major lists them, each
//      with the courses that would fill it (e.g. "PHYS 31, 32, 33" -> PHYS 32 next).
//   2. bundles: for each course the student can take (prerequisites met, not taken) and
//      that is offered this quarter, the ways to take it: one open section per format,
//      plus its corequisites (CSEN 12 -> CSEN 12L), with nothing overlapping.
//   3. buildSchedules: a beam search that adds bundles in priority order without clashes,
//      up to the units goal, then picks the 3 best schedules that differ from each other.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const S = node ? require('./schedule.js') : root.SRH;
  const R = node ? require('./requirements.js') : root.SRH;
  const E = node ? require('./eligibility.js') : root.SRH;

  const key = (code) => {
    const p = R.courseParts(code);
    return p ? `${p.subject} ${p.number}${p.suffix}` : String(code || '');
  };

  // Unmet requirements as slots: { label, need, courses, order }. Ranges ("3 upper-division
  // CSEN electives") use the courses offered this quarter that fall in the range.
  function needSlots(evaluation, offered) {
    if (!evaluation) return [];
    const slots = [];
    evaluation.requirements.forEach((r, order) => {
      if (r.state !== 'missing') return;
      if (r.need) {
        const courses = [];
        for (const spec of r.remainingSpecs) {
          if (typeof spec === 'string') courses.push(spec);
          else if (Array.isArray(spec)) courses.push(...spec.filter((x) => typeof x === 'string'));
          else courses.push(...offered.filter((c) => R.specMatches(spec, c)));
        }
        const need = r.need - r.matched.length;
        if (need > 0 && courses.length) slots.push({ id: r.id, label: r.label, need, courses: [...new Set(courses.map(key))], order });
      } else {
        // "all" lists: each missing course is its own slot, in list order.
        r.remainingSpecs.forEach((spec, i) => {
          const courses = (Array.isArray(spec) ? spec : [spec]).filter((x) => typeof x === 'string').map(key);
          if (courses.length) slots.push({ id: `${r.id}:${i}`, label: r.label, need: 1, courses, order: order + i / 100 });
        });
      }
    });
    return slots.sort((a, b) => a.order - b.order);
  }

  function unitsOf(sections, data, course) {
    const u = Math.max(0, ...sections.filter((s) => s.course === course).map((s) => parseFloat(s.units) || 0));
    return u || E.catalogUnits(data, course) || 0;
  }

  // Ways to take `course` this quarter, with its corequisites: [{ sections, units, courses }].
  function bundleOptions(course, { known, term, data, prefs, limit = 4 }) {
    const lookup = data && data.courses ? data.courses[key(course)] : null;
    const group = [course, ...((lookup && lookup.co) || []).map(key)];
    let combos = [[]];
    for (const c of group) {
      const secs = known.filter((s) => s.period === term && key(s.course) === c);
      if (!secs.length) return { options: [], missing: c };
      const formats = [...new Set(secs.map((s) => s.format))];
      const opts = S.findCourseOptions({ course: secs[0].course, period: term, formats, known, fixed: [], limit: 6, prefs })
        .filter((o) => !o.waitlist && !(o.prefIssues && o.prefIssues.length));
      const next = [];
      for (const combo of combos) {
        for (const o of opts) {
          if (combo.some((x) => o.sections.some((y) => S.sectionsConflict(x, y)))) continue;
          next.push(combo.concat(o.sections));
        }
      }
      combos = next;
      if (!combos.length) return { options: [], missing: null };
    }
    const units = group.reduce((sum, c) => sum + unitsOf(known.filter((s) => s.period === term), data, c), 0);
    const seats = (secs) => Math.min(...secs.map((s) => (typeof s.seatsLeft === 'number' ? s.seatsLeft : 20)));
    return {
      options: combos
        .sort((a, b) => seats(b) - seats(a))
        .slice(0, limit)
        .map((sections) => ({ sections, units, courses: group })),
      missing: null,
    };
  }

  // Days a schedule meets on: fewer is more compact.
  function daysUsed(sections) {
    return new Set(sections.flatMap((s) => (s.meetings || []).flatMap((m) => m.days))).size;
  }

  function overlaps(a, b) {
    return a.some((x) => b.some((y) => S.sectionsConflict(x, y)));
  }

  //   evaluation: the major's progress (evaluateProgram)
  //   taken:      takenFromSections, for prerequisites and "already taken"
  //   known:      every section seen; only `term`'s are used
  //   fixed:      sections already registered this quarter (kept, and counted)
  //   extras:     courses to use after the major's (e.g. Core-tagged ones seen), lowest priority
  //   wanted:     the student's own list of classes (see suggestCourses). When given, only
  //               these are scheduled, in this order of priority, and extras are ignored.
  // Returns { schedules: [{ sections, courses, units, reasons, missing }], notOffered, blocked }.
  function buildSchedules({ evaluation, taken = [], known, term, data, prefs = {}, year, fixed = [], extras = [], wanted = null, count = 3, now }) {
    let goal = prefs.units || 16;
    const offered = [...new Set(known.filter((s) => s.period === term).map((s) => key(s.course)))];
    const slots = wanted
      ? wanted.map((c, order) => ({ id: `want:${key(c)}`, label: labelFor(c, evaluation, data), need: 1, courses: [key(c)], order }))
      : needSlots(evaluation, offered);
    if (wanted) extras = [];
    const notOffered = [];
    const blocked = [];
    const fixedUnits = [...new Set(fixed.map((s) => s.course))].reduce((sum, c) => sum + unitsOf(fixed, data, c), 0);
    const fixedCourses = new Set(fixed.map((s) => key(s.course)));

    // Candidate bundles in priority order.
    const candidates = [];
    const seen = new Set();
    const consider = (course, slot, priority) => {
      const c = key(course);
      if (seen.has(`${slot.id}|${c}`) || fixedCourses.has(c)) return;
      seen.add(`${slot.id}|${c}`);
      const check = E.checkCourse(c, { data, taken, period: term, year, now });
      if (check.state === 'taken') return;
      // A class the student chose is kept unless it surely can't be taken.
      if (check.state === 'blocked' || (check.unlikely && !wanted)) { blocked.push({ course: c, reason: check.reason }); return; }
      const { options, missing } = bundleOptions(c, { known, term, data, prefs });
      if (!options.length) {
        if (missing) notOffered.push({ course: c, missing });
        return;
      }
      candidates.push({ slot: slot.id, label: slot.label, priority, options, check });
    };
    slots.forEach((slot, i) => slot.courses.forEach((c) => consider(c, slot, i)));
    extras.forEach((x, i) => consider(x.course, { id: `extra:${x.course}`, label: x.label, need: 1 }, slots.length + i));
    const slotNeed = new Map(slots.map((s) => [s.id, s.need]));
    // The student's own list can go over the units goal: they chose it.
    if (wanted) goal = Math.max(goal, fixedUnits + candidates.reduce((n, c) => n + c.options[0].units, 0));

    // Beam search: each state is { picks: [candidate index + option], sections, units, used: Map(slot -> n), courses }.
    const BEAM = 80;
    let beam = [{ sections: fixed.slice(), units: fixedUnits, picks: [], used: new Map(), courses: new Set(fixedCourses), score: 0 }];
    candidates.forEach((cand, ci) => {
      const next = [];
      for (const st of beam) {
        next.push(st); // skip this candidate
        const n = st.used.get(cand.slot) || 0;
        if (n >= (slotNeed.get(cand.slot) || 1)) continue;
        if (cand.options[0].courses.some((c) => st.courses.has(c))) continue;
        for (const opt of cand.options) {
          if (st.units + opt.units > goal) break;
          if (overlaps(opt.sections, st.sections)) continue;
          const used = new Map(st.used);
          used.set(cand.slot, n + 1);
          next.push({
            sections: st.sections.concat(opt.sections),
            units: st.units + opt.units,
            picks: st.picks.concat({ ci, option: opt }),
            used,
            courses: new Set([...st.courses, ...opt.courses]),
            // Earlier requirements weigh more; each class is worth more than any timing detail.
            score: st.score + 100 + Math.max(0, 60 - cand.priority * 3) + opt.units,
          });
        }
      }
      next.sort((a, b) => b.score - a.score);
      beam = next.slice(0, BEAM);
    });

    // Finish: closeness to the goal, fewer days on campus.
    const finished = beam
      .filter((st) => st.picks.length)
      .map((st) => ({ ...st, final: st.score - Math.abs(goal - st.units) * 15 - daysUsed(st.sections) * 2 }))
      .sort((a, b) => b.final - a.final);

    // Three that differ: each must change at least one class or one section from the ones before.
    const chosen = [];
    const sig = (st) => st.sections.map((s) => s.id).sort().join(',');
    for (const st of finished) {
      if (chosen.length >= count) break;
      const ids = new Set(st.sections.map((s) => s.id));
      const tooClose = chosen.some((c) => {
        const other = new Set(c.sections.map((s) => s.id));
        const diff = [...ids].filter((x) => !other.has(x)).length + [...other].filter((x) => !ids.has(x)).length;
        return diff < 2;
      });
      if (!tooClose && !chosen.some((c) => sig(c) === sig(st))) chosen.push(st);
    }

    return {
      schedules: chosen.map((st) => ({
        sections: st.sections,
        units: st.units,
        courses: [...new Set(st.sections.map((s) => s.course))],
        reasons: st.picks.map((p) => ({ courses: p.option.courses, label: candidates[p.ci].label, check: candidates[p.ci].check })),
        // Wanted classes that are offered but didn't fit in this one (clash or full).
        missing: wanted ? candidates.filter((c) => !st.picks.some((p) => candidates[p.ci] === c)).map((c) => c.options[0].courses[0]) : [],
      })),
      slots,
      notOffered,
      blocked,
    };
  }

  // What a class counts toward in the major, else its title.
  function labelFor(code, evaluation, data) {
    for (const slot of needSlots(evaluation, [])) if (slot.courses.includes(key(code))) return slot.label;
    const c = data && data.courses ? data.courses[key(code)] : null;
    return c && c.t ? c.t : 'You added';
  }

  // Classes to suggest for a quarter: the major's next needs, in order, that the student
  // can take, until the units goal is reached. Labs that go with a class come with it.
  //   goal:  units left to fill; skip(code): leave a course out (removed, not offered...)
  // Returns [{ course, label, units }].
  function suggestCourses({ evaluation, taken = [], term, data, year, goal = 16, skip = () => false, planOrder = null, now }) {
    // Earliest in the sample 4-year plan first (CSEN 11 before ECEN 21); without a plan,
    // or for a class the plan doesn't list, the order the major lists its requirements.
    const pairs = [];
    const yr = E.yearIn(term, year, now);
    const young = yr != null && yr <= 2;
    for (const slot of needSlots(evaluation, [])) {
      slot.courses.forEach((c, i) => {
        // Not in a plan: lower-division (under 100) first, then upper, then 190s (senior).
        const n = R.courseParts(c) ? Number(R.courseParts(c).number) : 0;
        const level = n >= 190 ? 2 : n >= 100 ? 1 : 0;
        // Without a plan, upper-division classes aren't suggested to first- and second-years.
        if (!planOrder && level > 0 && young) return;
        const at = planOrder && planOrder.has(c) ? planOrder.get(c) : 100 + level * 100 + slot.order;
        pairs.push({ slot, c, at, tie: slot.order + i / 1000 });
      });
    }
    pairs.sort((a, b) => a.at - b.at || a.tie - b.tie);
    const out = [];
    const used = new Set();
    const perSlot = new Map();
    let units = 0;
    let first = null; // plan position of the earliest suggestion
    for (const { slot, c, at } of pairs) {
      if (units >= goal) break;
      // Don't fill a gap with a class the plan puts more than a year after the first one.
      if (first != null && at < 100 && at > first + 3) continue;
      if (planOrder && at >= 100) continue; // with a plan, suggest only what it lists
      if ((perSlot.get(slot.id) || 0) >= slot.need || used.has(c) || skip(c)) continue;
      const check = E.checkCourse(c, { data, taken, period: term, year, now });
      if (check.state === 'taken' || check.state === 'blocked' || check.unlikely) continue;
      const lookup = data && data.courses ? data.courses[c] : null;
      const group = [c, ...((lookup && lookup.co) || []).map(key)];
      const u = group.reduce((sum, x) => sum + (E.catalogUnits(data, x) || 0), 0) || 4;
      if (units + u > goal) continue; // too big for what's left; a smaller one may fit
      group.forEach((x) => used.add(x));
      perSlot.set(slot.id, (perSlot.get(slot.id) || 0) + 1);
      if (first == null && at < 100) first = at;
      out.push({ course: c, label: slot.label, units: u });
      units += u;
    }
    // A major whose listed classes are all upper-division: suggest them anyway.
    if (!out.length && young && !planOrder) return suggestCourses({ evaluation, taken, term, data, year: null, goal, skip, planOrder, now });
    return out;
  }

  // A sample 4-year plan as course -> position (term number), for suggestCourses.
  function planOrderOf(plan) {
    if (!plan) return null;
    const order = new Map();
    const Q = { Fall: 0, Winter: 1, Spring: 2 };
    for (const t of plan.terms) {
      if (!t.course) continue;
      const at = (t.y - 1) * 3 + (t.q ? Q[t.q] : 1);
      for (const c of [t.course, ...(t.alts || [])]) if (!order.has(key(c))) order.set(key(c), at);
    }
    return order;
  }

  // Courses to look up in the course search: what the major still needs and the student
  // can take, plus their corequisites. Ranges are left out (they need a search by subject).
  function coursesToFind({ evaluation, taken = [], term, data, year, now }) {
    const out = new Set();
    for (const slot of needSlots(evaluation, [])) {
      for (const c of slot.courses) {
        const check = E.checkCourse(c, { data, taken, period: term, year, now });
        if (check.state === 'taken' || check.state === 'blocked' || check.unlikely) continue;
        out.add(c);
        const lookup = data && data.courses ? data.courses[key(c)] : null;
        for (const co of (lookup && lookup.co) || []) out.add(key(co));
      }
    }
    return [...out];
  }

  const api = { needSlots, bundleOptions, buildSchedules, coursesToFind, suggestCourses, planOrderOf, labelFor };
  if (node) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
