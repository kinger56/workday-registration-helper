// Santa Clara University, College of Arts and Sciences majors, 2026-27 catalog.
// Source: SCU Undergraduate Bulletin 2026-27, Chapter 3. Each program links its own page.
// Format: see src/requirements/README.md. Optional emphases are not included.
// The University Core Curriculum is not included. Individual Studies is designed per
// student, so it has no entry.
(function (root) {
  'use strict';
  const BULLETIN = 'https://www.scu.edu/bulletin/undergraduate/chapter-3-college-of-arts-and-sciences/';
  const year = '2026-27';
  const range = (subject, min, max, except) => ({ subject, min, max, ...(except ? { except } : {}) });
  const nums = (subject, list) => list.map((n) => `${subject} ${n}`);
  const make = (id, name, page, workdayName, requirements) => ({
    id: `scu-${id}-${year}`, school: 'scu', name, catalogYear: year,
    workdayNames: [workdayName], source: BULLETIN + page, checked: false, requirements,
  });
  const programs = [];

  // ================= Social sciences (B.S.) =================

  programs.push(make('anthropology-bs', 'Anthropology (BS)', 'anthropology.html', 'Anthropology Major (BS)', [
    {
      id: 'core', group: 'Anthropology', label: 'ANTH 1, 2, 3, one of 4–7 or 12A, 50, 110, 114, 198',
      all: ['ANTH 1', 'ANTH 2', 'ANTH 3', ['ANTH 4', 'ANTH 5', 'ANTH 6', 'ANTH 7', 'ANTH 12A'], ['ANTH 50', 'ENVS 50'], 'ANTH 110', 'ANTH 114', 'ANTH 198'],
    },
    { id: 'stats', group: 'Methods', label: 'Statistics: MATH 8, BIOL 160 (ENVS 110), PSYC 105 or POLI 101', choose: 1, from: ['MATH 8', 'BIOL 160', 'ENVS 110', 'PSYC 105', 'POLI 101'] },
    { id: 'methods-1', group: 'Methods', label: 'Methods 1: ANTH 111, 112 or 113', choose: 1, from: ['ANTH 111', 'ANTH 112', 'ANTH 113'] },
    {
      id: 'methods-2', group: 'Methods', label: 'Methods 2', choose: 1,
      from: ['ENVS 116', 'ENVS 116A', 'ETHN 165', 'PHSC 50', 'PSYC 105', 'BIOL 160', 'ENVS 110', 'GNSX 102', 'ANTH 111', 'ANTH 112', 'ANTH 113'],
      note: 'Or another ANTH Methods 1 course. BIOL 160 / ENVS 110 counts here only in addition to MATH 8.',
    },
    {
      id: 'upper', group: 'Upper-division', label: '6 upper-division courses in three areas', choose: 6,
      from: [range('ANTH', 130, 179), ...nums('ANTH', [184, 185, 186, 187, 188, 189])],
      note: 'All three areas must be represented: archaeology (ANTH 140–149, 173, 186, 189), biological anthropology (ANTH 130–139), cultural anthropology (ANTH 150–179, 184, 185, 187, 188).',
    },
  ]));

  programs.push(make('child-studies-bs', 'Child Studies (BS)', 'child-studies.html', 'Child Studies Major (BS)', [
    { id: 'chst', group: 'Child studies', label: 'CHST core', all: nums('CHST', [3, 4, 5, 6, 11, 12, 75, 100, 101, 102, 104, 106, 180, 181, 182]) },
    { id: 'psyc', group: 'Child studies', label: 'PSYC 2, 185', all: ['PSYC 2', 'PSYC 185'] },
    {
      id: 'elective', group: 'Child studies', label: 'One elective', choose: 1,
      from: ['CHST 66', 'CHST 109', 'CHST 114', 'CHST 115', 'CHST 154Y', 'CHST 138', 'CHST 190', 'CHST 199', 'ENVS 131', 'PSYC 134', 'PSYC 172'],
      note: 'CHST 138 is recommended.',
    },
  ]));

  programs.push(make('economics-bs', 'Economics (BS)', 'economics.html', 'Economics Major (BS)', [
    { id: 'intro', group: 'Economics', label: 'ECON 1, 2, 3', all: ['ECON 1', 'ECON 2', 'ECON 3'] },
    { id: 'calc', group: 'Mathematics', label: 'MATH 30 and 31, or MATH 11, 12, 13', options: [['MATH 30', 'MATH 31'], ['MATH 11', 'MATH 12', 'MATH 13']] },
    { id: 'stats', group: 'Mathematics', label: 'MATH 8, OMIS 40, MATH 122 or AMTH 108', choose: 1, from: ['MATH 8', 'OMIS 40', 'MATH 122', 'AMTH 108'] },
    { id: 'core', group: 'Economics', label: 'ECON 41, 42, 113, 114, 115', all: ['ECON 41', 'ECON 42', 'ECON 113', 'ECON 114', 'ECON 115'] },
    { id: 'econ-181', group: 'Economics', label: 'ECON 181 or 182', choose: 1, from: ['ECON 181', 'ECON 182'] },
    { id: 'electives', group: 'Economics', label: '5 upper-division economics electives', choose: 5, from: [range('ECON', 100, 199)], note: 'At least two taken after ECON 113 and 115.' },
  ]));

  const ethnAreas = {
    'Community engagement and social movements': [112, 122, 123, 125, '125A', 132, 133, '138A', 142, 149, 153, 160, 163, 166, 171, 174, 175, 196],
    'Race, law, politics and policy': [100, 120, 126, 127, 149, 153, 155, 175, 177, 178, 180],
    'Intersectionality and hybridity': [102, 121, '125A', 129, 141, 151, 152, 154, '154A', 157, 163, 167, 169, 176, 196],
    'Inequality and education': [101, 150, 157, 161, 167, 174],
    'Immigration, transnationalism and globalization': [112, 120, '125A', 126, 127, 138, 170, 171, 172, 178],
    'Social and cultural analysis': [111, 124, 128, 130, '130A', 131, 132, '132A', 135, 136, 137, 139, 141, 144, 145, 160, 162, 164, 166, 168, 172, 175, 176, 196, 197],
  };
  const ethnUpper = [...new Set(Object.values(ethnAreas).flat().map(String))].map((n) => `ETHN ${n}`);
  programs.push(make('ethnic-studies-bs', 'Ethnic Studies (BS)', 'ethnic-studies.html', 'Ethnic Studies Major (BS)', [
    { id: 'intro', group: 'Ethnic studies', label: 'ETHN 5', all: ['ETHN 5'] },
    { id: 'foundations', group: 'Ethnic studies', label: 'Two of ETHN 10, 20, 30, 40, 80', choose: 2, from: nums('ETHN', [10, 20, 30, 40, 80]) },
    {
      id: 'breadth', group: 'Ethnic studies', label: 'One breadth elective', choose: 1,
      from: ['ANTH 86', 'ANTH 90', 'DANC 62', 'ENGL 35', 'ENGL 35G', 'ENGL 36', 'ENGL 37', 'ENGL 38', 'ENGL 39', 'ENGL 69AM',
        ...nums('ETHN', [11, 13, 21, 22, 25, 35, 36, 38, 41, 50, 51, '54A', 55, 56, 58, 59, 65, 69, 70, 75, 81, 90, 91, 95, 96]),
        'MUSC 20', 'TESP 59', 'THTR 14', 'THTR 65'],
    },
    {
      id: 'upper', group: 'Upper-division', label: '6 upper-division courses from at least 4 areas', choose: 6, from: ethnUpper,
      note: `No course counts for more than one area. Areas: ${Object.entries(ethnAreas).map(([k, v]) => `${k} (ETHN ${v.join(', ')})`).join('; ')}.`,
    },
    { id: 'upper-elective', group: 'Upper-division', label: 'One more upper-division elective', choose: 1, from: [range('ETHN', 100, 199)], note: 'Or a course from an approved list in another department.' },
    { id: 'capstone-methods', group: 'Capstone', label: 'ETHN 165', all: ['ETHN 165'] },
    { id: 'capstone', group: 'Capstone', label: 'A seminar (ETHN 184–188) or ETHN 198', choose: 1, from: nums('ETHN', [184, 185, 186, 187, 188, 198]) },
  ]));

  programs.push(make('political-science-bs', 'Political Science (BS)', 'political-science.html', 'Political Science Major (BS)', [
    { id: 'math', group: 'Mathematics', label: 'MATH 8, 11, 30 or 35 (MATH 8 preferred)', choose: 1, from: ['MATH 8', 'MATH 11', 'MATH 30', 'MATH 35'] },
    { id: 'core', group: 'Political science', label: 'POLI 1, 2, 25, 30, 40 (or ECON 1 or 2), 99', all: ['POLI 1', 'POLI 2', 'POLI 25', 'POLI 30', ['POLI 40', 'ECON 1', 'ECON 2'], 'POLI 99'] },
    {
      id: 'upper', group: 'Upper-division', label: '7 upper-division political science courses', choose: 7, from: [range('POLI', 100, 199)],
      note: 'Including one lecture course from four of five subfields (US politics, comparative, international relations, political philosophy, applied quantitative methods), two electives (one may be a 5-unit internship), and a senior seminar. Honors students follow the Honors Program rules.',
    },
  ]));

  programs.push(make('psychology-bs', 'Psychology (BS)', 'psychology.html', 'Psychology Major (BS)', [
    { id: 'core', group: 'Psychology', label: 'PSYC 1, 2, 51, 52, 53; MATH 8', all: ['PSYC 1', 'PSYC 2', 'PSYC 51', 'PSYC 52', 'PSYC 53', 'MATH 8'] },
    { id: 'math', group: 'Mathematics', label: 'MATH 6, 11 or 35', choose: 1, from: ['MATH 6', 'MATH 11', 'MATH 35'] },
    { id: 'bio', group: 'Areas', label: 'Biological: PSYC 165, 166, 167 or 169', choose: 1, from: nums('PSYC', [165, 166, 167, 169]) },
    { id: 'dev', group: 'Areas', label: 'Developmental: PSYC 172, 184, 185 or 196', choose: 1, from: nums('PSYC', [172, 184, 185, 196]) },
    { id: 'applied', group: 'Areas', label: 'Applied: PSYC 115, 117, 134, 140, 157 or 190', choose: 1, from: nums('PSYC', [115, 117, 134, 140, 157, 190]) },
    { id: 'social', group: 'Areas', label: 'Socio-cultural/personality: PSYC 150, 160 or 162', choose: 1, from: nums('PSYC', [150, 160, 162]) },
    { id: 'cognition', group: 'Areas', label: 'Learning/cognition/perception: PSYC 120, 130, 131 or 138', choose: 1, from: nums('PSYC', [120, 130, 131, 138]) },
    {
      id: 'advanced', group: 'Areas', label: 'One advanced topics course', choose: 1,
      from: nums('PSYC', ['111AT', '116AT', '118AT', '132AT', '133AT', '141AT', '151AT', '154AT', '168AT', '175AT', '178AT', '199A']),
    },
    { id: 'upper', group: 'Upper-division', label: '3 more upper-division psychology courses', choose: 3, from: [range('PSYC', 100, 199)], note: 'Must be approved courses; advanced topics (AT) courses can\'t be used here.' },
  ]));

  programs.push(make('sociology-bs', 'Sociology (BS)', 'sociology.html', 'Sociology Major (BS)', [
    { id: 'core', group: 'Sociology', label: 'SOCI 1, 35, 118, 119, 120, 198', all: nums('SOCI', [1, 35, 118, 119, 120, 198]) },
    { id: 'theory', group: 'Sociology', label: 'SOCI 121 or 122', choose: 1, from: ['SOCI 121', 'SOCI 122'] },
    {
      id: 'electives', group: 'Electives', label: '8 sociology electives', choose: 8, from: [range('SOCI', 100, 199), ...nums('SOCI', [26, 30, 33, 49, 60, 65, 91, 99])],
      note: 'All 8 upper-division, or 7 upper-division plus one of SOCI 26, 30, 33, 49, 60, 65, 91, 99.',
    },
  ]));

  // ================= Natural sciences (B.S.) =================

  const biolNums = (list) => list.map((n) => `BIOL ${n}`);
  const physSeries = { id: 'physics', group: 'Physics', label: 'PHYS 11, 12, 13 or PHYS 31, 32, 33', options: [['PHYS 11', 'PHYS 12', 'PHYS 13'], ['PHYS 31', 'PHYS 32', 'PHYS 33']] };

  programs.push(make('biology-bs', 'Biology (BS)', 'biology.html', 'Biology Major (BS)', [
    { id: 'intro', group: 'Biology', label: 'BIOL 1A, 1B, 1C, 101', all: ['BIOL 1A', 'BIOL 1B', 'BIOL 1C', 'BIOL 101'] },
    { id: 'chem', group: 'Chemistry', label: 'CHEM 11, 12, 31, 32, 33', all: nums('CHEM', [11, 12, 31, 32, 33]) },
    physSeries,
    { id: 'math', group: 'Mathematics', label: 'MATH 35 and 36 (recommended) or MATH 11 and 12', options: [['MATH 35', 'MATH 36'], ['MATH 11', 'MATH 12']] },
    { id: 'cmb', group: 'Upper-division themes', label: 'Cell and molecular biology (with lab)', choose: 1, from: biolNums([110, 112, 113, 115, 122, 174, 175]) },
    { id: 'eeb', group: 'Upper-division themes', label: 'Ecology, evolution and biodiversity (with lab)', choose: 1, from: biolNums([120, 134, 151, 156, 158, 165, 173, 180, 181]) },
    { id: 'mod', group: 'Upper-division themes', label: 'Biological modeling (with lab)', choose: 1, from: biolNums([117, 160, 170, 172, 178]) },
    {
      id: 'electives', group: 'Upper-division electives', label: '4 upper-division electives', choose: 4,
      from: [...biolNums([110, 112, 113, 115, 122, 174, 175, 120, 134, 151, 156, 158, 165, 173, 180, 181, 117, 160, 170, 172, 178, 102, 169, 171,
        104, '114AW', 116, 123, 124, '142AW', 144, 176, 177, 191, 198, 105, 106, 111, 119, 145, 153, 164, 179, 189]), 'CHEM 141', 'CHEM 142'],
      note: 'From theme or specialty courses; at least two with a lab. One Justice and Equity in Science course (BIOL 102, 169, 171) is strongly recommended. BIOL 198 needs a faculty mentor.',
    },
  ]));

  // Chemistry and biochemistry: five degrees share most of their requirements.
  const chemCommon = [
    { id: 'gen-chem', group: 'Chemistry', label: 'CHEM 11 and 12, or CHEM 14', options: [['CHEM 11', 'CHEM 12'], ['CHEM 14']] },
    { id: 'chem-lower', group: 'Chemistry', label: 'CHEM 15, 31, 32, 33, 50', all: nums('CHEM', [15, 31, 32, 33, 50]) },
    { id: 'seminar', group: 'Chemistry', label: 'Four quarters of CHEM 115 (seminar)', manual: true, note: 'CHEM 115 (0.5 unit) taken in four different quarters.' },
    { id: 'math', group: 'Mathematics', label: 'MATH 11, 12, 13 or MATH 35, 36, 13', options: [['MATH 11', 'MATH 12', 'MATH 13'], ['MATH 35', 'MATH 36', 'MATH 13']] },
  ];
  const chemElectives = (n, extra, note) => ({
    id: 'electives', group: 'Chemistry', label: `${n} upper-division chemistry electives`, choose: n,
    from: [range('CHEM', 100, 199, [115, 182]), ...(extra || [])],
    note: note || 'Any upper-division chemistry course of 3+ units, including CHEM 183 and 184; not CHEM 182.',
  });
  const phys31 = { id: 'physics', group: 'Physics', label: 'PHYS 31, 32, 33', all: ['PHYS 31', 'PHYS 32', 'PHYS 33'] };
  const biochemBio = { id: 'biology', group: 'Biology', label: 'BIOL 1A, 1B, 1C, 175', all: ['BIOL 1A', 'BIOL 1B', 'BIOL 1C', 'BIOL 175'] };
  const biochemElectiveNote = 'Not CHEM 182. One of the two can be BIOL 110, 113, 172, 174 or 178.';
  const biochemBiol = ['BIOL 110', 'BIOL 113', 'BIOL 172', 'BIOL 174', 'BIOL 178'];

  programs.push(make('chemistry-bs', 'Chemistry (BS)', 'chemistry-and-biochemistry.html', 'Chemistry Major (BS)', [
    ...chemCommon,
    { id: 'upper', group: 'Chemistry', label: 'CHEM 102, 111, 141, 151, 152, 154', all: nums('CHEM', [102, 111, 141, 151, 152, 154]) },
    chemElectives(3), physSeries,
  ]));
  programs.push(make('chemistry-acs-bs', 'Chemistry (BS), ACS certified', 'chemistry-and-biochemistry.html', 'Chemistry Major (BS)', [
    ...chemCommon,
    { id: 'upper', group: 'Chemistry', label: 'CHEM 102, 111, 141, 150, 151, 152, 154, 183, 184', all: nums('CHEM', [102, 111, 141, 150, 151, 152, 154, 183, 184]) },
    chemElectives(2), phys31,
  ]));
  programs.push(make('biochemistry-bs', 'Biochemistry (BS)', 'chemistry-and-biochemistry.html', 'Biochemistry Major (BS)', [
    ...chemCommon,
    { id: 'upper', group: 'Chemistry', label: 'CHEM 101, 111, 141, 142, 143, 150, and 151 or 152', all: [...nums('CHEM', [101, 111, 141, 142, 143, 150]), ['CHEM 151', 'CHEM 152']] },
    chemElectives(2, biochemBiol, biochemElectiveNote), physSeries, biochemBio,
  ]));
  programs.push(make('biochemistry-acs-bs', 'Biochemistry (BS), ACS certified', 'chemistry-and-biochemistry.html', 'Biochemistry Major (BS)', [
    ...chemCommon,
    { id: 'upper', group: 'Chemistry', label: 'CHEM 101, 111, 141, 142, 143, 150, 151 or 152, 154, 183, 184', all: [...nums('CHEM', [101, 111, 141, 142, 143, 150]), ['CHEM 151', 'CHEM 152'], 'CHEM 154', 'CHEM 183', 'CHEM 184'] },
    chemElectives(2, biochemBiol, 'One of the two can be BIOL 110, 113, 172, 174 or 178.'), phys31, biochemBio,
  ]));
  programs.push(make('chemistry-ba', 'Chemistry (BA)', 'chemistry-and-biochemistry.html', 'Chemistry Major (BA)', [
    ...chemCommon,
    { id: 'upper', group: 'Chemistry', label: 'CHEM 101 or 102, 111, 141, and 150, 151 or 152', all: [['CHEM 101', 'CHEM 102'], 'CHEM 111', 'CHEM 141', ['CHEM 150', 'CHEM 151', 'CHEM 152']] },
    chemElectives(2),
    {
      id: 'lab', group: 'Chemistry', label: 'Upper-division lab (30 hours)', choose: 1, from: ['CHEM 102', 'CHEM 143', 'CHEM 154', 'CHEM 182'], shared: true,
      note: 'CHEM 102, 143, 154, or 1 unit of CHEM 182.',
    },
    physSeries,
  ]));

  programs.push(make('neuroscience-bs', 'Neuroscience (BS)', 'neuroscience.html', 'Neuroscience Major (BS)', [
    { id: 'neur', group: 'Neuroscience', label: 'NEUR 1, 10, 150, 190', all: nums('NEUR', [1, 10, 150, 190]) },
    { id: 'biol', group: 'Biology', label: 'BIOL 1A, 1B, 1C, 122, 160', all: ['BIOL 1A', 'BIOL 1B', 'BIOL 1C', 'BIOL 122', 'BIOL 160'] },
    { id: 'chem', group: 'Chemistry', label: 'CHEM 11, 12 (or 14), 31, 32, 33', all: ['CHEM 11', ['CHEM 12', 'CHEM 14'], 'CHEM 31', 'CHEM 32', 'CHEM 33'] },
    { id: 'math-1', group: 'Mathematics', label: 'MATH 35 (recommended) or 11', choose: 1, from: ['MATH 35', 'MATH 11'] },
    { id: 'math-2', group: 'Mathematics', label: 'MATH 36, MATH 12 or CSCI 10', choose: 1, from: ['MATH 36', 'MATH 12', 'CSCI 10'] },
    { id: 'psyc', group: 'Psychology', label: 'PSYC 1, 165, 169', all: ['PSYC 1', 'PSYC 165', 'PSYC 169'], note: 'PHIL 32 is recommended.' },
    { id: 'bio-elective', group: 'Electives', label: 'One biology elective', choose: 1, from: biolNums([110, 112, 120, 123, 124, 165, 172, 174, 175, 178]) },
    { id: 'psyc-elective', group: 'Electives', label: 'One psychology elective', choose: 1, from: nums('PSYC', [120, 130, 138, 166, 167, 196]) },
    {
      id: 'extra-bio', group: 'Electives', label: 'One more biological elective', choose: 1,
      from: ['NEUR 175', 'NEUR 185', ...biolNums([110, 112, 119, 120, 123, '123A', 124, 164, 165, 170, 171, 172, 174, 175, 178]), 'CHEM 141', 'CSCI 168'],
    },
    {
      id: 'extra-mind', group: 'Electives', label: 'One more cognitive or philosophy elective', choose: 1,
      from: ['NEUR 175', 'NEUR 185', 'COMM 176A', 'COMM 113', 'PHIL 113', 'PHIL 117', ...nums('PSYC', [120, 130, 138, 166, 167, 196])],
      note: 'Students planning graduate work in neuroscience should also take PHYS 11–13 or 31–33.',
    },
  ]));

  const physMath = [
    { id: 'chem', group: 'Chemistry', label: 'CHEM 11 or CHEM 14', choose: 1, from: ['CHEM 11', 'CHEM 14'] },
    { id: 'math', group: 'Mathematics', label: 'MATH 11–14 and AMTH 106 (or MATH 23)', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', ['AMTH 106', 'MATH 23']] },
  ];
  programs.push(make('physics-bs', 'Physics (BS)', 'physics-and-engineering-physics.html', 'Physics Major (BS)', [
    ...physMath,
    {
      id: 'physics', group: 'Physics', label: 'PHYS 31, 32 (or 11, 12) and the physics core',
      all: [['PHYS 31', 'PHYS 11'], ['PHYS 32', 'PHYS 12'], ...nums('PHYS', [20, 33, 34, 70, 103, 111, 112, 120, 121, 122, 151, 192])],
    },
    { id: 'computing', group: 'Physics', label: 'One of CSCI 10, CSEN 10, CSEN 11, MECH 45, CHEM 12', choose: 1, from: ['CSCI 10', 'CSEN 10', 'CSEN 11', 'MECH 45', 'CHEM 12'], note: 'CHEM 12 and CHEM 14 can\'t both be taken for credit.' },
    { id: 'electives', group: 'Physics', label: '3 upper-division physics electives', choose: 3, from: nums('PHYS', [104, 113, 116, 123, 141, 161, 162]) },
    { id: 'lab', group: 'Physics', label: 'One supplemental lab (PHYS 113L or 123L)', choose: 1, from: ['PHYS 113L', 'PHYS 123L'] },
  ]));
  programs.push(make('engineering-physics-bs', 'Engineering Physics (BS)', 'physics-and-engineering-physics.html', 'Engineering Physics Major (BS)', [
    ...physMath,
    { id: 'computing', group: 'Physics', label: 'One of CSCI 10, CSEN 10, CSEN 11, MECH 45', choose: 1, from: ['CSCI 10', 'CSEN 10', 'CSEN 11', 'MECH 45'] },
    {
      id: 'physics', group: 'Physics', label: 'Physics core',
      all: [...nums('PHYS', [20, 31, 32, 33, 34, 70, 103, 111, 112]), ['PHYS 120', 'MECH 121'], 'PHYS 121', 'PHYS 192'],
      note: 'MECH 121 instead of PHYS 120 needs permission from an engineering physics advisor.',
    },
    { id: 'physics-elective', group: 'Physics', label: 'One upper-division physics elective', choose: 1, from: nums('PHYS', [104, 113, 116, 122, 123, 141, 151, 161, 162]) },
    {
      id: 'engineering', group: 'Engineering', label: '4 engineering courses', choose: 4,
      from: ['CHEM 12', 'CHEM 14', 'MECH 10', 'MECH 11', 'MECH 15', 'MECH 122', 'MECH 143', 'ECEN 123', 'CSEN 123', 'CENG 41', 'CENG 43', 'CSEN 11', 'CSCI 60', 'ECEN 21', 'CSEN 21', 'ECEN 100', 'ECEN 110', 'ECEN 115', 'ECEN 118', 'ECEN 144'],
      note: 'CHEM 12 and 14 can\'t both count; MECH 143, ECEN 123 and CSEN 123 are the same course. Substitutions need advisor approval in advance.',
    },
    { id: 'cluster', group: 'Engineering', label: 'Technical cluster (5 courses)', manual: true, note: 'Five more technical courses in one area (e.g. computational, electronics, materials, solid state, mechanical), with advisor consent.' },
  ]));

  const phscStats = { id: 'stats', group: 'Statistics', label: 'One statistics course', choose: 1, from: ['PHSC 50', 'MATH 8', 'ANTH 112', 'BIOL 160', 'ENVS 110', 'COMM 110', 'OMIS 40', 'PSYC 51', 'SOCI 120'], note: 'PHSC 50 is recommended.' };
  const phscElective = { id: 'phsc-elective', group: 'Public health', label: 'One more public health (PHSC) course', choose: 1, from: [range('PHSC', 1, 199)], note: 'Any PHSC course not already required.' };
  const internship = { id: 'internship', group: 'Internship', label: '100-hour public health internship', manual: true, note: 'Approved in advance by a Public Health faculty member.' };
  programs.push(make('public-health-science-bs', 'Public Health Science (BS), health science emphasis', 'public-health-sciences.html', 'Public Health Science Major (BS)', [
    { id: 'phsc', group: 'Public health', label: 'PHSC 1, 2, 3, 100, 139, 151, 190, 197', all: nums('PHSC', [1, 2, 3, 100, 139, 151, 190, 197]) },
    { id: 'science', group: 'Science', label: 'BIOL 1A, 1B, 1C; CHEM 11, 12, 31', all: ['BIOL 1A', 'BIOL 1B', 'BIOL 1C', 'CHEM 11', 'CHEM 12', 'CHEM 31'] },
    { id: 'math', group: 'Mathematics', label: 'MATH 35, 36 (recommended) or MATH 11, 12', options: [['MATH 35', 'MATH 36'], ['MATH 11', 'MATH 12']] },
    phscStats, phscElective,
    { id: 'social-intro', group: 'Social science', label: 'Two approved introductory social science courses', manual: true },
    { id: 'biomedical', group: 'Electives', label: 'Two approved upper-division biomedical electives', manual: true, note: 'At least one with a lab.' },
    { id: 'humanities', group: 'Electives', label: 'Two approved upper-division social science or humanities electives', manual: true },
    internship,
  ]));
  programs.push(make('public-health-society-bs', 'Public Health Science (BS), health and society emphasis', 'public-health-sciences.html', 'Public Health Science Major (BS)', [
    { id: 'phsc', group: 'Public health', label: 'PHSC 1, 2, 3, 50, 100, 125, 139, 151, 175, 190, 197', all: nums('PHSC', [1, 2, 3, 50, 100, 125, 139, 151, 175, 190, 197]) },
    { id: 'biology', group: 'Science', label: 'BIOL 2, 1A or 11', choose: 1, from: ['BIOL 2', 'BIOL 1A', 'BIOL 11'] },
    { id: 'math', group: 'Mathematics', label: 'MATH 35 (recommended) or MATH 11', choose: 1, from: ['MATH 35', 'MATH 11'] },
    phscElective,
    { id: 'social-intro', group: 'Social science', label: 'Six approved introductory social science courses', manual: true, note: 'From two departments.' },
    { id: 'social-upper', group: 'Social science', label: 'Three approved upper-division social science electives', manual: true },
    internship,
  ]));

  const envsCore = [
    { id: 'intro', group: 'Environmental studies', label: 'ENVS 21, 22, 23', all: ['ENVS 21', 'ENVS 22', 'ENVS 23'] },
    { id: 'ethics', group: 'Environmental studies', label: 'ENVS 79 or PHIL 29', choose: 1, from: ['ENVS 79', 'PHIL 29'] },
    { id: 'core', group: 'Environmental studies', label: 'ENVS 100, 101, 122, 188, 198; ENVS 116 or CENG 160', all: ['ENVS 100', 'ENVS 101', 'ENVS 122', 'ENVS 188', 'ENVS 198', ['ENVS 116', 'CENG 160']] },
    { id: 'internship', group: 'Internship', label: 'Approved 100-hour internship', manual: true },
  ];
  programs.push(make('environmental-science-bs', 'Environmental Science (BS)', 'environmental-studies-and-sciences.html', 'Environmental Science Major (BS)', [
    ...envsCore,
    { id: 'math', group: 'Science and math', label: 'MATH 11 or MATH 35', choose: 1, from: ['MATH 11', 'MATH 35'] },
    { id: 'chem', group: 'Science and math', label: 'CHEM 11, 12, 31 or CHEM 14, 31', options: [['CHEM 11', 'CHEM 12', 'CHEM 31'], ['CHEM 14', 'CHEM 31']] },
    { id: 'stats', group: 'Science and math', label: 'ENVS 110 (or BIOL 160)', all: [['ENVS 110', 'BIOL 160']] },
    {
      id: 'series', group: 'Science and math', label: 'BIOL 1A, 1B, 1C or PHYS 11, 12, 13 (or 31, 32, 33)',
      options: [['BIOL 1A', 'BIOL 1B', 'BIOL 1C'], ['PHYS 11', 'PHYS 12', 'PHYS 13'], ['PHYS 31', 'PHYS 32', 'PHYS 33']],
    },
    { id: 'social', group: 'Electives', label: 'One approved upper-division social science course', manual: true },
    { id: 'upper', group: 'Electives', label: 'Six upper-division environmental science courses', manual: true, note: 'From the department\'s approved lists: at least two biological sciences, at least two physical sciences, up to two electives; at least three with a lab.' },
  ]));
  programs.push(make('environmental-studies-bs', 'Environmental Studies (BS)', 'environmental-studies-and-sciences.html', 'Environmental Studies Major (BS)', [
    ...envsCore,
    { id: 'envs-50', group: 'Environmental studies', label: 'ENVS 50 (or ANTH 50) and ENVS 111', all: [['ENVS 50', 'ANTH 50'], 'ENVS 111'] },
    { id: 'stats', group: 'Statistics', label: 'One approved statistics course', manual: true, note: 'ENVS 110 is preferred for students with only one major.' },
    { id: 'upper', group: 'Electives', label: 'Five upper-division courses', manual: true, note: 'One natural science lab course from the department\'s list, two to four more department electives, and up to two approved electives from outside the department.' },
  ]));

  // ================= Mathematics and computer science (B.S.) =================

  programs.push(make('mathematics-bs', 'Mathematics (BS)', 'mathematics-and-computer-science.html', 'Mathematics Major (BS)', [
    { id: 'programming', group: 'Computing', label: 'CSCI 10', all: ['CSCI 10'], note: 'Or demonstrated equivalent programming proficiency.' },
    { id: 'math', group: 'Mathematics', label: 'MATH 11, 12, 13, 14, 23, 51, 52, 53', all: nums('MATH', [11, 12, 13, 14, 23, 51, 52, 53]) },
    { id: 'physics', group: 'Physics', label: 'PHYS 31 and 32', options: [['PHYS 31', 'PHYS 32'], ['PHYS 11', 'PHYS 12']], note: 'Future secondary-school teachers may use PHYS 11 and 12 with the department chair\'s approval.' },
    { id: 'analysis', group: 'Upper-division (7 courses)', label: 'Analysis: MATH 102, 105 or 153', choose: 1, from: nums('MATH', [102, 105, 153]) },
    { id: 'algebra', group: 'Upper-division (7 courses)', label: 'Algebra: MATH 103 or 111', choose: 1, from: ['MATH 103', 'MATH 111'] },
    {
      id: 'breadth', group: 'Upper-division (7 courses)', label: 'Geometry, discrete or applied mathematics', choose: 1,
      from: nums('MATH', [101, 113, 174, 176, 177, 122, 125, 141, 144, 146, 155, 166]),
    },
    {
      id: 'upper', group: 'Upper-division (7 courses)', label: '4 more 5-unit upper-division math courses', choose: 4, from: [range('MATH', 101, 189), 'CSCI 162'],
      note: 'MATH 100 and courses numbered 190 and up don\'t count. Optional emphases (applied math, data science, financial math, mathematical economics, math education) add specific courses; see the Bulletin.',
    },
  ]));

  const csBase = [
    { id: 'math', group: 'Mathematics', label: 'MATH 11, 12, 13, 14, 51, 53, 122', all: nums('MATH', [11, 12, 13, 14, 51, 53, 122]) },
    { id: 'csci', group: 'Computer science', label: 'CSCI 10, 60, 61, 62, 161, 163', all: nums('CSCI', [10, 60, 61, 62, 161, 163]) },
    { id: 'systems', group: 'Computer science', label: 'CSEN 20, ECEN 21, CSEN 177', all: ['CSEN 20', 'ECEN 21', 'CSEN 177'] },
    { id: 'science', group: 'Science', label: 'One of PHYS 31, CHEM 11, ENVS 21, ENVS 23', choose: 1, from: ['PHYS 31', 'CHEM 11', 'ENVS 21', 'ENVS 23'] },
  ];
  const anyUpper = (exceptCsen) => [range('CSCI', 100, 189), range('CSEN', 100, 187, exceptCsen)];
  const csNote = 'A course in the Mathematics and Computer Science department can count for only one major or minor in the department. At least four upper-division major courses must be taken at Santa Clara.';
  const cs = (id, emphasis, reqs) => make(`computer-science-${id}-bs`, `Computer Science (BS), ${emphasis} emphasis`, 'mathematics-and-computer-science.html', 'Computer Science Major (BS)', [...csBase, ...reqs]);
  programs.push(cs('algorithms', 'algorithms and complexity', [
    { id: 'emphasis', group: 'Emphasis', label: 'CSCI 162, 164', all: ['CSCI 162', 'CSCI 164'] },
    { id: 'emphasis-2', group: 'Emphasis', label: 'Two of CSCI 146, 147, 165, 181, MATH 101, 175, 176, 177, 178', choose: 2, from: ['CSCI 146', 'CSCI 147', 'CSCI 165', 'CSCI 181', ...nums('MATH', [101, 175, 176, 177, 178])] },
    { id: 'emphasis-3', group: 'Emphasis', label: 'One more upper-division course', choose: 1, from: ['CSCI 146', 'CSCI 147', 'CSCI 165', 'CSCI 181', ...nums('MATH', [101, 175, 176, 177, 178]), ...anyUpper()], note: `Any 4–5 unit upper-division CSCI course below 190 or CSEN course below 188. ${csNote}` },
  ]));
  programs.push(cs('data-science', 'data science', [
    { id: 'emphasis', group: 'Emphasis', label: 'CSCI 183, 184, 185', all: ['CSCI 183', 'CSCI 184', 'CSCI 185'] },
    { id: 'emphasis-2', group: 'Emphasis', label: 'Two more upper-division courses', choose: 2, from: ['CSCI 127', 'CSCI 146', 'CSCI 147', 'CSCI 164', 'CSCI 166', 'MATH 123', 'CSEN 166', ...anyUpper()], note: `Suggested: CSCI 127, 146, 147, 164, 166, MATH 123, CSEN 166, or any 4–5 unit upper-division CSCI course below 190 or CSEN course below 188. Data Science can't be the emphasis for both majors. ${csNote}` },
  ]));
  programs.push(cs('security', 'security', [
    { id: 'emphasis', group: 'Emphasis', label: 'MATH 178, CSCI 180, 181', all: ['MATH 178', 'CSCI 180', 'CSCI 181'] },
    { id: 'emphasis-2', group: 'Emphasis', label: 'Two more upper-division courses', choose: 2, from: ['MATH 175', 'CSEN 152', 'CSEN 161', 'CSEN 146', ...anyUpper([150])], note: `Suggested: MATH 175, CSEN 152, 161, 146, or any 4–5 unit upper-division CSCI course below 190 or CSEN course below 188 except CSEN 150. ${csNote}` },
  ]));
  programs.push(cs('software', 'software', [
    { id: 'emphasis', group: 'Emphasis', label: 'CSCI 169, 187, CSEN 146', all: ['CSCI 169', 'CSCI 187', 'CSEN 146'] },
    { id: 'emphasis-2', group: 'Emphasis', label: 'One of CSCI 183, 180, 168 or another upper-division CSCI course', choose: 1, from: ['CSCI 183', 'CSCI 180', 'CSCI 168', range('CSCI', 100, 189)] },
    { id: 'emphasis-3', group: 'Emphasis', label: 'One more upper-division course', choose: 1, from: ['CSCI 183', 'CSCI 180', 'CSCI 168', 'CSEN 161', 'CSEN 178', ...anyUpper()], note: `CSEN 178 is highly recommended in addition. ${csNote}` },
  ]));

  // ================= Modern languages (B.A.) =================

  programs.push(make('french-ba', 'French and Francophone Studies (BA)', 'modern-languages-and-literatures.html', 'French and Francophone Studies Major (BA)', [
    { id: 'core', group: 'French', label: 'FREN 100, 101', all: ['FREN 100', 'FREN 101'], note: 'Or department-approved substitutions.' },
    { id: 'electives', group: 'French', label: '40 upper-division units in French and Francophone studies', manual: true, note: 'Including FREN 100 and 101 and at least one French and Francophone literature course, chosen with your major advisor. At least 20 units at SCU or taught by SCU faculty.' },
  ]));
  programs.push(make('italian-ba', 'Italian Studies (BA)', 'modern-languages-and-literatures.html', 'Italian Studies Major (BA)', [
    { id: 'core', group: 'Italian', label: 'ITAL 100, 101', all: ['ITAL 100', 'ITAL 101'], note: 'Or department-approved substitutions.' },
    { id: 'electives', group: 'Italian', label: '40 upper-division units in Italian language, literature and culture', manual: true, note: 'Including ITAL 100 and 101, chosen with the Italian advisor. At least 20 units at SCU or taught by SCU faculty.' },
  ]));
  programs.push(make('spanish-ba', 'Spanish Studies (BA)', 'modern-languages-and-literatures.html', 'Spanish Studies Major (BA)', [
    { id: 'span-100', group: 'Spanish', label: 'SPAN 100 or 101 (any letter suffix)', choose: 1, from: [range('SPAN', 100, 101)] },
    { id: 'span-102', group: 'Spanish', label: 'SPAN 102 or 103', choose: 1, from: [range('SPAN', 102, 103)] },
    { id: 'span-110', group: 'Spanish', label: 'One more course from SPAN 100–110', choose: 1, from: [range('SPAN', 100, 110)] },
    { id: 'span-175', group: 'Spanish', label: 'SPAN 175, 176 or 177', choose: 1, from: ['SPAN 175', 'SPAN 176', 'SPAN 177'], note: 'Or an advisor-approved equivalent.' },
    { id: 'literature', group: 'Spanish', label: 'One literature and culture course above 110', choose: 1, from: [range('SPAN', 111, 197)] },
    { id: 'above-110', group: 'Spanish', label: 'One more course above 110', choose: 1, from: [range('SPAN', 111, 197)] },
    { id: 'upper', group: 'Spanish', label: 'Two more upper-division Spanish courses', choose: 2, from: [range('SPAN', 100, 197)], note: '40 upper-division units in all; 20 at SCU or taught by SCU faculty.' },
  ]));

  // ================= Classics (B.A.), three tracks =================

  const clasCapstone = { id: 'capstone', group: 'Capstone', label: 'CLAS 197A, 197B, 197C', all: ['CLAS 197A', 'CLAS 197B', 'CLAS 197C'] };
  const clasCapstoneOrM = { ...clasCapstone, note: 'Or two approved M-level language courses (beyond the minimum language requirement) with a short comparative paper.' };
  const clasName = 'Classics and Ancient Studies Major (BA)';
  programs.push(make('classics-languages-ba', 'Classics and Ancient Studies (BA), classical languages track', 'classics-and-ancient-studies.html', clasName, [
    { id: 'languages', group: 'Greek and Latin', label: 'Nine upper-division Greek and/or Latin courses', manual: true, note: 'Including at least two M-level courses, plus first-year proficiency in both classical languages.' },
    clasCapstoneOrM,
  ]));
  programs.push(make('classics-studies-ba', 'Classics and Ancient Studies (BA), classical studies track', 'classics-and-ancient-studies.html', clasName, [
    { id: 'language', group: 'Greek or Latin', label: 'Six classes in Latin or Greek', manual: true, note: 'May include the elementary sequence, but not both languages\' sequences.' },
    { id: 'classics', group: 'Classics', label: 'Six other classics courses', choose: 6, from: [range('CLAS', 1, 196)], note: 'At least four upper-division.' },
    clasCapstoneOrM,
  ]));
  programs.push(make('ancient-studies-ba', 'Classics and Ancient Studies (BA), ancient studies track', 'classics-and-ancient-studies.html', clasName, [
    { id: 'intro', group: 'Classics', label: 'CLAS 5, 60 or 61', choose: 1, from: ['CLAS 5', 'CLAS 60', 'CLAS 61'] },
    { id: 'classics', group: 'Classics', label: 'Eleven non-language classics courses', choose: 11, from: [range('CLAS', 1, 196)], note: 'At least seven upper-division.' },
    clasCapstone,
  ]));

  // ================= Art and art history (B.A.) =================

  programs.push(make('art-history-ba', 'Art History (BA)', 'art-and-art-history.html', 'Art History Major (BA)', [
    { id: 'required', group: 'Art history', label: 'ARTH 100 and ARTH 196', all: ['ARTH 100', 'ARTH 196'], note: 'ARTH 100 preferably at the end of sophomore year; ARTH 196 in senior year.' },
    { id: 'lower', group: 'Art history', label: 'Four lower-division ARTH courses', choose: 4, from: [range('ARTH', 1, 99)] },
    { id: 'upper', group: 'Art history', label: 'Four upper-division ARTH courses', choose: 4, from: [range('ARTH', 101, 195)] },
    { id: 'writing', group: 'Art history', label: 'One ARTH advanced writing course', manual: true },
    { id: 'additional', group: 'Art history', label: 'Two more ARTH courses', choose: 2, from: [range('ARTH', 1, 199)] },
    { id: 'studio', group: 'Studio art', label: 'Two studio ARTS courses', choose: 2, from: [range('ARTS', 1, 199)], note: 'At most 4 units of ARTH 98/198 or ARTH 194, and at most three transfer or study-abroad courses, count toward the major.' },
  ]));
  programs.push(make('studio-art-ba', 'Studio Art (BA)', 'art-and-art-history.html', 'Studio Art Major (BA)', [
    { id: 'foundation', group: 'Foundation', label: 'ARTS 30, ARTS 74', all: ['ARTS 30', 'ARTS 74'] },
    { id: 'two-d', group: 'Foundation', label: 'ARTS 32 or 72', choose: 1, from: ['ARTS 32', 'ARTS 72'] },
    { id: 'three-d', group: 'Foundation', label: 'ARTS 33, 63 or 64', choose: 1, from: ['ARTS 33', 'ARTS 63', 'ARTS 64'] },
    { id: 'upper', group: 'Upper-division', label: 'ARTS 100, 190, 196', all: ['ARTS 100', 'ARTS 190', 'ARTS 196'], note: 'ARTS 100 in junior year; ARTS 190 in fall of senior year; ARTS 196 in winter and spring of senior year.' },
    { id: 'electives', group: 'Studio electives', label: 'Six studio ARTS electives', choose: 6, from: [range('ARTS', 1, 199, [100, 190, 194, 196, 198])], note: 'At least three upper-division. Optional graphic design or animation and illustration emphases name specific electives.' },
    { id: 'arth-lower', group: 'Art history', label: 'One lower-division ARTH course', choose: 1, from: [range('ARTH', 1, 99)], note: 'Not ARTH 11A.' },
    { id: 'arth-global', group: 'Art history', label: 'One ARTH global course', manual: true },
    { id: 'arth-modern', group: 'Art history', label: 'One upper-division modern or contemporary ARTH course', choose: 1, from: [range('ARTH', 100, 199)], note: 'ARTH 185 is recommended.' },
    { id: 'arth-upper', group: 'Art history', label: 'One more upper-division ARTH course', choose: 1, from: [range('ARTH', 100, 199)] },
  ]));

  // ================= Humanities and arts (B.A.) =================

  programs.push(make('communication-ba', 'Communication (BA)', 'communication.html', 'Communication Major (BA)', [
    { id: 'foundation', group: 'Foundation', label: 'COMM 1, 2, 3, 4', all: nums('COMM', [1, 2, 3, 4]) },
    { id: 'intermediate', group: 'Intermediate', label: 'Three of COMM 10, 30, 50, 60, 80', choose: 3, from: nums('COMM', [10, 30, 50, 60, 80]) },
    { id: 'methods', group: 'Upper-division', label: 'COMM 100, 101, 197', all: ['COMM 100', 'COMM 101', 'COMM 197'] },
    {
      id: 'electives', group: 'Upper-division', label: 'Six upper-division communication electives', choose: 6, from: [range('COMM', 102, 189), 'COMM 198', 'COMM 199'],
      note: 'COMM 102–189 and 198, and at most one section of COMM 199R and/or 199I. Optional emphases (global media, organizational communication, diversity and culture, digital filmmaking, journalism, strategic communication) name specific courses; see the Bulletin.',
    },
  ]));

  programs.push(make('english-ba', 'English (BA)', 'english.html', 'English Major (BA)', [
    { id: 'foundation', group: 'Foundation', label: 'ENGL 14, 15, 16', all: ['ENGL 14', 'ENGL 15', 'ENGL 16'] },
    { id: 'historical', group: 'Literary and cultural studies', label: 'Two historically grounded literary or cultural studies courses', manual: true, note: 'At least one from a period before 1800.' },
    { id: 'lit-concentration', group: 'Literary and cultural studies', label: 'Three-course literary/cultural studies concentration', manual: true, note: 'American, British, Global, or individually defined; at least two upper-division.' },
    { id: 'writing-concentration', group: 'Writing', label: 'Three-course writing concentration', manual: true, note: 'Professional writing and new media, creative writing, or individually defined; at least two upper-division.' },
    { id: 'theory', group: 'Upper-division', label: 'One upper-division theory, gender/sexuality, or ethnic/global studies course', manual: true, note: 'This course can also count for another requirement.' },
    { id: 'seminar', group: 'Upper-division', label: 'One senior seminar', manual: true },
  ]));

  programs.push(make('history-ba', 'History (BA)', 'history.html', 'History Major (BA)', [
    { id: 'lower', group: 'History', label: 'Four lower-division history courses', choose: 4, from: [range('HIST', 1, 99)], note: 'May include HIST 11A and 12A.' },
    { id: 'methods', group: 'History', label: 'HIST 100S, 101S', all: ['HIST 100S', 'HIST 101S'] },
    {
      id: 'upper', group: 'History', label: 'Seven more upper-division history courses', choose: 7, from: [range('HIST', 102, 199)],
      note: 'Including one seminar (besides 100S and 101S) taken after 115 units. HIST 197 (senior project, needed for Honors) can be one of them.',
    },
    { id: 'breadth', group: 'History', label: 'Geographic breadth', manual: true, note: 'At least one course in four of: Global; Americas; Europe; East and South Asia; Africa and West Asia.' },
  ]));

  programs.push(make('music-ba', 'Music (BA)', 'music.html', 'Music Major (BA)', [
    { id: 'core', group: 'Music', label: 'MUSC 1, 2, 3, 1A, 2A, 3A', all: ['MUSC 1', 'MUSC 2', 'MUSC 3', 'MUSC 1A', 'MUSC 2A', 'MUSC 3A'] },
    { id: 'listening', group: 'Music', label: 'Two of MUSC 7, 8, 9, 10', choose: 2, from: nums('MUSC', [7, 8, 9, 10]) },
    { id: 'noon', group: 'Music', label: 'Music at Noon: one quarter of MUSC 16 or 116', choose: 1, from: ['MUSC 16', 'MUSC 116'] },
    { id: 'ethno', group: 'Upper-division', label: 'One ethnomusicology/music history course', choose: 1, from: nums('MUSC', [114, 119, 128, 130, 131, 132, 133, 134, 135, 136, 139, 189, 190, 192, 194]) },
    { id: 'upper', group: 'Upper-division', label: 'Five more upper-division music electives', choose: 5, from: [range('MUSC', 100, 199)] },
    { id: 'electronic', group: 'Music', label: 'One electronic music course: MUSC 9, 115, 119 or 157', choose: 1, from: ['MUSC 9', 'MUSC 115', 'MUSC 119', 'MUSC 157'], shared: true, note: 'Can also count toward another requirement.' },
    { id: 'applied', group: 'Performance', label: 'Six units of applied instruction', manual: true },
    { id: 'ensemble', group: 'Performance', label: 'Twelve units in an approved department ensemble', manual: true },
  ]));

  programs.push(make('philosophy-ba', 'Philosophy (BA)', 'philosophy.html', 'Philosophy Major (BA)', [
    { id: 'intro', group: 'Philosophy', label: 'One of PHIL 40–45', choose: 1, from: [range('PHIL', 40, 45)], note: 'Waived if you completed a Foundations Core sequence in Philosophy (PHIL 1A/2A or 11A/12A); mark it with Add credit.' },
    { id: 'history', group: 'Philosophy', label: 'PHIL 14, 15, 16, 19', all: ['PHIL 14', 'PHIL 15', 'PHIL 16', 'PHIL 19'] },
    { id: 'logic', group: 'Philosophy', label: 'PHIL 17 or 18', choose: 1, from: ['PHIL 17', 'PHIL 18'] },
    { id: 'history-upper', group: 'Upper-division areas', label: 'History of philosophy', choose: 1, from: [range('PHIL', 124, 127), range('PHIL', 141, 151), range('PHIL', 174, 181)] },
    { id: 'non-western', group: 'Upper-division areas', label: 'Non-Western philosophy: PHIL 174–180', choose: 1, from: [range('PHIL', 174, 180)], note: 'No class can count for both this and History of philosophy.' },
    { id: 'ethics', group: 'Upper-division areas', label: 'Ethical theory', choose: 1, from: [range('PHIL', 109, 112), range('PHIL', 120, 129), 'PHIL 152', 'PHIL 154'] },
    { id: 'metaphysics', group: 'Upper-division areas', label: 'Metaphysics and epistemology: PHIL 150–165', choose: 1, from: [range('PHIL', 150, 165)] },
    { id: 'upper', group: 'Upper-division', label: 'Four more upper-division philosophy courses', choose: 4, from: [range('PHIL', 108, 199)], note: 'A PHIL 199 counts only if it is 5 units.' },
  ]));

  const relsChristian = ['SCTR 111', 'SCTR 111R', 'SCTR 128', 'TESP 119', 'TESP 119R', 'TESP 124', 'TESP 124R', 'TESP 131', 'GNSX 149', 'TESP 131R', 'GNSX 149R', 'TESP 141', 'TESP 152', 'TESP 185', 'TESP 185R', 'TESP 196', 'TESP 196R'];
  programs.push(make('religious-studies-ba', 'Religious Studies (BA)', 'religious-studies.html', 'Religious Studies Major (BA)', [
    { id: 'lower-sctr', group: 'Lower-division', label: 'Scripture and tradition (SCTR)', choose: 1, from: [range('SCTR', 1, 99)] },
    { id: 'lower-tesp', group: 'Lower-division', label: 'Theology, ethics and spirituality (TESP)', choose: 1, from: [range('TESP', 1, 99)] },
    { id: 'lower-rsoc', group: 'Lower-division', label: 'Religion and society (RSOC)', choose: 1, from: [range('RSOC', 1, 99)] },
    { id: 'rels-190', group: 'Upper-division (8 courses)', label: 'RELS 190 Seminar in Interreligious Dialogue', all: ['RELS 190'] },
    { id: 'seminars', group: 'Upper-division (8 courses)', label: 'One seminar in each area (RSOC, SCTR, TESP)', manual: true },
    { id: 'christian', group: 'Upper-division (8 courses)', label: 'One Christian theology course', choose: 1, from: relsChristian },
    { id: 'upper', group: 'Upper-division (8 courses)', label: 'Three more approved upper-division courses', choose: 3, from: [range('SCTR', 100, 199), range('TESP', 100, 199), range('RSOC', 100, 199), range('RELS', 100, 199)], note: 'Eight upper-division courses in all, including the seminars and the Christian theology course.' },
  ]));

  const thtrName = 'Theatre Arts Major (BA)';
  const thtrPracticum = { id: 'practicum', group: 'Theatre', label: '4 units of THTR 39/139', manual: true };
  programs.push(make('theatre-ba', 'Theatre Arts (BA), theatre emphasis', 'theatre-and-dance.html', thtrName, [
    { id: 'core', group: 'Theatre', label: 'THTR 8, 9, 10, 30, 41, 42, 185, 191', all: nums('THTR', [8, 9, 10, 30, 41, 42, 185, 191]) },
    { id: 'thtr-31', group: 'Theatre', label: 'THTR 31, 32 or 33', choose: 1, from: ['THTR 31', 'THTR 32', 'THTR 33'] },
    { id: 'dance', group: 'Theatre', label: 'DANC 40, 43 or 46', choose: 1, from: ['DANC 40', 'DANC 43', 'DANC 46'] },
    { id: 'upper-choice', group: 'Theatre', label: 'One of THTR 112, 113, 119, 151, 152, 161, 163, 165, 167', choose: 1, from: nums('THTR', [112, 113, 119, 151, 152, 161, 163, 165, 167]) },
    { id: 'history', group: 'Theatre', label: 'DANC 159 or THTR 189', choose: 1, from: ['DANC 159', 'THTR 189'] },
    { id: 'electives', group: 'Theatre', label: 'Three approved 5-unit upper-division theatre or dance electives', choose: 3, from: [range('THTR', 100, 199), range('DANC', 100, 199)] },
    thtrPracticum,
  ]));
  programs.push(make('dance-ba', 'Theatre Arts (BA), dance emphasis', 'theatre-and-dance.html', thtrName, [
    { id: 'core', group: 'Dance', label: 'THTR 9, 10, 30; DANC 48, 49, 67, 143, 146, 191', all: ['THTR 9', 'THTR 10', 'THTR 30', ...nums('DANC', [48, 49, 67, 143, 146, 191])] },
    { id: 'technique', group: 'Dance', label: 'One course each in ballet and jazz', manual: true, note: 'One at Level III/IV: DANC 42 or 45.' },
    { id: 'dance-two', group: 'Dance', label: 'Two of DANC 140, 142, 148', choose: 2, from: ['DANC 140', 'DANC 142', 'DANC 148'] },
    { id: 'dance-162', group: 'Dance', label: 'DANC 162 or 166', choose: 1, from: ['DANC 162', 'DANC 166'] },
    { id: 'history', group: 'Dance', label: 'DANC 159 or THTR 189', choose: 1, from: ['DANC 159', 'THTR 189'] },
    thtrPracticum,
  ]));

  programs.push(make('gender-sexuality-ba', 'Gender and Sexuality Studies (BA)', 'gender-and-sexuality-studies.html', 'Gender and Sexuality Studies Major (BA)', [
    {
      id: 'principles', group: 'Gender and sexuality studies', label: 'One Principles of GNSX course or sequence',
      options: [['GNSX 1A', 'GNSX 2A'], ['GNSX 11A', 'GNSX 12A'], ['GNSX 25'], ['GNSX 50'], ['GNSX 51'], ['GNSX 52'], [['GNSX 59', 'ETHN 59']], [['GNSX 112', 'ETHN 154']]],
    },
    { id: 'upper', group: 'Gender and sexuality studies', label: 'GNSX 101, 102, 105, 190', all: ['GNSX 101', 'GNSX 102', 'GNSX 105', 'GNSX 190'], note: 'GNSX 101 and 102 advised in junior year; GNSX 190 in senior year.' },
    { id: 'concentration', group: 'Gender and sexuality studies', label: 'Three-course concentration', manual: true, note: 'In Cultural Politics of Representation; Power, Rights, and Society; or Sexualities, Body Politics, and Social Structures.' },
    { id: 'electives', group: 'Gender and sexuality studies', label: 'Three electives', manual: true, note: 'Eleven courses in all.' },
  ]));

  // END PROGRAMS
  if (typeof module !== 'undefined' && module.exports) module.exports = programs;
  else {
    root.SRH = root.SRH || {};
    (root.SRH.programs = root.SRH.programs || []).push(...programs);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
