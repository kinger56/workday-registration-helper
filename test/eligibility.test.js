// Prerequisites, class standing, "already taken", and the student's preferences.
// Course codes are real SCU-style codes, but the course data below is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/lib/schedule.js');
const R = require('../src/lib/requirements.js');
const E = require('../src/lib/eligibility.js');
const { parsePrereq, courseNumbers, prerequisiteText } = require('../scripts/build-scu-courses.js');
const scu = require('../src/data/scu-courses-2026-27.js');

const PERIOD = 'Fall 2030 Quarter';
const NOW = Date.parse('2030-05-01T12:00:00Z'); // spring of the 2029-30 academic year

const data = {
  courses: {
    'CSEN 12': { u: 4, p: 'CSEN 11', all: [['CSEN 11']] },
    'CSEN 79': { u: 4, p: 'CSEN 12 or CSCI 61 and CSEN 19 or MATH 51', all: [['CSEN 12', 'CSCI 61'], ['CSEN 19', 'MATH 51']] },
    'CSEN 192': { u: 1, p: 'junior standing', standing: 3 },
    'PHYS 32': { u: 5, p: 'PHYS 31 and MATH 12 or permission', all: [['PHYS 31'], ['MATH 12']], perm: 1 },
    'PSYC 51': { u: 4, p: 'Declared psychology major, PSYC 1 or 2' },
    'ENGR 1': { u: 1 },
  },
};

const t = (course, status, period) => ({ course, status, period });

test('reads plain prerequisites from Bulletin text', () => {
  assert.deepEqual(parsePrereq('a grade of C- or better in either CSEN 12 or CSCI 61 and in either CSEN 19 or MATH 51', 'CSEN').all,
    [['CSEN 12', 'CSCI 61'], ['CSEN 19', 'MATH 51']]);
  assert.deepEqual(parsePrereq('a grade of C- or better in AMTH 108, in MATH 53, and in either CSEN 12 or CSCI 61', 'CSEN').all,
    [['AMTH 108'], ['MATH 53'], ['CSEN 12', 'CSCI 61']]);
  assert.deepEqual(parsePrereq('PSYC 1, 2, and PSYC 51', 'PSYC').all, [['PSYC 1'], ['PSYC 2'], ['PSYC 51']]);
  assert.deepEqual(parsePrereq('Math 13', 'ECEN').all, [['MATH 13']]);
  assert.deepEqual(parsePrereq('A grade of C- or better in ECEN-120', 'ECEN').all, [['ECEN 120']]);

  const perm = parsePrereq('PHYS 31 and MATH 12 or by permission of instructor', 'PHYS');
  assert.equal(perm.hard, true);
  assert.equal(perm.permission, true);
  assert.deepEqual(perm.all, [['PHYS 31'], ['MATH 12']]);

  const standing = parsePrereq('MATH 13 and junior standing', 'CENG');
  assert.equal(standing.hard, true);
  assert.equal(standing.standing, 3);
});

test('leaves unclear prerequisites for the student to read', () => {
  assert.equal(parsePrereq('Declared psychology major, PSYC 1 or 2', 'PSYC').hard, false);
  assert.equal(parsePrereq('a grade of C- or better in MATH 30 and 31, or MATH 11, 12, and 13', 'ECON').hard, false);
  assert.equal(parsePrereq('Senior standing in physics or consent of instructor', 'PHYS').hard, false);
  assert.equal(parsePrereq('Two years of Chinese language or equivalent', 'CHIN').hard, false);
});

test('reads course numbers and the prerequisite sentence', () => {
  assert.deepEqual(courseNumbers('11A. and 12A. Cultures & Ideas I and II'), ['11A', '12A']);
  assert.deepEqual(courseNumbers('150/150AW. The U.S. Presidency'), ['150', '150AW']);
  assert.deepEqual(courseNumbers('150 L. Introduction to Information Security Laboratory'), ['150L']);
  assert.deepEqual(courseNumbers('Emphasis Programs in Anthropology'), []);
  assert.equal(prerequisiteText('Intro. Prerequisite: MATH 13 or equivalent. A grade of C- or higher is strongly recommended. (4 units)'),
    'MATH 13 or equivalent');
  assert.equal(prerequisiteText('Prerequisite: a grade of C- or better in CSEN 11. Corequisite: CSEN 12L. (4 units)'),
    'a grade of C- or better in CSEN 11');
  assert.equal(prerequisiteText('Prerequisites: None. (4 units)'), '');
});

