// Formats other Workday schools are likely to use. All values are made up.
// When a friend's school sends a real (de-identified) row, add it here.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/lib/schedule.js');
const Schools = require('../src/schools.js');

test('class names in different formats', () => {
  const cases = [
    ['CS 101-001 - Intro to Computer Science', 'CS 101', '001', 'Intro to Computer Science'],
    ['MATH-2414-003 - Calculus II', 'MATH-2414', '003', 'Calculus II'],
    ['ART H 1A-2 - Art History', 'ART H 1A', '2', 'Art History'],
    ['CHEM 1A-01', 'CHEM 1A', '01', 'CHEM 1A'],
    ['PHYS 31-18 - Physics I (-)', 'PHYS 31', '18', 'Physics I'],
    ['ECON 1-A1 - Principles - Micro', 'ECON 1', 'A1', 'Principles - Micro'],
  ];
  for (const [text, course, section, title] of cases) {
    assert.deepEqual(S.parseSectionTitle(text), { course, section, title }, text);
  }
  assert.equal(S.parseSectionTitle('Saved Schedule'), null);
  assert.equal(S.parseSectionTitle('Fall - Spring'), null);
});

test('day letters in different styles', () => {
  assert.deepEqual(S.parseDays('M W F'), ['M', 'W', 'F']);
  assert.deepEqual(S.parseDays('MWF'), ['M', 'W', 'F']);
  assert.deepEqual(S.parseDays('TR'), ['T', 'Th']);
  assert.deepEqual(S.parseDays('TTh'), ['T', 'Th']);
  assert.deepEqual(S.parseDays('Tu Th'), ['T', 'Th']);
  assert.deepEqual(S.parseDays('Mon/Wed/Fri'), ['M', 'W', 'F']);
  assert.deepEqual(S.parseDays('MTWRF'), ['M', 'T', 'W', 'Th', 'F']);
  assert.deepEqual(S.parseDays('Online'), []);
  assert.deepEqual(S.parseDays('TBA'), []);
});

test('meeting patterns in different styles', () => {
  const one = (text) => S.parseMeetingPatterns(text)[0];

  let m = one('MWF 9:00 AM - 9:50 AM');
  assert.deepEqual([m.days, m.start, m.end], [['M', 'W', 'F'], 540, 590]);

  m = one('TR | 13:00 - 14:15 | Hall 2');
  assert.deepEqual([m.days, m.start, m.end, m.location], [['T', 'Th'], 780, 855, 'Hall 2']);

  m = one('Mon/Wed 10:00 AM - 11:15 AM Room 5');
  assert.deepEqual([m.days, m.start, m.end, m.location], [['M', 'W'], 600, 675, 'Room 5']);

  m = one('01/04/2027 - 03/19/2027 | MWF | 10:30 AM - 11:20 AM | Room 101');
  assert.deepEqual([m.days, m.start, m.end, m.location], [['M', 'W', 'F'], 630, 680, 'Room 101']);

  m = one('Tu Th | 11:00 - 12:15 PM');
  assert.deepEqual([m.start, m.end], [660, 735], 'start borrows PM only when that makes sense');

  m = one('F | 1:00 - 2:50 PM');
  assert.deepEqual([m.start, m.end], [780, 890]);

  m = one('M W 7:00 p.m. - 8:15 p.m.');
  assert.deepEqual([m.start, m.end], [1140, 1215]);

  assert.deepEqual(S.parseMeetingPatterns('Online | Asynchronous'), []);
});

test('term names in different styles become one key', () => {
  assert.equal(S.normalizePeriod('Winter 2027 Quarter'), 'Winter 2027 Quarter');
  assert.equal(S.normalizePeriod('Spring 2027 Quarter (03/30/2027-06/10/2027)'), 'Spring 2027 Quarter');
  assert.equal(S.normalizePeriod('Winter 2027 Quarter Session 2'), 'Winter 2027 Quarter');
  assert.equal(S.normalizePeriod('Fall 2026 Semester'), 'Fall 2026 Semester');
  assert.equal(S.normalizePeriod('2026 Fall'), '2026 Fall');
  assert.equal(S.normalizePeriod('winter 2027 quarter'), 'Winter 2027 Quarter', 'capital letters do not matter');
  assert.equal(S.normalizePeriod('2026 FALL'), '2026 Fall');
  assert.equal(S.isPeriodLabel('Fall 2026 Semester'), true);
  assert.equal(S.isPeriodLabel('Academic Period'), false);
});

test('status and registration words', () => {
  assert.equal(S.normalizeStatus('Open'), 'Open');
  assert.equal(S.normalizeStatus('Full'), 'Closed');
  assert.equal(S.normalizeStatus('Cancelled'), 'Closed');
  assert.equal(S.normalizeStatus('Wait List'), 'Waitlist');
  assert.equal(S.normalizeStatus('Waitlisted'), 'Waitlist');
  assert.equal(S.normalizeRegistration('Registered'), 'Registered');
  assert.equal(S.normalizeRegistration('Enrolled'), 'Registered');
  assert.equal(S.normalizeRegistration('Not Registered'), 'Not Registered');
  assert.equal(S.normalizeRegistration('Dropped'), 'Dropped');
  assert.equal(S.normalizeRegistration('Waitlisted'), 'Waitlisted');
});

test('instructional formats', () => {
  assert.equal(S.normalizeFormat('LEC'), 'Lecture');
  assert.equal(S.normalizeFormat('Laboratory'), 'Laboratory');
  assert.equal(S.normalizeFormat('DIS'), 'Discussion');
  assert.equal(S.normalizeFormat('', 'General Physics Lab'), 'Laboratory');
  assert.equal(S.normalizeFormat('', 'General Physics'), 'Section');
});

