// Run with: npm test   (uses Node's built-in test runner, no installs)
// All courses and times here are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/lib/schedule.js');

const PERIOD = 'Winter 2030 Quarter';

function section(id, { format = 'Lecture', status = 'Open', when, seats = 10, tags, registration } = {}) {
  const [course, num] = id.split('-');
  const row = {
    'Course Section': `${course}-${num} - Example Course`,
    'Section Status': status,
    'Instructional Format': format,
    'Meeting Patterns': when,
    'Start Date': '01/07/2030',
    'End Date': '03/22/2030',
    'Academic Period': PERIOD,
    'Enrolled/Capacity': `${30 - seats}/30`,
  };
  if (tags) row['Course Tags'] = tags.join('\n');
  if (registration) row['Registration Status'] = registration;
  return S.normalizeSection(row);
}

test('parses clock times', () => {
  assert.equal(S.parseClock('8:00 AM'), 480);
  assert.equal(S.parseClock('12:10 PM'), 730);
  assert.equal(S.parseClock('12:00 AM'), 0);
  assert.equal(S.formatClock(855), '2:15 PM');
});

test('parses Workday meeting patterns, including Th and several lines', () => {
  const [m] = S.parseMeetingPatterns('T Th | 2:00 PM - 3:40 PM | Rm 102 Example Hall');
  assert.deepEqual(m.days, ['T', 'Th']);
  assert.equal(m.start, 840);
  assert.equal(m.end, 940);
  assert.equal(m.location, 'Rm 102 Example Hall');

  const two = S.parseMeetingPatterns('M W | 9:15 AM - 10:20 AM | A\nF | 1:00 PM - 2:00 PM | B');
  assert.equal(two.length, 2);
  assert.equal(S.parseMeetingPatterns('W | 2:15 PM - 5:00 PM | ')[0].location, '');
});

test('parses section titles with letters in the course number', () => {
  assert.deepEqual(S.parseSectionTitle('ABCD 11L-3 - Some Laboratory (-)'), {
    course: 'ABCD 11L', section: '3', title: 'Some Laboratory',
  });
  assert.equal(S.parseSectionTitle('not a section'), null);
});

test('reads seats and tags from a Find Course Sections row', () => {
  const s = section('XYZ 5-1', { seats: 4, tags: ['Core :: Example Core'], when: 'M | 9:00 AM - 10:00 AM' });
  assert.equal(s.seatsLeft, 4);
  assert.deepEqual(s.tags, ['Core :: Example Core']);
  assert.equal(s.id, `${PERIOD}|XYZ 5-1`);
});

test('detects time conflicts only on shared days', () => {
  const a = section('AA 1-1', { when: 'M W F | 10:00 AM - 11:00 AM' });
  const b = section('BB 1-1', { when: 'M | 10:30 AM - 11:30 AM' });
  const c = section('CC 1-1', { when: 'T Th | 10:00 AM - 11:00 AM' });
  const d = section('DD 1-1', { when: 'M W F | 11:00 AM - 12:00 PM' }); // back-to-back is fine
  assert.equal(S.sectionsConflict(a, b), true);
  assert.equal(S.sectionsConflict(a, c), false);
  assert.equal(S.sectionsConflict(a, d), false);
});

// The situation this project was built for: everything registered except a
// lecture + lab course whose planned sections filled up.
test('finds a lecture + lab pair that fits around what did register', () => {
  const planLec = section('LAB 30-2', { status: 'Closed', when: 'M W F | 10:30 AM - 11:35 AM' });
  const planLab = section('LAB 30-18', { format: 'Laboratory', status: 'Closed', when: 'Th | 3:30 PM - 5:30 PM' });
  const math = section('MTH 20-5', { when: 'M W F | 2:15 PM - 3:20 PM', registration: 'Registered' });
  const prog = section('PRG 11-2', { when: 'M W F | 11:45 AM - 12:50 PM', registration: 'Registered' });

  const known = [
    planLec, planLab, math, prog,
    section('LAB 30-4', { when: 'M W F | 1:00 PM - 2:05 PM', seats: 3 }), // fits
    section('LAB 30-5', { when: 'M W F | 2:15 PM - 3:20 PM', seats: 9 }), // clashes with MTH 20
    section('LAB 30-6', { status: 'Closed', when: 'M W F | 8:00 AM - 9:05 AM' }),
    section('LAB 30-15', { format: 'Laboratory', when: 'Th | 8:00 AM - 10:00 AM', seats: 5 }),
    section('LAB 30-16', { format: 'Laboratory', status: 'Waitlist', when: 'T | 1:00 PM - 3:00 PM' }),
  ];

  const results = S.analyzePlan({
    plan: [planLec, planLab, math, prog],
    registered: [math, prog],
    known,
  });

  const lab = results.find((r) => r.course === 'LAB 30');
  assert.equal(lab.state, 'missing');
  assert.equal(results[0].course, 'LAB 30', 'problems are listed first');
  const best = lab.options[0].sections.map((s) => s.section).sort();
  assert.deepEqual(best, ['15', '4']);
  assert.equal(lab.options[0].waitlist, false);
  assert.ok(lab.options.every((o) => !o.sections.some((s) => s.section === '5')), 'never suggests a clash');
  assert.ok(lab.options.every((o) => !o.sections.some((s) => s.status === 'Closed')), 'never suggests a closed section');
  assert.equal(results.find((r) => r.course === 'MTH 20').state, 'registered');
});

