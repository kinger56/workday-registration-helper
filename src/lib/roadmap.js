// The major map: every class in the major laid out by year and quarter, with arrows from
// each prerequisite to the class it unlocks and a status for each class.
// With a school's sample 4-year plan (src/data/*-four-year-plans.js) the layout is the
// plan's. Without one, classes are placed by how many prerequisites come before them.
(function (root) {
  'use strict';
  const R = typeof module !== 'undefined' && module.exports ? require('./requirements.js') : root.SRH;
  const QUARTERS = ['Fall', 'Winter', 'Spring'];

  // taken: from takenFromSections ({ course, status }). Best status first.
  const RANK = { done: 4, credit: 4, 'in-progress': 3, planned: 2 };
  const STATUS = { done: 'done', credit: 'done', 'in-progress': 'in-progress', planned: 'registered' };

  function statusOf(codes, taken) {
    let best = null;
    for (const t of taken) {
      if (!codes.some((c) => R.sameCourse(c, t.course))) continue;
      if (!best || (RANK[t.status] || 0) > (RANK[best.status] || 0)) best = t;
    }
    if (!best) return { status: 'needed', as: null, from: null };
    // from: where the status comes from. 'marked' = the student said so in the panel,
    // 'implied' = a later class needs it, 'workday' = View My Courses.
    const from = best.implied ? 'implied' : best.status === 'credit' ? 'marked' : 'workday';
    return { status: STATUS[best.status] || 'done', as: best.course, from };
  }

  // The courses a requirement lists, as { course, alts } (first choice, then the others).
  function requirementCourses(req) {
    const list = req.all || (req.options ? req.options[0] : null);
    if (!list) return [];
    return list.filter((s) => typeof s === 'string' || Array.isArray(s)).map((s) => {
      const codes = [].concat(s);
      return { course: codes[0], alts: codes.slice(1) };
    });
  }

  function layoutFromPrerequisites(program, data) {
    const entries = [];
    for (const req of program.requirements) {
      if (req.manual) continue;
      const listed = requirementCourses(req);
      if (listed.length) {
        for (const x of listed) entries.push({ ...x });
      } else {
        const n = req.choose || 1;
        for (let i = 0; i < n; i += 1) entries.push({ slot: req.label, req: req.id });
      }
    }
    // Depth: the longest chain of prerequisites inside the major before a class.
    const courses = entries.filter((e) => e.course);
    const depth = new Map();
    const visit = (e, seen = new Set()) => {
      if (depth.has(e.course)) return depth.get(e.course);
      if (seen.has(e.course)) return 0;
      seen.add(e.course);
      let d = 0;
      for (const p of prereqNodes(e, courses, data)) d = Math.max(d, visit(p, seen) + 1);
      depth.set(e.course, d);
      return d;
    };
    for (const e of courses) visit(e);
    const max = Math.max(0, ...depth.values());
    for (const e of entries) {
      const d = e.course ? depth.get(e.course) : max + 1; // electives after the classes they build on
      const t = Math.min(d, 11);
      e.y = Math.floor(t / 3) + 1;
      e.q = QUARTERS[t % 3];
    }
    return entries;
  }

  // The map's classes that are prerequisites of entry e.
  function prereqNodes(e, nodes, data) {
    const info = data && data.courses ? data.courses[e.course] : null;
    // A prerequisite that needs reading ("experience or CSEN 10, CSCI 10...") still
    // names its courses (m): any one of them counts as an arrow.
    const groups = info ? info.all || (info.m ? [info.m] : []) : [];
    const out = [];
    for (const group of groups) {
      const hit = nodes.find((n) => n !== e && n.course && group.some((g) => [n.course, ...(n.alts || [])].some((c) => R.sameCourse(c, g))));
      if (hit && !out.includes(hit)) out.push(hit);
    }
    return out;
  }

  // A spot that isn't a course ("Core: CTW 1") is remembered by where it sits in the plan.
  function slotKey(e, i) {
    return e.course ? null : `${e.y}|${e.q || ''}|${e.slot}|${i}`;
  }

  // Returns { estimated, plan, nodes: [{ id, course, alts, slot, y, q, status, as, order }],
  //   edges: [{ from, to }] (node ids), counts }.
  // marked: keys of Core and elective spots the student marked as done on the map.
  function buildRoadmap({ program, plan = null, taken = [], evaluation = null, data = null, marked = [] }) {
    const entries = plan ? plan.terms.map((t) => ({ ...t })) : layoutFromPrerequisites(program, data);
    const reqs = new Map(((evaluation && evaluation.requirements) || []).map((r) => [r.id, r]));
    const slotUse = new Map(); // how many of a requirement's slots are filled so far
    const nodes = entries.map((e, i) => {
      const node = { id: i, key: slotKey(e, i), course: e.course || null, alts: e.alts || [], slot: e.slot || null, y: e.y, q: e.q, order: !!e.order, req: e.req || null, from: null };
      if (node.course) {
        Object.assign(node, statusOf([node.course, ...node.alts], taken));
        // "AMTH 106 or an approved substitute": the requirement knows what filled it.
        const r = node.req && reqs.get(node.req);
        if (node.status === 'needed' && r && r.matched && r.matched.length) Object.assign(node, statusOf([r.matched[0].course], taken));
      } else {
        const r = node.req && reqs.get(node.req);
        if (r && r.matched) {
          const k = slotUse.get(node.req) || 0;
          slotUse.set(node.req, k + 1);
          const hit = r.matched[k];
          Object.assign(node, hit ? { ...statusOf([hit.course], taken), as: hit.course } : { status: 'needed', as: null });
        } else {
          node.status = 'slot';
        }
        if (node.status !== 'done' && marked.includes(node.key)) Object.assign(node, { status: 'done', from: 'marked' });
      }
      return node;
    });
    const edges = [];
    for (const n of nodes) {
      if (!n.course) continue;
      for (const p of prereqNodes(n, nodes, data)) edges.push({ from: p.id, to: n.id });
    }
    const counts = { done: 0, 'in-progress': 0, registered: 0, needed: 0 };
    for (const n of nodes) if (n.status in counts) counts[n.status] += 1;
    return { estimated: !plan, plan, nodes, edges, counts };
  }

  const api = { buildRoadmap, QUARTERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
