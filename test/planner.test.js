// Building whole schedules from what a major still needs. Sections are made up; the
// major (CSE, 2026-27) and the course data (prerequisites, corequisites) are real.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/lib/schedule.js');
const R = require('../src/lib/requirements.js');
const P = require('../src/lib/planner.js');
const data = require('../src/data/scu-courses-2026-27.js');
const programs = require('../src/requirements/scu-engineering-2026-27.js');

const TERM = 'Winter 2030 Quarter';
const NOW = Date.parse('2029-12-01T12:00:00Z');
const cse = programs.find((p) => p.id.startsWith('scu-cse-bs'));

function section(id, format, when, { status = 'Open', seats = 10, units } = {}) {
  const [course, num] = id.split('-');
  const row = {
    'Course Section': `${course}-${num} - Example`,
    'Section Status': status,
    'Instructional Format': format,
    'Meeting Patterns': when,
    'Academic Period': TERM,
    'Enrolled/Capacity': `${30 - seats}/30`,
  };
  if (units) row.Units = String(units);
  return S.normalizeSection(row);
}

// A first-year CSE student who has done CSEN 10, MATH 11, MATH 12 and CHEM 11.
const taken = R.takenFromSections([], ['CSEN 10', 'CSEN 10L', 'MATH 11', 'MATH 12', 'CHEM 11', 'ENGR 1', 'ENGR 1L'], NOW);
const evaluation = R.evaluateProgram(cse, taken);

const known = [
  section('CSEN 11-1', 'Lecture', 'M W F | 9:15 AM - 10:20 AM'),
  section('CSEN 11-2', 'Lecture', 'M W F | 2:15 PM - 3:20 PM'),
  section('CSEN 11L-1', 'Laboratory', 'T | 2:15 PM - 5:00 PM'),
  section('CSEN 11L-2', 'Laboratory', 'W | 5:15 PM - 8:00 PM'),
  section('MATH 13-1', 'Lecture', 'M W F | 10:30 AM - 11:35 AM'),
  section('MATH 13-2', 'Lecture', 'M W F | 9:15 AM - 10:20 AM'),
  section('PHYS 31-1', 'Lecture', 'M W F | 11:45 AM - 12:50 PM'),
  section('PHYS 31-10', 'Laboratory', 'Th | 2:00 PM - 4:00 PM'),
  section('PHYS 31-11', 'Laboratory', 'F | 1:00 PM - 3:00 PM'),
  section('CSEN 12-1', 'Lecture', 'T Th | 10:00 AM - 11:40 AM'), // needs CSEN 11: not yet
  section('MATH 14-1', 'Lecture', 'T Th | 8:30 AM - 10:10 AM'), // needs MATH 13: not yet
  section('CSEN 19-1', 'Lecture', 'T Th | 12:10 PM - 1:50 PM', { status: 'Closed' }),
];

test('slots follow the major, in order, skipping what is done', () => {
  const slots = P.needSlots(evaluation, []);
  const courses = slots.flatMap((s) => s.courses);
  assert.ok(courses.includes('MATH 13'));
  assert.ok(courses.includes('PHYS 31'));
  assert.ok(!courses.includes('MATH 12'), 'done');
  assert.ok(!courses.includes('CSEN 10'), 'done');
  assert.ok(courses.indexOf('MATH 13') < courses.indexOf('MATH 14'));
});

test('a course comes with its corequisite lab', () => {
  const { options } = P.bundleOptions('CSEN 11', { known, term: TERM, data, prefs: {} });
  assert.ok(options.length > 0);
  for (const o of options) {
    assert.deepEqual(o.courses, ['CSEN 11', 'CSEN 11L']);
    assert.equal(o.sections.length, 2);
  }
});

test('builds three different schedules that fit, up to the units goal', () => {
  const { schedules, blocked } = P.buildSchedules({ evaluation, taken, known, term: TERM, data, prefs: { units: 14 }, year: 'first-year', now: NOW });
  assert.equal(schedules.length, 3);
  const sigs = new Set(schedules.map((s) => s.sections.map((x) => x.id).sort().join()));
  assert.equal(sigs.size, 3, 'all different');
  for (const s of schedules) {
    assert.ok(s.units <= 14);
    for (const a of s.sections) for (const b of s.sections) {
      if (a !== b) assert.equal(S.sectionsConflict(a, b), false, `${a.id} vs ${b.id}`);
    }
    assert.ok(s.sections.every((x) => x.status === 'Open'));
    assert.ok(!s.courses.includes('CSEN 12'), 'prerequisite not met');
    assert.ok(!s.courses.includes('MATH 14'), 'prerequisite not met');
    if (s.courses.includes('CSEN 11')) assert.ok(s.courses.includes('CSEN 11L'), 'lab goes with the lecture');
  }
  // The best one has the three classes the major needs next.
  assert.deepEqual(schedules[0].courses.sort(), ['CSEN 11', 'CSEN 11L', 'MATH 13', 'PHYS 31'].sort());
  assert.ok(blocked.some((b) => b.course === 'CSEN 12'));
});

