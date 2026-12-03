// Pretend the student already opened Find Course Sections for these courses.
// Sections, times and seats are made up for the demo.
(async function () {
  const P = 'Winter 2030 Quarter';
  const rows = [
    ['PHYS 31-1', 'Lecture', 'Closed', '56/56', 'M W F | 9:15 AM - 10:20 AM', 'RM 1308 SCDI'],
    ['PHYS 31-2', 'Lecture', 'Closed', '57/56', 'M W F | 10:30 AM - 11:35 AM', 'RM 1308 SCDI'],
    ['PHYS 31-4', 'Lecture', 'Open', '52/56', 'M W F | 1:00 PM - 2:05 PM', 'RM 1308 SCDI'],
    ['PHYS 31-5', 'Lecture', 'Open', '40/56', 'M W F | 2:15 PM - 3:20 PM', 'RM 1308 SCDI'],
    ['PHYS 31-15', 'Laboratory', 'Open', '20/24', 'Th | 8:00 AM - 10:00 AM', 'RM 2319 SCDI'],
    ['PHYS 31-18', 'Laboratory', 'Closed', '24/24', 'Th | 3:30 PM - 5:30 PM', 'RM 2319 SCDI'],
    ['PHYS 31-20', 'Laboratory', 'Open', '22/24', 'F | 1:00 PM - 3:00 PM', 'RM 2319 SCDI'],
    ['PHYS 31-21', 'Laboratory', 'Waitlist', '25/24', 'T | 3:30 PM - 5:30 PM', 'RM 2319 SCDI'],
    ['CHEM 11-3', 'Lecture', 'Open', '80/90', 'T Th | 10:00 AM - 11:40 AM', 'RM 3115 SCDI'],
    ['CHEM 11-20', 'Laboratory', 'Open', '18/24', 'W | 5:30 PM - 8:15 PM', 'RM 1307 SCDI'],
    // Other classes offered that quarter, for the "reach your units goal" suggestions.
    ['CSEN 19-1', 'Lecture', 'Open', '30/40', 'M W F | 10:30 AM - 11:35 AM', 'RM 206 Heafey'],
    ['MATH 14-2', 'Lecture', 'Open', '25/35', 'T Th | 2:00 PM - 3:40 PM', 'RM 102 Kenna'],
    ['RSOC 9-1', 'Lecture', 'Open', '20/30', 'T Th | 12:10 PM - 1:50 PM', 'RM 108 Kenna'],
    ['ENGR 1-3', 'Lecture', 'Open', '50/60', 'T | 9:00 AM - 9:50 AM', 'RM 1302 SCDI'],
  ];
  const TITLES = {
    PHYS: 'Physics for Scientists and Engineers I', CHEM: 'General Chemistry I', CSEN: 'Discrete Mathematics',
    MATH: 'Calculus and Analytic Geometry IV', RSOC: 'Ways of Understanding Religions', ENGR: 'Introduction to Engineering',
  };
  const TAGS = {
    PHYS: 'Core Explorations :: Natural Science', CHEM: 'Core Explorations :: Natural Science',
    RSOC: 'Core Foundations :: Religion, Theology and Culture 1',
  };
  const now = Date.now() - 4 * 60000;
  const sections = {};
  for (const [id, format, status, cap, when, room] of rows) {
    const s = SRH.normalizeSection({
      'Course Section': `${id} - ${TITLES[id.split(' ')[0]]}`,
      'Instructional Format': format,
      'Section Status': status,
      'Enrolled/Capacity': cap,
      'Meeting Patterns': when,
      Locations: room,
      'Course Tags': TAGS[id.split(' ')[0]] || '',
      'Start Date': '01/07/2030',
      'End Date': '03/22/2030',
      'Academic Period': P,
    });
    sections[s.id] = { ...s, seenAt: now };
  }
  await chrome.storage.local.set({ [`srh:v1:${SRH.tenantFromUrl(window.SRH_DEMO_URL)}`]: { sections, plans: {}, registered: {}, activePlan: null, credits: ['CSEN 10', 'CSEN 10L', 'MATH 11', 'MATH 12'] } });
})();
