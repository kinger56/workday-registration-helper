// Santa Clara University: the School of Engineering's sample 4-year course plans, used to
// lay out the major map by year and quarter. Copied by hand from the PDFs linked on
// https://www.scu.edu/engineering/current-student-resources/current-undergraduate-students/advising-resources/major-four-year-plans/
//
// Each entry: { y: year 1-4, q: 'Fall' | 'Winter' | 'Spring' | null (any quarter that year),
//   course: 'MATH 11', or slot: 'University Core' (a placeholder, not a course),
//   alts: other courses that fill the same spot, req: the requirement id a slot fills,
//   order: true when the plan says these can be taken in any order that year }.
// Where the plan says "any order", the quarter here follows SCU's earlier (2015) plan.
(function (root) {
  'use strict';
  const PAGE = 'https://www.scu.edu/engineering/current-student-resources/current-undergraduate-students/advising-resources/major-four-year-plans/';

  const core = (y, q, label = 'University Core') => ({ y, q, slot: label });
  const plans = {
    'scu-cse-bs-2026-27': {
      title: 'Sample 4-Year Course Plan for Computer Science & Engineering',
      source: 'https://www.scu.edu/media/school-of-engineering/pdfs/CSECoursePlan-Standard.pdf',
      page: PAGE,
      updated: '2024-01-16',
      notes: [
        'Students with previous programming experience may replace CSEN 10 with a free elective.',
        'An RTC 1 course such as ENGR 16 is recommended during the sophomore year.',
        'An Ethics course such as ENGR 19 is recommended during the junior year.',
      ],
      terms: [
        // Year 1
        core(1, 'Fall', 'Core: CTW 1'), { y: 1, q: 'Fall', course: 'MATH 11' }, { y: 1, q: 'Fall', course: 'CHEM 11', alts: ['CHEM 11T', 'BIOL 18', 'ENVS 21', 'PHYS 34'] }, { y: 1, q: 'Fall', course: 'CSEN 10' },
        core(1, 'Winter', 'Core: CTW 2'), { y: 1, q: 'Winter', course: 'MATH 12' }, { y: 1, q: 'Winter', course: 'PHYS 31' }, { y: 1, q: 'Winter', course: 'CSEN 11' },
        { y: 1, q: 'Spring', course: 'CSEN 19', alts: ['MATH 51'] }, { y: 1, q: 'Spring', course: 'MATH 13' }, { y: 1, q: 'Spring', course: 'PHYS 32' }, { y: 1, q: 'Spring', course: 'CSEN 12' },
        { y: 1, q: null, course: 'ENGR 1' }, { y: 1, q: null, course: 'ENGR 1L' },
        // Year 2
        core(2, 'Fall', 'Core: C&I 1'), { y: 2, q: 'Fall', course: 'MATH 14' }, { y: 2, q: 'Fall', course: 'PHYS 33' }, { y: 2, q: 'Fall', course: 'ECEN 21', alts: ['CSEN 21'], order: true },
        core(2, 'Winter', 'Core: C&I 2'), { y: 2, q: 'Winter', course: 'AMTH 106', req: 'amth-106' }, { y: 2, q: 'Winter', course: 'AMTH 108' }, { y: 2, q: 'Winter', course: 'CSEN 79', order: true },
        core(2, 'Spring', 'Core (RTC 1, e.g. ENGR 16)'), { y: 2, q: 'Spring', course: 'MATH 53', alts: ['CSCI 166', 'AMTH 118'] }, { y: 2, q: 'Spring', course: 'ECEN 50' }, { y: 2, q: 'Spring', course: 'CSEN 20', order: true },
        // Year 3
        core(3, 'Fall', 'Core (Ethics, e.g. ENGR 19)'), { y: 3, q: 'Fall', course: 'CSEN 171' }, { y: 3, q: 'Fall', slot: 'CSE elective', req: 'electives' }, { y: 3, q: 'Fall', course: 'CSEN 177', order: true },
        core(3, 'Winter'), { y: 3, q: 'Winter', course: 'ECEN 153' }, { y: 3, q: 'Winter', slot: 'CSE elective', req: 'electives' }, { y: 3, q: 'Winter', course: 'CSEN 146', order: true },
        core(3, 'Spring'), { y: 3, q: 'Spring', course: 'ENGL 181' }, { y: 3, q: 'Spring', slot: 'CSE elective', req: 'electives' }, { y: 3, q: 'Spring', course: 'CSEN 179', order: true },
        // Year 4
        core(4, 'Fall'), { y: 4, q: 'Fall', slot: 'Enrichment elective' }, { y: 4, q: 'Fall', course: 'CSEN 174' }, { y: 4, q: 'Fall', course: 'CSEN 194', alts: ['ENGR 194'] },
        core(4, 'Winter'), { y: 4, q: 'Winter', slot: 'Enrichment elective' }, { y: 4, q: 'Winter', course: 'CSEN 175' }, { y: 4, q: 'Winter', course: 'CSEN 195', alts: ['ENGR 195'] },
        { y: 4, q: 'Spring', slot: 'Enrichment elective' }, { y: 4, q: 'Spring', slot: 'Enrichment elective' }, { y: 4, q: 'Spring', course: 'CSEN 122' }, { y: 4, q: 'Spring', course: 'CSEN 196', alts: ['ENGR 196'] },
      ],
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = plans;
  else {
    root.SRH = root.SRH || {};
    root.SRH.fourYearPlans = Object.assign(root.SRH.fourYearPlans || {}, plans);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