test('preferences are respected', () => {
  const { schedules } = P.buildSchedules({ evaluation, taken, known, term: TERM, data, prefs: { units: 14, earliest: 600 }, now: NOW });
  for (const s of schedules) {
    assert.ok(s.sections.every((x) => x.meetings.every((m) => m.start >= 600)), 'nothing before 10 AM');
  }
});

test('classes to look up are the next ones needed, with their labs', () => {
  const codes = P.coursesToFind({ evaluation, taken, term: TERM, data, now: NOW });
  assert.ok(codes.includes('CSEN 11') && codes.includes('CSEN 11L'));
  assert.ok(codes.includes('MATH 13') && codes.includes('PHYS 31'));
  assert.ok(!codes.includes('MATH 12'));
  assert.ok(!codes.includes('CSEN 12'), 'needs CSEN 11 first');
});

test('suggestions follow the 4-year plan up to the units goal, and skip what is removed', () => {
  const plans = require('../src/data/scu-four-year-plans.js');
  const planOrder = P.planOrderOf(plans[cse.id]);
  const mine = R.takenFromSections([], ['CSEN 10', 'MATH 11', 'MATH 12', 'CHEM 11'], NOW);
  const ev = R.evaluateProgram(cse, mine);
  const s = P.suggestCourses({ evaluation: ev, taken: mine, term: TERM, data, year: 'first-year', goal: 16, planOrder, now: NOW });
  const codes = s.map((x) => x.course);
  // CSEN 11 (first-year Winter in the plan) comes before ECEN 21 (second-year Fall).
  assert.ok(codes.includes('CSEN 11'));
  assert.ok(!codes.includes('ECEN 21'));
  assert.ok(!codes.includes('CSEN 12'), 'needs CSEN 11 first');
  assert.ok(s.reduce((n, x) => n + x.units, 0) <= 16);
  const without = P.suggestCourses({ evaluation: ev, taken: mine, term: TERM, data, year: 'first-year', goal: 16, planOrder, skip: (c) => c === 'CSEN 11', now: NOW });
  assert.ok(!without.map((x) => x.course).includes('CSEN 11'));
});

test('a class list of my own: only those classes, and the ones that did not fit are named', () => {
  const extra = section('RSOC 9-1', 'Lecture', 'M W F | 9:15 AM - 10:20 AM'); // clashes with CSEN 11-1 and MATH 13-2
  const { schedules, blocked } = P.buildSchedules({
    evaluation, taken, known: known.concat(extra), term: TERM, data, prefs: { units: 12 }, year: 'first-year', now: NOW,
    wanted: ['CSEN 11', 'RSOC 9', 'MATH 13', 'PHYS 31', 'CSEN 12'],
  });
  assert.ok(schedules.length >= 1);
  for (const s of schedules) {
    assert.ok(s.courses.every((c) => ['CSEN 11', 'CSEN 11L', 'RSOC 9', 'MATH 13', 'PHYS 31'].includes(c)));
    // Chosen classes can go over the units goal (12 here).
    for (const m of s.missing) assert.ok(!s.courses.includes(m));
  }
  assert.ok(schedules[0].courses.includes('RSOC 9'));
  assert.ok(schedules[0].units > 12);
  assert.ok(blocked.some((b) => b.course === 'CSEN 12'), 'prerequisite still checked');
});

test('without a 4-year plan, first-years get lower-division classes first', () => {
  const arts = require('../src/requirements/scu-arts-sciences-2026-27.js');
  const bio = arts.find((p) => p.id.startsWith('scu-biology-bs'));
  const s = P.suggestCourses({ evaluation: R.evaluateProgram(bio, []), taken: [], term: TERM, data, year: 'first-year', goal: 16, now: NOW });
  assert.ok(s.length > 0);
  assert.ok(s.every((x) => Number(R.courseParts(x.course).number) < 100), s.map((x) => x.course).join());
  // A major that lists only upper-division classes still gets suggestions.
  const hist = arts.find((p) => p.id.startsWith('scu-history-ba'));
  assert.ok(P.suggestCourses({ evaluation: R.evaluateProgram(hist, []), taken: [], term: TERM, data, year: 'first-year', goal: 16, now: NOW }).length > 0);
});
