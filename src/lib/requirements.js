// Major requirements: which ones a student has met, and which classes would help.
// Pure logic, no DOM. Works for any major written in the format described in
// src/requirements/README.md.
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' && module.exports ? require('./schedule.js') : root.SRH;

  // "CSEN 11L" -> { subject: "CSEN", number: 11, suffix: "L" }
  function courseParts(code) {
    const m = /^(.*?)[\s-]*(\d+)([A-Za-z]*)$/.exec(String(code || '').trim());
    if (!m || !m[1]) return null;
    return { subject: m[1].trim().toUpperCase().replace(/\s+/g, ' '), number: Number(m[2]), suffix: m[3].toUpperCase() };
  }

  function sameCourse(a, b) {
    const x = courseParts(a);
    const y = courseParts(b);
    return !!x && !!y && x.subject === y.subject && x.number === y.number && x.suffix === y.suffix;
  }

  // A spec is "CSEN 12", ["ECEN 21", "CSEN 21"] (any one), or
  // { subject: "CSEN", min: 101, max: 180 } (a number range; labs don't count).
  function specMatches(spec, code) {
    if (Array.isArray(spec)) return spec.some((s) => specMatches(s, code));
    if (typeof spec === 'string') return sameCourse(spec, code);
    const p = courseParts(code);
    if (!p || p.subject !== String(spec.subject).toUpperCase()) return false;
    if (p.suffix === 'L' && !spec.labs) return false;
    if ((spec.except || []).includes(p.number)) return false;
    return p.number >= spec.min && p.number <= spec.max;
  }

  function specLabel(spec) {
    if (Array.isArray(spec)) return spec.map(specLabel).join(' or ');
    if (typeof spec === 'string') return spec;
    const except = spec.except && spec.except.length ? ` (not ${spec.except.join(', ')})` : '';
    return `${spec.subject} ${spec.min}–${spec.max}${except}`;
  }

  // How far along a course is. "credit" = AP/transfer credit the student marked.
  const STATUS_RANK = { done: 4, credit: 4, 'in-progress': 3, planned: 2 };

  // Registered sections -> taken courses with a status, based on the term dates.
  function takenFromSections(sections, credits, now = Date.now()) {
    const today = new Date(now).toISOString().slice(0, 10);
    const list = [];
    for (const s of sections || []) {
      if (s.registration !== 'Registered') continue;
      let status = 'planned';
      if (s.end && s.end < today) status = 'done';
      else if (s.start && s.start <= today) status = 'in-progress';
      list.push({ course: s.course, status, period: s.period });
    }
    for (const c of credits || []) list.push({ course: c, status: 'credit' });
    // Keep the best status per course.
    const best = new Map();
    for (const t of list) {
      const key = courseParts(t.course) ? `${courseParts(t.course).subject} ${courseParts(t.course).number}${courseParts(t.course).suffix}` : t.course;
      if (!best.has(key) || STATUS_RANK[t.status] > STATUS_RANK[best.get(key).status]) best.set(key, t);
    }
    return [...best.values()];
  }

  // Order requirements so specific ones claim courses before broad ones:
  // fixed lists first, then short choices, then number ranges.
  function claimOrder(req) {
    if (req.manual) return 3;
    if (req.all || req.options) return 0;
    return (req.from || []).some((s) => !Array.isArray(s) && typeof s === 'object') ? 2 : 1;
  }

  function stateFor(matched, missingCount) {
    if (missingCount > 0) return 'missing';
    return matched.every((m) => m.status === 'done' || m.status === 'credit') ? 'done' : 'on-track';
  }

  // Which requirements are met by the courses a student has taken or registered for.
  // A course is used for at most one requirement (CSEN 122 can't be both core and elective).
  function evaluateProgram(program, taken) {
    const used = new Set();
    // shared: the Bulletin lets this requirement reuse a course that counts elsewhere.
    const claim = (spec, shared) => {
      const hit = taken.find((t) => (shared || !used.has(t.course)) && specMatches(spec, t.course));
      if (hit && !shared) used.add(hit.course);
      return hit || null;
    };
    // For "options" (complete one of several course sets), pick the set closest to done
    // without claiming anything, then claim that set.
    const bestOption = (options, shared) => {
      let best = options[0];
      let bestHits = -1;
      for (const option of options) {
        const free = taken.filter((t) => shared || !used.has(t.course));
        const pool = free.slice();
        let hits = 0;
        for (const spec of option) {
          const i = pool.findIndex((t) => specMatches(spec, t.course));
          if (i >= 0) {
            hits += 1;
            pool.splice(i, 1);
          }
        }
        const score = hits / option.length;
        if (score > bestHits) {
          best = option;
          bestHits = score;
        }
      }
      return best;
    };

    const byId = new Map();
    const order = program.requirements.slice().sort((a, b) => claimOrder(a) - claimOrder(b));
    for (const req of order) {
      const base = { id: req.id, group: req.group, label: req.label, note: req.note || null };
      if (req.manual) {
        byId.set(req.id, { ...base, state: 'manual', matched: [], remaining: [], remainingSpecs: [] });
        continue;
      }
      if (req.all || req.options) {
        const list = req.all || bestOption(req.options, req.shared);
        const matched = [];
        const remainingSpecs = [];
        for (const spec of list) {
          const hit = claim(spec, req.shared);
          if (hit) matched.push(hit);
          else remainingSpecs.push(spec);
        }
        byId.set(req.id, { ...base, state: stateFor(matched, remainingSpecs.length), matched, remainingSpecs, remaining: remainingSpecs.map(specLabel) });
        continue;
      }
      const need = req.choose || 1;
      const matched = [];
      for (const t of taken) {
        if (matched.length >= need) break;
        if ((req.shared || !used.has(t.course)) && req.from.some((s) => specMatches(s, t.course))) {
          if (!req.shared) used.add(t.course);
          matched.push(t);
        }
      }
      const missing = need - matched.length;
      const remaining = missing > 0
        ? [`${missing === need && need === 1 ? '1' : missing} ${need === 1 ? '' : 'more '}from ${req.from.map(specLabel).join(', ')}`.replace(/\s+/g, ' ')]
        : [];
      byId.set(req.id, { ...base, state: stateFor(matched, missing), matched, remainingSpecs: missing > 0 ? req.from : [], remaining, need });
    }

    const requirements = program.requirements.map((r) => byId.get(r.id));
    const count = (state) => requirements.filter((r) => r.state === state).length;
    return {
      program,
      requirements,
      counts: { done: count('done'), onTrack: count('on-track'), missing: count('missing'), manual: count('manual'), total: requirements.length },
    };
  }

  // Unmet requirements this course would count toward, e.g. ["PHYS 31, 32, 33"].
  function countsToward(evaluation, code) {
    if (!evaluation) return [];
    return evaluation.requirements
      .filter((r) => r.state === 'missing' && r.remainingSpecs.some((s) => specMatches(s, code)))
      .map((r) => r.label);
  }

  // Specific courses still needed (fixed courses only; ranges are left out).
  function neededCourses(evaluation) {
    if (!evaluation) return [];
    const out = [];
    for (const r of evaluation.requirements) {
      if (r.state !== 'missing') continue;
      for (const spec of r.remainingSpecs) {
        const flat = Array.isArray(spec) ? spec : [spec];
        for (const s of flat) if (typeof s === 'string') out.push(s);
      }
    }
    return [...new Set(out)];
  }

  // Other courses seen this term that fill the same unmet requirement as `course`
  // and fit around `fixed`. Used for backups when a class is full.
  // What could replace `course` in each unmet requirement it belongs to:
  //   "choose" requirements: anything else on the list (another elective);
  //   "all" requirements: only listed equivalents (ECEN 21 for CSEN 21), never the next
  //   course in a series (PHYS 32 is not a substitute for PHYS 31).
  function substituteSpecs(evaluation, course) {
    const out = [];
    for (const r of evaluation.requirements) {
      if (r.state !== 'missing') continue;
      if (r.need) {
        if (r.remainingSpecs.some((s) => specMatches(s, course))) out.push({ req: r, specs: r.remainingSpecs });
      } else {
        const spec = r.remainingSpecs.find((s) => Array.isArray(s) && specMatches(s, course));
        if (spec) out.push({ req: r, specs: [spec] });
      }
    }
    return out;
  }

  // eligible/skipped/prefs: as in findTagAlternatives (src/lib/schedule.js).
  function findRequirementAlternatives({ course, period, evaluation, known, fixed, exclude, limit = 5, now, prefs = null, eligible = null, skipped = null }) {
    if (!evaluation) return [];
    const reqs = substituteSpecs(evaluation, course);
    if (!reqs.length) return [];
    const groups = new Map();
    for (const s of known || []) {
      if (!s || s.period !== period || s.course === course || (exclude && exclude.has(s.course))) continue;
      const hit = reqs.find((r) => r.specs.some((spec) => specMatches(spec, s.course)));
      if (!hit) continue;
      const req = hit.req;
      if (!groups.has(s.course)) groups.set(s.course, { req, sections: [] });
      groups.get(s.course).sections.push(s);
    }
    const results = [];
    for (const [other, { req, sections }] of groups) {
      const check = eligible ? eligible(other) : { state: 'ok' };
      if (check.state === 'taken' || check.state === 'blocked') {
        if (skipped) skipped.push({ course: other, ...check });
        continue;
      }
      const formats = [...new Set(sections.map((s) => s.format))];
      const [best] = S.findCourseOptions({ course: other, period, formats, known, fixed, limit: 1, now, prefs });
      if (best) results.push({ course: other, title: sections[0].title, requirement: req.label, option: best, eligibility: check });
    }
    results.sort((a, b) => a.option.prefIssues.length - b.option.prefIssues.length);
    return results.slice(0, limit);
  }

  // Programs for a school, and which one matches the page text (e.g. "... Major (BS)").
  function programsFor(programs, schoolTenant) {
    return (programs || []).filter((p) => p.school === schoolTenant);
  }

  // The longest name wins, so "Mechanical Engineering Major (BS)" isn't read as
  // "Engineering Major (BS)". If no full name matches, try without the degree,
  // e.g. "Finance Major" for "Finance Major (BSC)". Programs sharing a name
  // (tracks of one major) return the first; the student can pick another.
  function detectProgram(programs, pageText) {
    const text = String(pageText || '');
    const best = (nameOf) => {
      let hit = null;
      let len = 0;
      for (const p of programs || []) {
        for (const n of p.workdayNames || []) {
          const name = nameOf(n);
          if (name && name.length > len && text.includes(name)) {
            hit = p;
            len = name.length;
          }
        }
      }
      return hit;
    };
    return best((n) => n) || best((n) => n.replace(/\s*\([^)]*\)\s*$/, '')) || null;
  }

  const api = {
    courseParts, sameCourse, specMatches, specLabel, takenFromSections, evaluateProgram,
    countsToward, neededCourses, findRequirementAlternatives, programsFor, detectProgram,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