test('the generated SCU data has the courses a CSE student needs', () => {
  assert.ok(Object.keys(scu.courses).length > 2000);
  assert.deepEqual(scu.courses['CSEN 12'].all, [['CSEN 11']]);
  assert.equal(scu.courses['CSEN 194'].standing, 4);
  assert.equal(scu.courses['PHYS 31'].u, 5);
});

test('a course with its prerequisites met is fine', () => {
  const r = E.checkCourse('CSEN 12', { data, taken: [t('CSEN 11', 'done')], period: PERIOD, now: NOW });
  assert.equal(r.state, 'ok');
});

test('a missing prerequisite blocks the course and says why', () => {
  const r = E.checkCourse('CSEN 79', { data, taken: [t('CSCI 61', 'done')], period: PERIOD, now: NOW });
  assert.equal(r.state, 'blocked');
  assert.equal(r.reason, 'Needs CSEN 19 or MATH 51');
  const p = E.checkCourse('PHYS 32', { data, taken: [t('MATH 12', 'done')], period: PERIOD, now: NOW });
  assert.equal(p.reason, 'Needs PHYS 31 (or instructor permission)');
});

test('a class in progress, credited, or registered for an earlier term counts as a prerequisite', () => {
  const opts = { data, period: PERIOD, now: NOW };
  assert.equal(E.checkCourse('CSEN 12', { ...opts, taken: [t('CSEN 11', 'in-progress', 'Spring 2030 Quarter')] }).state, 'ok');
  assert.equal(E.checkCourse('CSEN 12', { ...opts, taken: [t('CSEN 11', 'credit')] }).state, 'ok');
  assert.equal(E.checkCourse('CSEN 12', { ...opts, taken: [t('CSEN 11', 'planned', 'Summer 2030 Quarter')] }).state, 'ok');
  // Registered for the same term: not finished in time.
  assert.equal(E.checkCourse('CSEN 12', { ...opts, taken: [t('CSEN 11', 'planned', PERIOD)] }).state, 'blocked');
});

test('a course already taken or registered is not suggested again', () => {
  const r = E.checkCourse('CSEN 12', { data, taken: [t('CSEN 12', 'done')], period: PERIOD, now: NOW });
  assert.equal(r.state, 'taken');
  assert.equal(R.sameCourse('CSEN 12', 'CSEN 12L'), false);
});

test('class standing uses the year the student will be in that term', () => {
  // Spring 2030: a sophomore now is a junior in Fall 2030, but not in Spring 2030.
  assert.equal(E.yearIn('Fall 2030 Quarter', 'sophomore', NOW), 3);
  assert.equal(E.yearIn('Spring 2030 Quarter', 'sophomore', NOW), 2);
  assert.equal(E.checkCourse('CSEN 192', { data, period: 'Fall 2030 Quarter', year: 'sophomore', now: NOW }).state, 'ok');
  const now = E.checkCourse('CSEN 192', { data, period: 'Spring 2030 Quarter', year: 'sophomore', now: NOW });
  assert.equal(now.state, 'blocked');
  assert.equal(now.reason, 'Needs junior standing');
  assert.equal(E.checkCourse('CSEN 192', { data, period: PERIOD, now: NOW }).state, 'check');
});

test('prerequisites that need reading are shown, never hidden; unknown courses are fine', () => {
  assert.equal(E.checkCourse('PSYC 51', { data, period: PERIOD, now: NOW }).state, 'check');
  assert.equal(E.checkCourse('ENGR 1', { data, period: PERIOD, now: NOW }).state, 'ok');
  assert.equal(E.checkCourse('XYZ 1', { data, period: PERIOD, now: NOW }).state, 'ok');
  assert.equal(E.checkCourse('CSEN 12', { data: null, period: PERIOD, now: NOW }).state, 'ok');
  assert.equal(E.catalogUnits(data, 'PHYS 32'), 5);
});

// ---- preferences ----

function section(id, when, { format = 'Lecture', tags } = {}) {
  const [course, num] = id.split('-');
  const row = {
    'Course Section': `${course}-${num} - Example`,
    'Section Status': 'Open',
    'Instructional Format': format,
    'Meeting Patterns': when,
    'Academic Period': PERIOD,
    'Enrolled/Capacity': '10/30',
  };
  if (tags) row['Course Tags'] = tags.join('\n');
  return S.normalizeSection(row);
}

test('describes what breaks a preference', () => {
  const s = section('ABC 1-1', 'M W F | 8:00 AM - 9:05 AM');
  assert.deepEqual(S.prefIssues([s], { earliest: 9 * 60, daysOff: ['F'] }), ['starts 8:00 AM', 'meets Friday']);
  assert.deepEqual(S.prefIssues([s], null), []);
  assert.deepEqual(S.prefIssues([section('ABC 1-2', 'T Th | 6:00 PM - 7:40 PM')], { latest: 17 * 60 }), ['ends 7:40 PM']);
});