test('before registration, flags a closed class as at risk and plans around the rest', () => {
  const a = section('AAA 1-1', { status: 'Closed', when: 'M W F | 9:00 AM - 10:00 AM' });
  const b = section('BBB 1-1', { when: 'M W F | 10:00 AM - 11:00 AM' });
  const known = [a, b, section('AAA 1-2', { when: 'M W F | 10:30 AM - 11:30 AM' }), section('AAA 1-3', { when: 'T Th | 9:00 AM - 10:30 AM' })];
  const results = S.analyzePlan({ plan: [a, b], registered: null, known });
  const aaa = results.find((r) => r.course === 'AAA 1');
  assert.equal(aaa.state, 'at-risk');
  assert.deepEqual(aaa.options.map((o) => o.sections[0].section), ['3']);
  assert.equal(results.find((r) => r.course === 'BBB 1').state, 'ok');
});

test('says when it has not seen any other sections yet', () => {
  const a = section('AAA 1-1', { status: 'Closed', when: 'M | 9:00 AM - 10:00 AM' });
  const [r] = S.analyzePlan({ plan: [a], registered: null, known: [a] });
  assert.equal(r.options.length, 0);
  assert.equal(r.seenOtherSections, false);
});

test('suggests other courses with the same requirement tag', () => {
  const tag = ['Core :: Example Requirement'];
  const a = section('AAA 1-1', { status: 'Closed', when: 'M | 9:00 AM - 10:00 AM', tags: tag });
  const known = [
    a,
    section('CCC 7-1', { when: 'T | 9:00 AM - 10:00 AM', tags: tag }),
    section('DDD 8-1', { when: 'T | 9:00 AM - 10:00 AM', tags: ['Something Else'] }),
  ];
  const [r] = S.analyzePlan({ plan: [a], registered: null, known });
  assert.deepEqual(r.tagOptions.map((t) => t.course), ['CCC 7']);
});

test('newer page data updates a section without erasing fields that page lacked', () => {
  const fromSearch = section('AAA 1-1', { seats: 2, when: 'M | 9:00 AM - 10:00 AM' });
  const fromMyCourses = { ...fromSearch, seatsLeft: undefined, status: undefined, registration: 'Registered' };
  delete fromMyCourses.seatsLeft;
  delete fromMyCourses.status;
  const merged = S.mergeSection(fromSearch, fromMyCourses);
  assert.equal(merged.seatsLeft, 2);
  assert.equal(merged.status, 'Open');
  assert.equal(merged.registration, 'Registered');
});

test('explains when every section of a needed format is closed', () => {
  const lec = section('LAB 30-1', { status: 'Closed', when: 'M W F | 9:00 AM - 10:00 AM' });
  const lab = section('LAB 30-9', { format: 'Laboratory', status: 'Closed', when: 'T | 1:00 PM - 3:00 PM' });
  const known = [
    lec, lab,
    section('LAB 30-2', { status: 'Closed', when: 'M W F | 11:00 AM - 12:00 PM' }),
    section('LAB 30-10', { format: 'Laboratory', when: 'T | 3:30 PM - 5:30 PM', seats: 1 }),
  ];
  const [r] = S.analyzePlan({ plan: [lec, lab], registered: null, known });
  assert.equal(r.options.length, 0);
  assert.deepEqual(r.fullFormats, ['Lecture']);
});