test('a row from a semester school with different column names', () => {
  const s = S.normalizeSection({
    'Section Listing': 'BIO 110-002 - Cell Biology',
    'Term': 'Fall 2026 Semester',
    'Status': 'ignored: not a known status column',
    'Enrollment Status': 'Full',
    'Format': 'LEC',
    'Instructors': 'Staff',
    'Meeting Times': 'TR | 9:30 AM - 10:45 AM',
    'Location': 'Science 120',
    'Capacity': '40',
    'Enrolled': '40',
    'Credits': '3',
  });
  assert.equal(s.course, 'BIO 110');
  assert.equal(s.section, '002');
  assert.equal(s.period, 'Fall 2026 Semester');
  assert.equal(s.status, 'Closed');
  assert.equal(s.format, 'Lecture');
  assert.equal(s.seatsLeft, 0);
  assert.equal(s.units, '3');
  assert.deepEqual(s.meetings[0].days, ['T', 'Th']);
  assert.equal(s.meetings[0].location, 'Science 120');
});

test('seat counts written different ways', () => {
  const seats = (cols) => S.normalizeSection({ Section: 'CS 1-1 - X', ...cols }).seatsLeft;
  assert.equal(seats({ 'Enrolled/Capacity': '26/30' }), 4);
  assert.equal(seats({ 'Enrolled/Capacity': '25 of 30' }), 5);
  assert.equal(seats({ 'Seats Available': '7' }), 7);
  assert.equal(seats({ Capacity: '30', Enrolled: '31' }), 0);
  assert.equal(seats({}), undefined);
});

test("a school's settings can add its own column names", () => {
  const s = S.normalizeSection(
    { 'Class': 'CS 1-1 - X', 'Open Spots': '12', 'Days & Times': 'MW 2:00 PM - 3:15 PM' },
    { columns: { section: ['Class'], seatsLeft: ['Open Spots'], meetings: ['Days & Times'] } }
  );
  assert.equal(s.course, 'CS 1');
  assert.equal(s.seatsLeft, 12);
  assert.deepEqual(s.meetings[0].days, ['M', 'W']);
});

test('the whole flow works for a semester school with TR days and 24-hour times', () => {
  const row = (id, fmt, status, when, extra = {}) =>
    S.normalizeSection({ Section: `${id} - Course`, Term: 'Fall 2026 Semester', Format: fmt, 'Enrollment Status': status, 'Meeting Times': when, ...extra });
  const planLec = row('BIO 110-001', 'LEC', 'Full', 'MWF | 09:00 - 09:50');
  const planLab = row('BIO 110-101', 'LAB', 'Full', 'T | 13:00 - 15:50');
  const math = row('MATH 201-002', 'LEC', 'Open', 'TR | 13:00 - 14:15', { 'Registration Status': 'Enrolled' });
  const known = [
    planLec, planLab, math,
    row('BIO 110-002', 'LEC', 'Open', 'MWF | 11:00 - 11:50', { 'Seats Available': '5' }),
    row('BIO 110-102', 'LAB', 'Open', 'R | 13:00 - 15:50', { 'Seats Available': '2' }), // clashes with MATH 201 on Thursday
    row('BIO 110-103', 'LAB', 'Open', 'W | 14:00 - 16:50', { 'Seats Available': '3' }),
  ];
  const results = S.analyzePlan({ plan: [planLec, planLab, math], registered: [math], known });
  const bio = results.find((r) => r.course === 'BIO 110');
  assert.equal(bio.state, 'missing', 'half the plan registered counts as done');
  assert.deepEqual(bio.options[0].sections.map((s) => s.section), ['002', '103']);
});

test('finds the school from the Workday address', () => {
  assert.equal(Schools.tenantFromUrl('https://www.myworkday.com/scu/d/home.htmld'), 'scu');
  assert.equal(Schools.tenantFromUrl('https://wd5.myworkday.com/someschool/d/task/1.htmld'), 'someschool');
  const scu = Schools.schoolFor('https://www.myworkday.com/scu/d/home.htmld');
  assert.equal(scu.known, true);
  assert.equal(scu.name, 'Santa Clara University');
  const other = Schools.schoolFor('https://wd5.myworkday.com/someschool/d/home.htmld');
  assert.equal(other.known, false);
  assert.equal(other.tenant, 'someschool');
});

test('recognises registration pages by their titles', () => {
  const scu = Schools.schoolFor('https://www.myworkday.com/scu/d/home.htmld');
  const other = Schools.schoolFor('https://wd5.myworkday.com/someschool/d/home.htmld');
  const kind = (title, school = other) => Schools.pageKindFromTitle(title, school);
  assert.equal(kind('View My Saved Schedules - Workday'), 'planList');
  assert.equal(kind('View Student Registration Saved Schedule - Workday'), 'plan');
  assert.equal(kind('View My Courses - Workday'), 'registered');
  assert.equal(kind('Find Course Sections - Workday'), 'catalog');
  assert.equal(kind('SCU Find Course Sections - Workday', scu), 'catalog');
  assert.equal(kind('Find Course Sections for Saved Schedule - Workday', scu), 'addSearch');
  assert.equal(kind('Add Course Sections to Saved Schedule - Workday'), 'addChoose');
  assert.equal(kind('Add Course Section to Saved Schedule - Workday'), 'addChoose');
  assert.equal(kind('Home - Workday'), 'other');
  assert.equal(kind('My Paycheck - Workday'), 'other');
});

test('button labels are not a saved schedule name', () => {
  const { isButtonText } = require('../src/schools.js');
  assert.equal(isButtonText('CancelOK'), true);
  assert.equal(isButtonText('Cancel OK'), true);
  assert.equal(isButtonText('My Winter 2027 schedule'), false);
  assert.equal(isButtonText('Test'), false);
});
