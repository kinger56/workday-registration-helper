// Santa Clara University, School of Engineering majors, 2026-27 catalog.
// Source: SCU Undergraduate Bulletin 2026-27, Chapter 5. Each program links its own page.
// Format: see src/requirements/README.md. Labs that go with a listed course are not
// listed separately unless the Bulletin lists them on their own (e.g. ENGR 1L, MECH 10L).
// The University Core Curriculum is not included.
(function (root) {
  'use strict';
  const BULLETIN = 'https://www.scu.edu/bulletin/undergraduate/chapter-5-school-of-engineering/';
  const year = '2026-27';
  const range = (subject, min, max) => ({ subject, min, max });
  const nums = (subject, list) => list.map((n) => `${subject} ${n}`);
  const base = (id, name, page, workdayName, requirements) => ({
    id: `scu-${id}-${year}`, school: 'scu', name, catalogYear: year,
    workdayNames: [workdayName], source: BULLETIN + page, checked: false, requirements,
  });

  // ---------------- Computer Science and Engineering (BS) ----------------
  // Checked 2026-12-02: every course and range compared with the 2026-27 Bulletin page
  // (script comparison plus reading each difference); Workday name seen on a real CSE student's pages.
  const cse = { ...base('cse-bs', 'Computer Science and Engineering (BS)', 'computer-science-and-engineering.html',
    'Computer Science and Engineering Major (BS)', [
      { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
      { id: 'math-core', group: 'Mathematics', label: 'MATH 11–14 and AMTH 108', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 108'] },
      { id: 'math-choice', group: 'Mathematics', label: 'One of MATH 53, CSCI 166, AMTH 118', choose: 1, from: ['MATH 53', 'CSCI 166', 'AMTH 118'] },
      {
        id: 'amth-106', group: 'Mathematics', label: 'AMTH 106 or an approved substitute', choose: 1,
        from: ['AMTH 106', range('MATH', 101, 178)],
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
        from: [range('CSEN', 101, 180), 'ECEN 115', 'ECEN 133'],
        note: 'Chosen in an emphasis area with your advisor. 6 units of CSEN 193 or 4 units of CSEN 199 can count as one elective, and at most one upper-division course from another department, with advisor approval.',
      },
      {
        id: 'enrichment', group: 'Educational enrichment', label: 'Educational enrichment', manual: true,
        note: 'One of: 8+ units of study abroad; starting the BS/MS and finishing 12 units of it; 6+ units of CSEN 193 research; or 12+ advisor-approved units in one theme or department.',
      },
    ]), checked: true };

  // ---------------- Web Design and Engineering (BS) ----------------
  const wde = base('wde-bs', 'Web Design and Engineering (BS)', 'computer-science-and-engineering.html',
    'Web Design and Engineering Major (BS)', [
      { id: 'engl', group: 'Arts, humanities and social science', label: 'ENGL 181', all: ['ENGL 181'] },
      { id: 'arts', group: 'Arts, humanities and social science', label: 'ARTS 74 or 174, 75 or 175, and 177', all: [['ARTS 74', 'ARTS 174'], ['ARTS 75', 'ARTS 175'], 'ARTS 177'] },
      { id: 'comm', group: 'Arts, humanities and social science', label: 'COMM 12, 3 or 30, and 50', all: ['COMM 12', ['COMM 3', 'COMM 30'], 'COMM 50'] },
      { id: 'soci', group: 'Arts, humanities and social science', label: 'SOCI 49 or 149', all: [['SOCI 49', 'SOCI 149']] },
      { id: 'math', group: 'Mathematics and natural science', label: 'MATH 11–14 and AMTH 108', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 108'] },
      { id: 'science', group: 'Mathematics and natural science', label: 'One natural science course', manual: true, note: 'Any natural science course on the University Core Explorations list.' },
      {
        id: 'csen-intro', group: 'Engineering', label: 'ENGR 1; CSEN 10, 11, 12 (or CSCI 10, 60, 61)',
        all: ['ENGR 1', ['CSEN 10', 'CSCI 10'], ['CSEN 11', 'CSCI 60'], ['CSEN 12', 'CSCI 61']],
        note: 'CSEN 10 can be replaced by demonstrated programming proficiency.',
      },
      { id: 'csen-web', group: 'Engineering', label: 'CSEN 60, 146, 161, 162, 163, 164, 169, 174', all: nums('CSEN', [60, 146, 161, 162, 163, 164, 169, 174]) },
      { id: 'senior-design', group: 'Engineering', label: 'Senior design: CSEN 192, 194, 195, 196', all: ['CSEN 192', ['CSEN 194', 'ENGR 194'], ['CSEN 195', 'ENGR 195'], ['CSEN 196', 'ENGR 196']] },
      { id: 'enrichment', group: 'Educational enrichment', label: 'Educational enrichment', manual: true, note: 'Same options as Computer Science and Engineering: study abroad, BS/MS, CSEN 193 research, or 12 advisor-approved themed units.' },
    ]);

  // ---------------- Bioengineering (BS): one entry per track ----------------
  const bioCommon = (scienceAll, trackAll, extraNote) => [
    { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
    { id: 'bioethics', group: 'Bioethics', label: 'One bioethics course', choose: 1, from: ['BIOE 180', 'BIOL 171', 'ENGR 19', 'PHIL 27', 'PHIL 117', 'TESP 157'] },
    { id: 'science', group: 'Natural science', label: 'Natural science for this track', all: scienceAll, note: extraNote || null },
    { id: 'math', group: 'Mathematics', label: 'MATH 11–14, AMTH 106, BIOE 120 (or AMTH 108)', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 106', ['BIOE 120', 'AMTH 108']] },
    { id: 'engr', group: 'Engineering', label: 'ENGR 1, 1L; BIOE 1, 23, 24, 25, 45', all: ['ENGR 1', 'ENGR 1L', 'BIOE 1', 'BIOE 23', 'BIOE 24', 'BIOE 25', 'BIOE 45'] },
    { id: 'track', group: 'Engineering', label: 'Track courses', all: trackAll },
    { id: 'senior-design', group: 'Senior design', label: 'BIOE 194, 195, 196', all: ['BIOE 194', 'BIOE 195', 'BIOE 196'] },
    {
      id: 'electives', group: 'Technical electives', label: 'Technical electives (8+ units)', manual: true,
      note: 'At least 8 units, with at least 4 units of upper-division BIOE. See the recommended list for your track in the Bulletin. At most 6 units combined of co-op, internship and research.',
    },
  ];
  const phys = ['PHYS 31', 'PHYS 32', 'PHYS 33'];
  const bioMolecular = base('bioe-biomolecular-bs', 'Bioengineering (BS), biomolecular track', 'bioengineering.html', 'Bioengineering Major (BS)',
    bioCommon(['BIOE 21', 'BIOE 22', 'CHEM 11', 'CHEM 12', 'CHEM 31', 'CHEM 32', ...phys], nums('BIOE', [32, 153, 162, 163, 171, 172, 175, 176])));
  const bioDevice = base('bioe-medical-device-bs', 'Bioengineering (BS), medical-device track', 'bioengineering.html', 'Bioengineering Major (BS)',
    bioCommon(['BIOE 21', 'BIOE 22', 'CHEM 11', 'CHEM 12', 'CHEM 31', ...phys], ['MECH 10L', ...nums('BIOE', [32, 153, 154, 155, 161, 162, 168, 171, 174])]));
  const bioPremed = base('bioe-premed-bs', 'Bioengineering (BS), pre-med track', 'bioengineering.html', 'Bioengineering Major (BS)',
    bioCommon(['BIOL 1A', 'BIOL 1B', ['BIOL 1C', 'BIOE 22'], 'CHEM 11', 'CHEM 12', 'CHEM 31', 'CHEM 32', 'CHEM 33', ...phys],
      ['BIOE 153', ['BIOE 154', 'BIOE 155'], 'BIOE 162', 'BIOE 161', 'BIOE 171', 'BIOE 172'],
      'The Bulletin also lists "BIOE 24 or 25" under pre-med natural science; both are already required under Engineering, so they are counted there.'));

  // ---------------- Civil Engineering (BS) ----------------
  const civil = base('civil-bs', 'Civil Engineering (BS)', 'civil-environmental-and-sustainable-engineering.html', 'Civil Engineering Major (BS)', [
    { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
    {
      id: 'math-science', group: 'Mathematics and natural science', label: 'Math and science',
      all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', ['AMTH 106', 'MATH 22'], ['AMTH 112', 'AMTH 108'], ['CHEM 11', 'CHEM 11T'], ...phys, 'CENG 20'],
    },
    { id: 'engr', group: 'Engineering', label: 'ENGR 1, 1L; ECEN 49 (or 50)', all: ['ENGR 1', 'ENGR 1L', ['ECEN 49', 'ECEN 50']] },
    {
      id: 'ceng', group: 'Engineering', label: 'CENG core',
      all: ['CENG 7', 'CENG 10', ['CENG 15', 'ENVS 15'], 'CENG 41', 'CENG 44', 'CENG 43L', ...nums('CENG', [115, 121, 125, 128, 132, 140, 141, 143, 145, 148]), 'CENG 192A', 'CENG 192B', 'CENG 193', 'CENG 194'],
    },
    {
      id: 'ceng-160-182', group: 'Engineering', label: 'CENG 160 (or ENVS 116) or CENG 182', choose: 1, from: ['CENG 160', 'ENVS 116', 'CENG 182'],
      note: 'Whichever of CENG 160 and 182 you don\'t use here can be a technical elective.',
    },
    {
      id: 'electives', group: 'Technical electives', label: '5 technical electives', choose: 5,
      from: [...nums('CENG', [116, 122, 123, 133, 134, 135, 137, 138, 139, 142, 144, 146, 147, 150, 151, 160, 161, 162, 165, 166, 182, 185, 186, 187]), 'ENVS 116'],
      note: 'At least two design-focused (CENG 122, 133, 134, 135, 137, 138, 142, 144, 146, 147, 150, 162, 165, 166) and at least one analysis-focused (CENG 116, 122, 123, 137, 139, 151, 160, 161, 162, 165, 166, 182, 185, 186, 187). Chosen with your advisor.',
    },
  ]);

  // ---------------- Mechanical Engineering (BS) ----------------
  const mech = base('mech-bs', 'Mechanical Engineering (BS)', 'mechanical-engineering.html', 'Mechanical Engineering Major (BS)', [
    { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
    {
      id: 'math-science', group: 'Mathematics and natural science', label: 'Math and science',
      all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 106', 'MECH 103', ['AMTH 118', 'MATH 166'], ['CHEM 11', 'CHEM 11T'], ...phys, 'MECH 15'],
    },
    { id: 'engr', group: 'Engineering', label: 'ENGR 1, 1L; CENG 41, 43; MECH 45; ECEN 50 or PHYS 70', all: ['ENGR 1', 'ENGR 1L', 'CENG 41', 'CENG 43', 'MECH 45', ['ECEN 50', 'PHYS 70']] },
    {
      id: 'mech', group: 'Engineering', label: 'MECH core',
      all: ['MECH 10L', 'MECH 11', 'MECH 12L', 'MECH 101L', ...nums('MECH', [114, 115, 121, 122, 123, 140, 141]), ['MECH 142', 'ECEN 130'], 'MECH 160', 'MECH 194', 'MECH 195', 'MECH 196'],
    },
    {
      id: 'electives', group: 'Technical electives', label: 'Technical electives (12 units)', manual: true,
      note: 'Pre-approved upper-division MECH courses, graduate courses (major GPA 3.0+), up to 4 units of co-op (MECH 188 and 189), and/or up to 8 units of MECH 199. At most 8 units may also count toward another major or minor.',
    },
  ]);

  // ---------------- Electrical Engineering (BS) ----------------
  const eeAreas = {
    'IC design': [116, 117, 151, 152, 153, 156],
    Systems: [118, 130, 132, 133, 134, 158, 160, 161],
    'RF and communication': [105, 141, 142, 144],
    'Power systems': [164, 183, 184],
    'Digital and embedded systems': [121, 122, 123, 127, 131, 162, 180],
  };
  const ee = base('ee-bs', 'Electrical Engineering (BS)', 'electrical-and-computer-engineering.html', 'Electrical Engineering Major (BS)', [
    { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
    {
      id: 'math-science', group: 'Mathematics and natural science', label: 'Math and science',
      all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 106', 'AMTH 108', ['CHEM 11', 'CHEM 11T'], ...phys, ['PHYS 34', 'MATH 51']],
    },
    { id: 'science-choice', group: 'Mathematics and natural science', label: 'One of CHEM 12, PHYS 113, PHYS 121, MATH 53, 105, 123', choose: 1, from: ['CHEM 12', 'PHYS 113', 'PHYS 121', 'MATH 53', 'MATH 105', 'MATH 123'] },
    {
      id: 'engr', group: 'Engineering', label: 'ENGR 1; CSEN 10, 11, 12; MECH 121; ECEN core',
      all: ['ENGR 1', 'CSEN 10', 'CSEN 11', 'CSEN 12', 'MECH 121', ...nums('ECEN', [20, 21, 50, 100, 104, 110, 115, 120, 192, 194, 195, 196])],
      note: 'CSEN 10 can be replaced by demonstrated programming proficiency.',
    },
    {
      id: 'electives', group: 'Technical electives', label: '5 ECEN 100-level electives', choose: 5,
      from: nums('ECEN', [...new Set(Object.values(eeAreas).flat())].sort((a, b) => a - b)),
      note: `One from each of at least four areas: ${Object.entries(eeAreas).map(([k, v]) => `${k} (ECEN ${v.join(', ')})`).join('; ')}. Other electives with advisor approval; ECEN 188 and 189 don't count.`,
    },
    {
      id: 'professional', group: 'Professional development', label: 'Professional development experience', manual: true,
      note: 'One of: 4+ units of study abroad; co-op with ECEN 188 and 189; 3 units of ENGR 110; 2+ extra upper-division or graduate units; an approved engineering or science minor or second major; 10+ units in the BS/MS; 2 units of peer education; or 2 units of ECEN 199 research.',
    },
  ]);

  // ---------------- Electrical and Computer Engineering (BS) ----------------
  const ece = base('ece-bs', 'Electrical and Computer Engineering (BS)', 'electrical-and-computer-engineering.html', 'Electrical and Computer Engineering Major (BS)', [
    { id: 'engl', group: 'English', label: 'ENGL 181', all: ['ENGL 181'] },
    { id: 'math-science', group: 'Mathematics and natural science', label: 'Math and science', all: [...nums('MATH', [11, 12, 13, 14, 51, 53]), 'AMTH 106', 'AMTH 108', ...phys] },
    { id: 'science-choice', group: 'Mathematics and natural science', label: 'One of CHEM 11, CHEM 12, PHYS 34, 113, 121, MATH 105, 123', choose: 1, from: ['CHEM 11', 'CHEM 12', 'PHYS 34', 'PHYS 113', 'PHYS 121', 'MATH 105', 'MATH 123'] },
    {
      id: 'engr', group: 'Engineering', label: 'ENGR 1; CSEN 10, 11, 12, 177; ECEN core',
      all: ['ENGR 1', ...nums('CSEN', [10, 11, 12, 177]), ...nums('ECEN', [20, 21, 50, 100, 115, 120, 121, 122, 133, 142, 192, 194, 195, 196])],
    },
    {
      id: 'electives-digital', group: 'Technical electives', label: '2 of ECEN 123, 127, 131, 162, 180', choose: 2,
      from: ['ECEN 123', 'ECEN 127', 'ECEN 131', 'ECEN 162', 'ECEN 180', 'CSEN 79', 'CSCI 163'],
      note: 'CSEN 79 or CSCI 163 can replace one of these.',
    },
    {
      id: 'electives-other', group: 'Technical electives', label: '2 more ECEN 100-level electives', choose: 2, from: [range('ECEN', 100, 187)],
      note: 'Any undergraduate ECEN 100-level elective (not ECEN 188 or 189). With advisor approval, at most one technical elective can be a CSEN course.',
    },
    {
      id: 'professional', group: 'Professional development', label: 'Professional development experience', manual: true,
      note: 'One of: 4+ units of study abroad; co-op with ECEN 188 and 189; 3 units of ENGR 110; 2+ extra upper-division or graduate units; an approved engineering or science minor or second major; 10+ units in the BS/MS; 2 units of peer education; or 2 units of ECEN 199 research.',
    },
  ]);

  // ---------------- Engineering (BS), general engineering ----------------
  const general = base('general-engineering-bs', 'Engineering (BS), general engineering', 'general-engineering.html', 'Engineering Major (BS)', [
    { id: 'math-science', group: 'Mathematics and natural science', label: 'Math and science', all: ['MATH 11', 'MATH 12', 'MATH 13', 'MATH 14', 'AMTH 106', ['CHEM 11', 'CHEM 11T'], ...phys] },
    { id: 'amth-108', group: 'Mathematics and natural science', label: 'AMTH 108 or an approved upper-division math elective', choose: 1, from: ['AMTH 108', range('MATH', 100, 199), range('AMTH', 100, 199)] },
    {
      id: 'engr', group: 'Engineering', label: 'Engineering core',
      all: ['ENGR 1', 'ENGR 1L', 'ENGR 2', 'ENGR 110', 'BIOE 111', 'CENG 41', 'CENG 43', ['CSEN 10', 'CSEN 11', 'CSCI 10', 'OMIS 30'], 'ECEN 21', 'ECEN 50', 'ECEN 115', 'MECH 10L', 'MECH 11', 'MECH 15', 'MECH 121'],
    },
    { id: 'engl', group: 'Advanced writing', label: 'ENGL 181', all: ['ENGL 181'] },
    { id: 'concentration', group: 'Concentration', label: 'Upper-division concentration (36 units)', manual: true, note: '36 upper-division units forming a coherent concentration, chosen with your advisor.' },
    {
      id: 'design', group: 'Design sequence', label: 'ENGR 193 or 197A; ENGR 163; ENGR 194–196 or 197B–D',
      all: [['ENGR 193', 'ENGR 197A'], 'ENGR 163', ['ENGR 194', 'ENGR 197B'], ['ENGR 195', 'ENGR 197C'], ['ENGR 196', 'ENGR 197D']],
      note: 'With permission, another department\'s senior design sequence can be used instead (BIOE, CENG, CSEN, ECEN or MECH 194–196).',
    },
  ]);

  const programs = [cse, wde, bioMolecular, bioDevice, bioPremed, civil, mech, ee, ece, general];
  if (typeof module !== 'undefined' && module.exports) module.exports = programs;
  else {
    root.SRH = root.SRH || {};
    (root.SRH.programs = root.SRH.programs || []).push(...programs);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