// Bug fix: one class registered early (like a Spring lab) must not make
// every other class in the plan show as "missing" before the window opens.
test('one early registration does not mark the rest of the plan missing', () => {
  const early = section('ENG 1L-2', { format: 'Laboratory', when: 'W | 2:15 PM - 5:00 PM', registration: 'Registered' });
  const a = section('AAA 1-1', { when: 'M W F | 9:00 AM - 10:00 AM' });
  const b = section('BBB 2-1', { status: 'Closed', when: 'T Th | 10:00 AM - 11:40 AM' });
  const c = section('CCC 3-1', { when: 'M W F | 1:00 PM - 2:05 PM' });
  const known = [
    early, a, b, c,
    section('BBB 2-2', { when: 'W | 2:30 PM - 4:30 PM' }), // clashes with the early lab
    section('BBB 2-3', { when: 'T Th | 2:00 PM - 3:40 PM' }), // fits
  ];

  // Plan without the early class: 0 of 3 registered.
  const results = S.analyzePlan({ plan: [a, b, c], registered: [early], known });
  assert.equal(results.find((r) => r.course === 'AAA 1').state, 'ok');
  assert.equal(results.find((r) => r.course === 'CCC 3').state, 'ok');
  const bbb = results.find((r) => r.course === 'BBB 2');
  assert.equal(bbb.state, 'at-risk');
  assert.deepEqual(bbb.options.map((o) => o.sections[0].section), ['3'], 'the early lab counts as a busy time');

  // Plan that includes the early class: 1 of 4 registered, still not "done".
  const withEarly = S.analyzePlan({ plan: [early, a, b, c], registered: [early], known });
  assert.equal(withEarly.find((r) => r.course === 'ENG 1L').state, 'registered');
  assert.ok(!withEarly.some((r) => r.state === 'missing'));
});

test('registration counts as done once at least half the plan is registered', () => {
  const reg = (id) => section(id, { when: 'M | 9:00 AM - 10:00 AM', registration: 'Registered' });
  const open = (id) => section(id, { when: 'T | 9:00 AM - 10:00 AM' });
  assert.equal(S.registrationDone([open('AA 1-1'), open('BB 1-1')], []), false);
  assert.equal(S.registrationDone([open('AA 1-1'), open('BB 1-1'), open('CC 1-1'), open('DD 1-1')], [reg('AA 1-1')]), false);
  assert.equal(S.registrationDone([open('AA 1-1'), open('BB 1-1'), open('CC 1-1'), open('DD 1-1')], [reg('AA 1-1'), reg('BB 1-1')]), true);
});

test('ranks fresh seat counts above old ones and flags the old ones', () => {
  const now = Date.UTC(2030, 0, 2, 12);
  const plan = section('AAA 1-1', { status: 'Closed', when: 'M | 9:00 AM - 10:00 AM' });
  const old = { ...section('AAA 1-2', { when: 'T | 9:00 AM - 10:00 AM', seats: 20 }), seenAt: now - 3 * 60 * 60 * 1000 };
  const fresh = { ...section('AAA 1-3', { when: 'W | 9:00 AM - 10:00 AM', seats: 2 }), seenAt: now - 5 * 60 * 1000 };
  const [r] = S.analyzePlan({ plan: [plan], registered: null, known: [plan, old, fresh], now });
  assert.deepEqual(r.options.map((o) => o.sections[0].section), ['3', '2'], 'fresh first even with fewer seats');
  assert.equal(r.options[0].stale, false);
  assert.equal(r.options[1].stale, true);
});

test('ranks sections with no meeting time below ones that have a time', () => {
  const plan = section('AAA 1-1', { status: 'Closed', when: 'M | 9:00 AM - 10:00 AM' });
  const online = section('AAA 1-80', { when: '', seats: 40 });
  const timed = section('AAA 1-2', { when: 'T | 9:00 AM - 10:00 AM', seats: 3 });
  assert.equal(S.hasNoTime(online), true);
  const [r] = S.analyzePlan({ plan: [plan], registered: null, known: [plan, online, timed] });
  assert.deepEqual(r.options.map((o) => o.sections[0].section), ['2', '80']);
  assert.equal(r.options[1].noTime, true);
});

test('when nothing fits, moving one registered class can make room', () => {
  // Registered: MATH 13-1 MWF 1:00. PHYS 31's only open lecture is also MWF 1:00.
  const math1 = section('MATH 13-1', { when: 'M W F | 1:00 PM - 2:05 PM', registration: 'Registered' });
  const math2 = section('MATH 13-2', { when: 'M W F | 9:15 AM - 10:20 AM' });
  const phys = section('PHYS 31-1', { when: 'M W F | 1:00 PM - 2:05 PM' });
  const known = [math1, math2, phys];
  assert.equal(S.findCourseOptions({ course: 'PHYS 31', period: PERIOD, formats: ['Lecture'], known, fixed: [math1] }).length, 0);
  const [r] = S.findRearrangements({ course: 'PHYS 31', period: PERIOD, formats: ['Lecture'], known, fixed: [math1] });
  assert.equal(r.move.course, 'MATH 13');
  assert.deepEqual(r.move.to.map((s) => s.section), ['2']);
  assert.deepEqual(r.option.sections.map((s) => s.section), ['1']);
});
