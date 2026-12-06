const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../src/lib/requirements.js');
const { buildRoadmap } = require('../src/lib/roadmap.js');
const programs = require('../src/requirements/scu-engineering-2026-27.js');
const plans = require('../src/data/scu-four-year-plans.js');
const data = require('../src/data/scu-courses-2026-27.js');
const CSE = programs.find((p) => p.id === 'scu-cse-bs-2026-27');

const taken = [
  { course: 'MATH 11', status: 'credit' },
  { course: 'CSEN 10', status: 'done' },
  { course: 'MATH 12', status: 'in-progress' },
  { course: 'CSEN 11', status: 'planned' },
  { course: 'CSEN 140', status: 'done' },
];

test('CSE map follows the sample plan, with statuses and prerequisite arrows', () => {
  const evaluation = R.evaluateProgram(CSE, taken);
  const rm = buildRoadmap({ program: CSE, plan: plans[CSE.id], taken, evaluation, data });
  assert.equal(rm.estimated, false);
  const node = (c) => rm.nodes.find((n) => n.course === c);
  assert.deepEqual([node('MATH 11').y, node('MATH 11').q, node('MATH 11').status], [1, 'Fall', 'done']);
  assert.equal(node('MATH 12').status, 'in-progress');
  assert.equal(node('CSEN 11').status, 'registered');
  assert.equal(node('CSEN 122').status, 'needed');
  // CSEN 11 needs CSEN 10; CSEN 12 needs CSEN 11.
  const has = (a, b) => rm.edges.some((e) => e.from === node(a).id && e.to === node(b).id);
  assert.ok(has('CSEN 10', 'CSEN 11'));
  assert.ok(has('CSEN 11', 'CSEN 12'));
  // One elective is done, the other two still needed.
  const electives = rm.nodes.filter((n) => n.req === 'electives');
  assert.deepEqual(electives.map((n) => n.status), ['done', 'needed', 'needed']);
  assert.equal(electives[0].as, 'CSEN 140');
  assert.equal(rm.nodes.find((n) => n.slot === 'University Core').status, 'slot');
});

test('a major without a sample plan is laid out by prerequisites', () => {
  const other = programs.find((p) => p.id !== CSE.id && !plans[p.id]);
  const rm = buildRoadmap({ program: other, taken: [], evaluation: R.evaluateProgram(other, []), data });
  assert.equal(rm.estimated, true);
  assert.ok(rm.nodes.length > 5);
  for (const e of rm.edges) {
    const a = rm.nodes[e.from];
    const b = rm.nodes[e.to];
    assert.ok(a.y * 3 + ['Fall', 'Winter', 'Spring'].indexOf(a.q) < b.y * 3 + ['Fall', 'Winter', 'Spring'].indexOf(b.q) || (a.y === 4 && b.y === 4), `${a.course} before ${b.course}`);
  }
});

test('map statuses say where they come from, and marked Core spots count as done', () => {
  const mine = [
    { course: 'MATH 12', status: 'in-progress' },
    { course: 'CHEM 11', status: 'credit' },
    { course: 'MATH 11', status: 'credit', implied: true },
  ];
  const evaluation = R.evaluateProgram(CSE, mine);
  const first = buildRoadmap({ program: CSE, plan: plans[CSE.id], taken: mine, evaluation, data });
  const ctw = first.nodes.find((n) => n.slot === 'Core: CTW 1');
  assert.equal(ctw.status, 'slot');
  const rm = buildRoadmap({ program: CSE, plan: plans[CSE.id], taken: mine, evaluation, data, marked: [ctw.key] });
  const node = (c) => rm.nodes.find((n) => n.course === c);
  assert.equal(node('MATH 12').from, 'workday');
  assert.equal(node('CHEM 11').from, 'marked');
  assert.equal(node('MATH 11').from, 'implied');
  assert.equal(node('PHYS 31').from, null);
  const marked = rm.nodes.find((n) => n.key === ctw.key);
  assert.deepEqual([marked.status, marked.from], ['done', 'marked']);
  assert.equal(rm.counts.done, first.counts.done + 1);
});