test('options outside the preferences are left out when others fit', () => {
  const known = [section('ABC 1-1', 'M W F | 8:00 AM - 9:05 AM'), section('ABC 1-2', 'M W F | 11:45 AM - 12:50 PM')];
  const options = S.findCourseOptions({ course: 'ABC 1', period: PERIOD, formats: ['Lecture'], known, fixed: [], prefs: { earliest: 9 * 60 } });
  assert.deepEqual(options.map((o) => o.sections[0].section), ['2']);
  assert.equal(options.outsidePrefs, 1);
});

test('when nothing fits the preferences, the closest options are still shown, labelled', () => {
  const known = [section('ABC 1-1', 'M W F | 8:00 AM - 9:05 AM')];
  const options = S.findCourseOptions({ course: 'ABC 1', period: PERIOD, formats: ['Lecture'], known, fixed: [], prefs: { earliest: 9 * 60 } });
  assert.equal(options.length, 1);
  assert.deepEqual(options[0].prefIssues, ['starts 8:00 AM']);
  assert.equal(options.outsidePrefs, 0);
});

test('backups the student cannot take are hidden and listed with the reason', () => {
  const plan = [section('ABC 1-1', 'M W F | 9:15 AM - 10:20 AM', { tags: ['Core: Arts'] })];
  plan[0].status = 'Closed';
  const known = [
    ...plan,
    section('DEF 2-1', 'T Th | 10:00 AM - 11:40 AM', { tags: ['Core: Arts'] }),
    section('GHI 3-1', 'T Th | 2:00 PM - 3:40 PM', { tags: ['Core: Arts'] }),
  ];
  const eligible = (course) => (course === 'GHI 3' ? { state: 'blocked', reason: 'Needs GHI 2' } : { state: 'ok' });
  const [r] = S.analyzePlan({ plan, registered: null, known, eligible });
  assert.deepEqual(r.tagOptions.map((o) => o.course), ['DEF 2']);
  assert.deepEqual(r.hidden, [{ course: 'GHI 3', state: 'blocked', reason: 'Needs GHI 2' }]);
});

test('taking a class means its one-way prerequisites are done', () => {
  const taken = [t('MATH 12', 'in-progress'), t('CSEN 12', 'planned', 'Winter 2031 Quarter')];
  const implied = E.impliedCredits(taken, scu).map((x) => x.course);
  assert.ok(implied.includes('MATH 11'), 'MATH 12 needs MATH 11');
  assert.ok(implied.includes('CSEN 11'), 'CSEN 12 needs CSEN 11');
  assert.ok(!implied.includes('MATH 12'), 'already there');
  // "CSEN 12 or CSCI 61" has two ways in, so neither is assumed.
  assert.ok(!E.impliedCredits([t('CSEN 79', 'done')], scu).some((x) => x.course === 'CSEN 12' || x.course === 'CSCI 61'));
});

test('prerequisite text: typographic minus, cross-listed courses, "C- or better" is not a choice', () => {
  assert.deepEqual(parsePrereq('A grade of C− or better in CSCI 10 or equivalent, and a grade of C− or better in MATH 53', 'CSCI').all,
    [['CSCI 10'], ['MATH 53']]);
  assert.deepEqual(parsePrereq('ECEN/CSEN 21 and ECEN 50 with a grade of C- or better', 'ECEN').all,
    [['ECEN 21', 'CSEN 21'], ['ECEN 50']]);
});

test('a prerequisite to read that names none of your classes, or senior design, waits for later', () => {
  const d = { courses: {
    'CSEN 11': { u: 4, p: 'programming experience or a course such as CSEN 10 or CSCI 10', m: ['CSEN 10', 'CSCI 10'] },
    'ECON 170': { u: 4, p: 'Declared economics major and ECON 113', m: ['ECON 113'] },
  } };
  const opts = { data: d, period: PERIOD, now: NOW };
  assert.equal(E.checkCourse('CSEN 11', { ...opts, taken: [t('CSEN 10', 'done')] }).unlikely, undefined);
  const econ = E.checkCourse('ECON 170', { ...opts, taken: [t('CSEN 10', 'done')] });
  assert.equal(econ.state, 'check');
  assert.equal(econ.unlikely, true);
  assert.equal(E.checkCourse('ENGR 194', { ...opts, year: 'first-year' }).unlikely, true);
  assert.equal(E.checkCourse('ENGR 194', { ...opts, year: 'junior' }).state, 'ok', 'a junior now is a senior in Fall 2030');
});
