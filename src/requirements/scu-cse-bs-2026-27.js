// Santa Clara University: B.S. in Computer Science and Engineering, 2026-27 catalog.
// Source: SCU Undergraduate Bulletin 2026-27, Chapter 5, Computer Science and Engineering.
// https://www.scu.edu/bulletin/undergraduate/chapter-5-school-of-engineering/computer-science-and-engineering.html
//
// How requirements are written (see src/lib/requirements.js):
//   all:    every course listed. An inner list means "any one of these", e.g. ['ECEN 21', 'CSEN 21'].
//   choose: N different courses from the list. { subject, min, max } means a number range.
//   manual: can't be checked automatically; the panel says to check with an advisor.
// Labs ("associated labs") are not listed separately unless the Bulletin lists them.
// The University Core Curriculum is not included here.
(function (root) {
  'use strict';

  const program = {
    id: 'scu-cse-bs-2026-27',
    school: 'scu',
    name: 'Computer Science and Engineering (BS)',
    catalogYear: '2026-27',
    // How Workday names this program on View My Courses and saved schedules.
    workdayNames: ['Computer Science and Engineering Major (BS)'],
    source: 'https://www.scu.edu/bulletin/undergraduate/chapter-5-school-of-engineering/computer-science-and-engineering.html',
    totalUnits: 182,
    requirements: [
      { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },

      { id: 'math-core', group: 'Mathematics', label: 'MATH 11–14 and AMTH 108', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 108'] },
      { id: 'math-choice', group: 'Mathematics', label: 'One of MATH 53, CSCI 166, AMTH 118', choose: 1, from: ['MATH 53', 'CSCI 166', 'AMTH 118'] },
      {
        id: 'amth-106', group: 'Mathematics', label: 'AMTH 106 or an approved substitute', choose: 1,
        from: ['AMTH 106', { subject: 'MATH', min: 101, max: 178 }],
        note: 'Other advisor-approved math or science electives can count. A CHEM 11 replacement can count here if it is not already replacing CHEM 11.',
      },

      {
        id: 'chem', group: 'Natural science', label: 'CHEM 11 or an approved replacement', choose: 1,
        from: ['CHEM 11', 'CHEM 11T', 'BIOL 18', 'ENVS 21', 'PHYS 34'],
        note: 'AP Biology or AP Environmental Science (score 4 or 5) also counts: type it in the Add credit box.',
      },
      { id: 'phys', group: 'Natural science', label: 'PHYS 31, 32, 33', all: ['PHYS 31', 'PHYS 32', 'PHYS 33'] },

      { id: 'engr', group: 'Engineering', label: 'ENGR 1 and ENGR 1L', all: ['ENGR 1', 'ENGR 1L'] },
      { id: 'ecen', group: 'Engineering', label: 'ECEN 21 (or CSEN 21), ECEN 50, ECEN 153', all: [['ECEN 21', 'CSEN 21'], 'ECEN 50', 'ECEN 153'] },
      {
        id: 'csen-core', group: 'Computer science and engineering', label: 'CSEN core',
        all: ['CSEN 10', 'CSEN 11', 'CSEN 12', ['CSEN 19', 'MATH 51'], 'CSEN 20', 'CSEN 79', 'CSEN 122', 'CSEN 146', 'CSEN 171', 'CSEN 174', 'CSEN 175', 'CSEN 177', 'CSEN 179'],
        note: 'CSEN 10 can be replaced by demonstrated programming proficiency. CSEN 19 is also listed as MATH 51.',
      },
      {
        id: 'senior-design', group: 'Computer science and engineering', label: 'Senior design: CSEN 192, 194, 195, 196',
        all: ['CSEN 192', ['CSEN 194', 'ENGR 194'], ['CSEN 195', 'ENGR 195'], ['CSEN 196', 'ENGR 196']],
      },
      {
        id: 'electives', group: 'Computer science and engineering', label: '3 upper-division electives (12+ units)', choose: 3,
        from: [{ subject: 'CSEN', min: 101, max: 180 }, 'ECEN 115', 'ECEN 133'],
        note: 'Chosen in an emphasis area with your advisor. 6 units of CSEN 193 or 4 units of CSEN 199 can count as one elective, and at most one upper-division course from another department, with advisor approval.',
      },

      {
        id: 'enrichment', group: 'Educational enrichment', label: 'Educational enrichment', manual: true,
        note: 'One of: 8+ units of study abroad; starting the BS/MS and finishing 12 units of it; 6+ units of CSEN 193 research; or 12+ advisor-approved units in one theme or department.',
      },
    ],
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = program;
  else {
    root.SRH = root.SRH || {};
    (root.SRH.programs = root.SRH.programs || []).push(program);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
