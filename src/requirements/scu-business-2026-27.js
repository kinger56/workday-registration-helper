// Santa Clara University, Leavey School of Business majors (B.S. in Commerce), 2026-27 catalog.
// Source: SCU Undergraduate Bulletin 2026-27, Chapter 4. Each program links its own page.
// Every major includes the Leavey School of Business core (from the chapter's
// "Undergraduate Degrees" page). The rest of the University Core is not included.
// Individual Studies is designed per student, so it has no entry.
(function (root) {
  'use strict';
  const BULLETIN = 'https://www.scu.edu/bulletin/undergraduate/chapter-4-leavey-school-of-business/';
  const year = '2026-27';
  const range = (subject, min, max, except) => ({ subject, min, max, ...(except ? { except } : {}) });
  const nums = (subject, list) => list.map((n) => `${subject} ${n}`);

  // The Leavey School of Business core. `informationSystems` and `dataAnalysis`
  // differ by major, and a major can drop the information-systems course when a
  // course in the major itself satisfies it.
  function businessCore({ informationSystems = ['OMIS 34'], dataAnalysis = ['OMIS 40', 'OMIS 41'], isNote } = {}) {
    const reqs = [
      { id: 'lsb-math', group: 'Business core', label: 'MATH 30 or MATH 11', choose: 1, from: ['MATH 30', 'MATH 11', 'MATH 35'], note: 'MATH 35 counts for business majors with a second major in the life sciences.' },
      { id: 'lsb-intro', group: 'Business core', label: 'BUSN 70, OMIS 15, BUSN 85', all: ['BUSN 70', 'OMIS 15', 'BUSN 85'] },
      { id: 'lsb-econ', group: 'Business core', label: 'ECON 1, 2, 3', all: ['ECON 1', 'ECON 2', 'ECON 3'] },
      {
        id: 'lsb-leadership', group: 'Business core', label: 'MGMT 71, 72, 196', all: ['MGMT 71', 'MGMT 72', 'MGMT 196'],
        note: 'External transfer students with 44+ transferable units take MGMT 174 instead.',
      },
      { id: 'lsb-accounting', group: 'Business core', label: 'ACTG 11, 12', all: ['ACTG 11', 'ACTG 12'] },
      { id: 'lsb-data', group: 'Business core', label: `Data analysis: ${dataAnalysis.join(', ')}`, all: dataAnalysis },
    ];
    if (informationSystems.length) {
      reqs.push({ id: 'lsb-is', group: 'Business core', label: `Information systems: ${informationSystems.join(' or ')}`, choose: 1, from: informationSystems, ...(isNote ? { note: isNote } : {}) });
    }
    reqs.push(
      { id: 'lsb-upper', group: 'Business core', label: 'FNCE 121, MGMT 160, MKTG 181, OMIS 108', all: ['FNCE 121', 'MGMT 160', 'MKTG 181', 'OMIS 108'] },
      { id: 'lsb-writing', group: 'Business core', label: 'BUSN 179 (advanced writing)', all: [['BUSN 179', 'MKTG 179']] },
      { id: 'lsb-capstone', group: 'Business core', label: 'MGMT 162 (capstone, senior year)', all: ['MGMT 162'] }
    );
    return reqs;
  }

  const make = (id, name, page, workdayName, major, coreOptions) => ({
    id: `scu-${id}-${year}`, school: 'scu', name, catalogYear: year,
    workdayNames: [workdayName], source: BULLETIN + page, checked: false,
    requirements: [...businessCore(coreOptions), ...major],
  });

  const accountingCore = ['ACTG 120', 'ACTG 130', 'ACTG 131', 'ACTG 132', 'ACTG 135', 'ACTG 136', 'ACTG 138'];

  const programs = [
    make('accounting-bsc', 'Accounting (BS in Commerce)', 'accounting.html', 'Accounting Major (BSC)', [
      { id: 'major', group: 'Accounting', label: 'ACTG 120, 130, 131, 132, 134, 135, 136, 138', all: [...accountingCore.slice(0, 4), 'ACTG 134', ...accountingCore.slice(4)] },
    ], { informationSystems: [], isNote: null }),

    make('ais-bsc', 'Accounting and Information Systems (BS in Commerce)', 'information-systems-and-analytics.html', 'Accounting and Information Systems Major (BSC)', [
      { id: 'accounting', group: 'Accounting', label: 'ACTG 120, 130, 131, 132, 135, 136, 138', all: accountingCore },
      { id: 'omis', group: 'Information systems', label: 'OMIS 30 (or 31), 105, 106, ACTG 155 (or OMIS 150)', all: [['OMIS 30', 'OMIS 31'], 'OMIS 105', 'OMIS 106', ['ACTG 155', 'OMIS 150']], note: 'Register for ACTG 155 if you plan to take the CPA exam.' },
      { id: 'elective', group: 'Information systems', label: 'One of OMIS 107, 111, 113, 114, 120, 121, 135, 137', choose: 1, from: nums('OMIS', [107, 111, 113, 114, 120, 121, 135, 137]) },
    ], { informationSystems: [] }),

    make('business-analytics-bsc', 'Business Analytics (BS in Commerce)', 'information-systems-and-analytics.html', 'Business Analytics Major (BSC)', [
      { id: 'major', group: 'Business analytics', label: 'OMIS 30, 109, 115, 163, 164', all: nums('OMIS', [30, 109, 115, 163, 164]) },
      {
        id: 'electives', group: 'Business analytics', label: '2 electives', choose: 2,
        from: ['ACTG 134', 'ACTG 155', 'OMIS 105', 'OMIS 112', 'OMIS 113', 'OMIS 114', 'OMIS 118', 'ECON 173', 'ECON 174', 'FNCE 146', 'MKTG 182', 'MKTG 192'],
        note: 'A course can\'t count toward two programs in the department (e.g. a major and a minor).',
      },
    ]),

    make('mis-bsc', 'Management Information Systems (BS in Commerce)', 'information-systems-and-analytics.html', 'Management Information Systems Major (BSC)', [
      { id: 'major', group: 'Management information systems', label: 'OMIS 30, 105, 106, 107', all: nums('OMIS', [30, 105, 106, 107]) },
      { id: 'electives', group: 'Management information systems', label: '3 electives', choose: 3, from: nums('OMIS', [111, 112, 113, 114, 116, 117, 118, 120, 121, 135, 137, 150]) },
    ], { informationSystems: [] }),

    make('economics-bsc', 'Economics (BS in Commerce)', 'economics.html', 'Economics Major (BSC)', [
      { id: 'calc', group: 'Economics', label: 'MATH 30 and 31, or MATH 11, 12, 13', options: [['MATH 30', 'MATH 31'], ['MATH 11', 'MATH 12', 'MATH 13']], shared: true },
      { id: 'stats', group: 'Economics', label: 'MATH 8, OMIS 40, MATH 122 or AMTH 108', choose: 1, from: ['MATH 8', 'OMIS 40', 'MATH 122', 'AMTH 108'], shared: true },
      { id: 'theory', group: 'Economics', label: 'ECON 113, 114, 115', all: ['ECON 113', 'ECON 114', 'ECON 115'] },
      { id: 'econ-181', group: 'Economics', label: 'ECON 181 or 182', choose: 1, from: ['ECON 181', 'ECON 182'] },
      {
        id: 'electives', group: 'Economics', label: '3 upper-division economics electives', choose: 3, from: [range('ECON', 100, 199)],
        note: 'At least two taken after ECON 113 and 115.',
      },
    ], { dataAnalysis: ['OMIS 40', 'ECON 41', 'ECON 42'] }),

    make('finance-bsc', 'Finance (BS in Commerce)', 'finance.html', 'Finance Major (BSC)', [
      { id: 'major', group: 'Finance', label: 'FNCE 124, 125', all: ['FNCE 124', 'FNCE 125'] },
      { id: 'math', group: 'Finance', label: 'MATH 12, MATH 31 or FNCE 186', choose: 1, from: ['MATH 12', 'MATH 31', 'FNCE 186'] },
      {
        id: 'electives', group: 'Finance', label: '4 upper-division finance electives', choose: 4, from: [range('FNCE', 100, 199, [118, 127, 129, 131])],
        note: 'FNCE 186 also counts as one of these if not used above. FNCE 118, 127, 129 and 131 don\'t count.',
      },
    ]),

    make('management-bsc', 'Management (BS in Commerce)', 'management.html', 'Management Major (BSC)', [
      { id: 'major', group: 'Management', label: 'MGMT 161', all: ['MGMT 161'] },
      {
        id: 'electives', group: 'Management', label: '4 management electives', choose: 4,
        from: [...nums('MGMT', [110, 113, 132, 134, 164, 165, 166, 168, 169, 170, 171, 172, 173, 175, 176, 177, 178, 179, 180, 197, 199]), 'MGMT 198', 'MGMT 198E'],
      },
    ]),

    make('marketing-bsc', 'Marketing (BS in Commerce)', 'marketing.html', 'Marketing Major (BSC)', [
      { id: 'major', group: 'Marketing', label: 'MKTG 182, 183', all: ['MKTG 182', 'MKTG 183'], note: 'Recommended in junior year, before electives.' },
      {
        id: 'electives', group: 'Marketing', label: '3 marketing electives', choose: 3,
        from: nums('MKTG', [165, 173, 174, 175, 177, 178, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194]),
        note: 'Optional emphases: Business and Technology (MKTG 185, 187 strongly recommended) or Consumer and Channel (MKTG 165, 175, 186 strongly recommended), or your own with your advisor. MKTG 198 doesn\'t count as an elective.',
      },
    ]),
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = programs;
  else {
    root.SRH = root.SRH || {};
    (root.SRH.programs = root.SRH.programs || []).push(...programs);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
