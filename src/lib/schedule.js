// Pure scheduling logic: no DOM, no Chrome APIs.
// Loaded as a content script in the browser (exposes globalThis.SRH)
// and with require() in the Node tests (module.exports).
(function (root) {
  'use strict';

  // ---------- Reading Workday text ----------
  // Every school sets up Workday a little differently: column names, how classes
  // are written, day letters, term names. These functions accept the variations
  // and turn them into one standard form for the scheduling code below.

  // Standard day names used everywhere else: M T W Th F Sa Su
  const DAY_ORDER = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'Su'];
  const DAY_WORDS = {
    m: 'M', mo: 'M', mon: 'M', monday: 'M',
    t: 'T', tu: 'T', tue: 'T', tues: 'T', tuesday: 'T',
    w: 'W', we: 'W', wed: 'W', wednesday: 'W',
    th: 'Th', r: 'Th', thu: 'Th', thur: 'Th', thurs: 'Th', thursday: 'Th',
    f: 'F', fr: 'F', fri: 'F', friday: 'F',
    s: 'Sa', sa: 'Sa', sat: 'Sa', saturday: 'Sa',
    u: 'Su', su: 'Su', sun: 'Su', sunday: 'Su',
  };
  // Letters that can appear run together, as in "MWF", "TTh", "TR" or "MTWRF".
  const DAY_CHUNKS = ['th', 'tu', 'sa', 'su', 'm', 't', 'w', 'r', 'f', 's', 'u'];

  // Splits a run like "TTh" into days; returns null unless the whole word is days.
  function splitDayRun(word) {
    const days = [];
    let i = 0;
    const lower = word.toLowerCase();
    while (i < lower.length) {
      const chunk = DAY_CHUNKS.find((c) => lower.startsWith(c, i));
      if (!chunk) return null;
      days.push(DAY_WORDS[chunk]);
      i += chunk.length;
    }
    return days;
  }

  // "M W F", "MWF", "Mon/Wed/Fri", "TR", "Tu Th" -> ["M", "W", "F"] etc.
  function parseDays(text) {
    const found = new Set();
    for (const word of String(text || '').split(/[\s,/|&+]+/).filter(Boolean)) {
      const lower = word.toLowerCase().replace(/\.$/, '');
      if (DAY_WORDS[lower]) found.add(DAY_WORDS[lower]);
      else if (/^[a-z]{2,7}$/i.test(word)) (splitDayRun(word) || []).forEach((d) => found.add(d));
    }
    return DAY_ORDER.filter((d) => found.has(d));
  }

  // Times are always written h:mm, with or without AM/PM (24-hour clocks have none).
  const TIME_RANGE = /(\d{1,2}:\d{2})\s*([ap]\.?\s?m\.?)?\s*[-–—]\s*(\d{1,2}:\d{2})\s*([ap]\.?\s?m\.?)?/i;

  function clockMinutes(hm, suffix) {
    const [h, m] = hm.split(':').map(Number);
    if (!suffix) return h * 60 + m;
    const pm = /^p/i.test(suffix);
    return ((h % 12) + (pm ? 12 : 0)) * 60 + m;
  }

  // "2:15 PM" -> 855, "14:15" -> 855
  function parseClock(text) {
    const m = /^(\d{1,2}:\d{2})\s*([ap]\.?\s?m\.?)?$/i.exec(String(text).trim());
    return m ? clockMinutes(m[1], m[2]) : null;
  }

  // 855 -> "2:15 PM"
  function formatClock(minutes) {
    const h24 = Math.floor(minutes / 60);
    const mins = String(minutes % 60).padStart(2, '0');
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mins} ${suffix}`;
  }

  // "01/04/2027" or "2027-01-04" -> "2027-01-04" (sorts and compares as text)
  function parseDate(text) {
    const us = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(text || ''));
    if (us) return `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
    const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(String(text || ''));
    return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : null;
  }

  // One meeting per line. Examples from different schools:
  //   "M W F | 10:30 AM - 11:35 AM | RM 1308 SCDI"
  //   "MWF 9:00 AM - 9:50 AM"            "TR | 13:00 - 14:15 | Hall 2"
  //   "Mon/Wed 10:00 AM - 11:15 AM"     "01/04/2027 - 03/19/2027 | MWF | 10:30 AM - 11:20 AM"
  function parseMeetingPatterns(text) {
    const meetings = [];
    for (const line of String(text || '').split(/\n+/)) {
      const parts = line.split('|').map((p) => p.trim());
      const timeIndex = parts.findIndex((p) => TIME_RANGE.test(p));
      if (timeIndex < 0) continue;
      const match = TIME_RANGE.exec(parts[timeIndex]);
      const before = parts[timeIndex].slice(0, match.index).trim();
      const days = parseDays(before || parts[timeIndex - 1] || '');

      // "11:00 - 12:15 PM": the start borrows the end's AM/PM unless that puts it after the end.
      const end = clockMinutes(match[3], match[4]);
      let start = clockMinutes(match[1], match[2] || match[4]);
      if (!match[2] && match[4] && start > end) start = clockMinutes(match[1], 'am');

      if (!days.length) continue;
      const after = parts[timeIndex].slice(match.index + match[0].length).trim();
      const location = [after, ...parts.slice(timeIndex + 1)].filter(Boolean).join(' ');
      meetings.push({ days, start, end, location });
    }
    return meetings;
  }

  // "PHYS 31-18 - Physics I (-)"  -> course "PHYS 31",  section "18"
  // "MATH-2414-003 - Calculus II" -> course "MATH-2414", section "003"
  // "ART H 1A-2 - Art History"    -> course "ART H 1A",  section "2"
  // "CHEM 1A-01"                  -> course "CHEM 1A",   section "01" (no title)
  function parseSectionTitle(text) {
    const line = String(text || '').split('\n')[0].trim().replace(/\s*\(-\)\s*$/, '');
    const m = /^(.+?)-([A-Za-z0-9]+)(?:\s+-\s+(.+))?$/.exec(line);
    if (!m) return null;
    const course = m[1].trim().replace(/\s+/g, ' ');
    if (!/[A-Za-z]/.test(course) || !/\d/.test(course) || course.length > 24) return null;
    return { course, section: m[2], title: (m[3] || '').trim() || course };
  }

  // Term names: "Winter 2027 Quarter", "Fall 2026 Semester", "2026 Fall",
  // "Spring 2027 Quarter (03/30/2027-06/10/2027)", "Winter 2027 Quarter Session 2".
  const PERIOD = /^((?:Fall|Autumn|Winter|Spring|Summer)\s+\d{4}|\d{4}\s+(?:Fall|Autumn|Winter|Spring|Summer))(?:\s+(?:Quarter|Semester|Term|Trimester))?/i;

  function isPeriodLabel(text) {
    const t = String(text || '').trim();
    return t.length < 80 && PERIOD.test(t);
  }

  // Same term written slightly differently on different pages -> one key,
  // e.g. "winter 2027 quarter (01/04/2027-03/19/2027)" -> "Winter 2027 Quarter".
  function normalizePeriod(text) {
    const t = String(text || '').trim();
    const m = PERIOD.exec(t);
    if (!m) return t || null;
    return m[0].replace(/\s+/g, ' ').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }

  function normalizeStatus(text) {
    const t = String(text || '').toLowerCase();
    if (!t) return '';
    if (/wait/.test(t)) return 'Waitlist';
    if (/closed|full|cancel/.test(t)) return 'Closed';
    if (/open|available/.test(t)) return 'Open';
    return String(text).trim();
  }

  function normalizeRegistration(text) {
    const t = String(text || '').toLowerCase();
    if (!t) return '';
    if (/wait/.test(t)) return 'Waitlisted';
    if (/drop|withdr|not |cancel/.test(t)) return String(text).trim();
    if (/registered|enrolled/.test(t)) return 'Registered';
    return String(text).trim();
  }

  const FORMAT_WORDS = [
    [/^(lec|lecture)/i, 'Lecture'],
    [/^(lab|laboratory)/i, 'Laboratory'],
    [/^(dis|disc|discussion)/i, 'Discussion'],
    [/^(sem|seminar)/i, 'Seminar'],
    [/^(rec|recitation)/i, 'Recitation'],
    [/^(stu|studio)/i, 'Studio'],
  ];

  // "LEC" -> "Lecture". With no format column, guess from the title ("... Lab").
  function normalizeFormat(text, title) {
    const t = String(text || '').trim();
    if (t) {
      const hit = FORMAT_WORDS.find(([re]) => re.test(t));
      return hit ? hit[1] : t;
    }
    if (/\blab(oratory)?\b/i.test(title || '')) return 'Laboratory';
    if (/\bdiscussion\b/i.test(title || '')) return 'Discussion';
    return 'Section';
  }

  // The column names each piece of information goes by at different schools.
  // A school's settings can add more (see src/schools.js).
  const COLUMNS = {
    section: ['course section', 'section', 'course section listing', 'section listing'],
    status: ['section status', 'enrollment status', 'class status', 'availability'],
    registration: ['registration status', 'my registration status'],
    seatsPair: ['enrolled/capacity', 'enrollment/capacity', 'enrolled / capacity'],
    seatsLeft: ['seats available', 'available seats', 'open seats', 'seats remaining', 'seats open', 'remaining seats'],
    capacity: ['capacity', 'section capacity', 'enrollment capacity', 'max enrollment'],
    enrolled: ['enrolled', 'total enrolled', 'current enrollment', 'enrollment count'],
    meetings: ['meeting patterns', 'meeting pattern', 'meeting times', 'meeting information', 'days and times'],
    locations: ['locations', 'location', 'room', 'rooms'],
    format: ['instructional format', 'format', 'component', 'instructional method'],
    instructor: ['instructor', 'instructors', 'all instructors', 'instructor(s)', 'primary instructor'],
    period: ['academic period', 'term', 'academic term'],
    tags: ['course tags', 'section tags', 'requirement designations'],
    start: ['start date', 'section start date'],
    end: ['end date', 'section end date'],
    units: ['units', 'credits', 'credit hours', 'minimum units'],
  };

  // Turn one table row ({ "Column Header": "cell text" }) into a section object.
  //   context.period:  the term shown above the table, if the row has none
  //   context.columns: extra column names from the school's settings
  function normalizeSection(row, context) {
    const ctx = context || {};
    const cells = {};
    for (const [k, v] of Object.entries(row)) cells[k.trim().toLowerCase()] = v == null ? '' : String(v).trim();
    const pick = (field) => {
      const names = COLUMNS[field].concat(((ctx.columns || {})[field] || []).map((n) => n.toLowerCase()));
      for (const n of names) if (cells[n]) return cells[n];
      return '';
    };

    const parsed = parseSectionTitle(pick('section'));
    if (!parsed) return null;

    const period = normalizePeriod(pick('period') || ctx.period) || 'Unknown period';
    let meetingText = pick('meetings');
    const locations = pick('locations');
    if (locations && meetingText && !meetingText.includes(locations)) meetingText += ` | ${locations}`;

    const section = {
      id: `${period}|${parsed.course}-${parsed.section}`,
      period,
      course: parsed.course,
      section: parsed.section,
      title: parsed.title,
      format: normalizeFormat(pick('format'), parsed.title),
      instructor: pick('instructor'),
      meetings: parseMeetingPatterns(meetingText),
      start: parseDate(pick('start')),
      end: parseDate(pick('end')),
      units: pick('units') || null,
    };

    const status = normalizeStatus(pick('status'));
    if (status) section.status = status;

    const registration = normalizeRegistration(pick('registration'));
    if (registration) section.registration = registration;

    // Seats come as "26/25", "25 of 30", a "seats left" number, or capacity + enrolled.
    const pair = /(\d+)\s*(?:\/|of)\s*(\d+)/i.exec(pick('seatsPair'));
    const left = /(\d+)/.exec(pick('seatsLeft'));
    const cap = /(\d+)/.exec(pick('capacity'));
    const enr = /(\d+)/.exec(pick('enrolled'));
    if (pair) {
      section.enrolled = Number(pair[1]);
      section.capacity = Number(pair[2]);
      section.seatsLeft = Math.max(0, section.capacity - section.enrolled);
    } else if (left) {
      section.seatsLeft = Number(left[1]);
    } else if (cap && enr) {
      section.capacity = Number(cap[1]);
      section.enrolled = Number(enr[1]);
      section.seatsLeft = Math.max(0, section.capacity - section.enrolled);
    }

    const tags = pick('tags');
    if (tags) section.tags = tags.split('\n').map((t) => t.trim()).filter(Boolean);

    return section;
  }

  function datesOverlap(a, b) {
    if (!a.start || !a.end || !b.start || !b.end) return true; // unknown: assume same term
    return a.start <= b.end && b.start <= a.end;
  }

  // Do two sections meet at the same time on the same day?
  function sectionsConflict(a, b) {
    if (!datesOverlap(a, b)) return false;
    for (const x of a.meetings || []) {
      for (const y of b.meetings || []) {
        const sharedDay = x.days.some((d) => y.days.includes(d));
        if (sharedDay && x.start < y.end && y.start < x.end) return true;
      }
    }
    return false;
  }

  function isUsable(section) {
    return section.status !== 'Closed';
  }

  const DAY_NAME = { M: 'Monday', T: 'Tuesday', W: 'Wednesday', Th: 'Thursday', F: 'Friday', Sa: 'Saturday', Su: 'Sunday' };

  // What about these sections goes against the student's preferences, e.g.
  // ["starts 8:00 AM", "meets Friday"]. prefs: { earliest, latest } in minutes after
  // midnight, daysOff: ["F"]. Empty when they fit or there are no preferences.
  function prefIssues(sections, prefs) {
    if (!prefs) return [];
    const issues = new Set();
    for (const s of sections) {
      for (const m of s.meetings || []) {
        if (prefs.earliest != null && m.start < prefs.earliest) issues.add(`starts ${formatClock(m.start)}`);
        if (prefs.latest != null && m.end > prefs.latest) issues.add(`ends ${formatClock(m.end)}`);
        for (const d of m.days) if ((prefs.daysOff || []).includes(d)) issues.add(`meets ${DAY_NAME[d] || d}`);
      }
    }
    return [...issues];
  }

  // Every way to pick one section of each needed format (e.g. one Lecture + one Laboratory),
  // keeping only combinations that are not closed and fit around `fixed`.
  // With `prefs`, combinations that break a preference are left out when any others
  // fit; if none do, they are kept and each carries its `prefIssues`. The returned
  // array's `outsidePrefs` says how many were left out.
  function findCourseOptions({ course, period, formats, known, fixed, limit = 5, now = Date.now(), prefs = null }) {
    const candidates = known.filter((s) => s.course === course && s.period === period);
    const byFormat = formats.map((f) => candidates.filter((s) => s.format === f && isUsable(s)));
    if (byFormat.some((list) => list.length === 0)) return [];

    let combos = [[]];
    for (const list of byFormat) {
      const next = [];
      for (const combo of combos) {
        for (const s of list) {
          if (combo.some((c) => sectionsConflict(c, s))) continue;
          if (fixed.some((f) => sectionsConflict(f, s))) continue;
          next.push(combo.concat(s));
        }
      }
      combos = next;
    }

    let scored = combos.map((sections) => ({ sections, score: scoreCombo(sections, now), issues: prefIssues(sections, prefs) }));
    const fitting = scored.filter((c) => !c.issues.length);
    const outsidePrefs = fitting.length ? scored.length - fitting.length : 0;
    if (fitting.length) scored = fitting;
    const options = scored
      .sort((a, b) => b.score - a.score || a.issues.length - b.issues.length)
      .slice(0, limit)
      .map(({ sections, issues }) => ({
        sections: sections.slice().sort((a, b) => formatRank(a.format) - formatRank(b.format)),
        waitlist: sections.some((s) => s.status === 'Waitlist'),
        seatsLeft: minSeats(sections),
        stale: sections.some((s) => isStale(s, now)),
        noTime: sections.some(hasNoTime),
        prefIssues: issues,
      }));
    options.outsidePrefs = outsidePrefs;
    return options;
  }

  // Seats change by the minute during registration, so a count older than an hour
  // is treated as "check again".
  const STALE_MS = 60 * 60 * 1000;

  function isStale(section, now = Date.now()) {
    return typeof section.seenAt === 'number' && now - section.seenAt > STALE_MS;
  }

  // Online or "TBA" sections have no meeting time, so they can never clash on paper.
  function hasNoTime(section) {
    return !section.meetings || section.meetings.length === 0;
  }

  // Show the lecture first, then labs and everything else.
  function formatRank(format) {
    return format === 'Lecture' ? 0 : 1;
  }

  function minSeats(sections) {
    const known = sections.map((s) => s.seatsLeft).filter((n) => typeof n === 'number');
    return known.length ? Math.min(...known) : null;
  }

  // Higher is better: open beats waitlist, fresh seat counts beat old ones, a listed
  // meeting time beats none, more seats beats fewer, and no 8 AMs is a small bonus.
  function scoreCombo(sections, now = Date.now()) {
    let score = 0;
    if (sections.every((s) => s.status === 'Open')) score += 1000;
    if (sections.some((s) => s.status === 'Waitlist')) score -= 500;
    if (sections.some((s) => isStale(s, now))) score -= 200;
    if (sections.some(hasNoTime)) score -= 100;
    const seats = minSeats(sections);
    score += seats == null ? 5 : Math.min(seats, 50);
    const earliest = Math.min(...sections.flatMap((s) => s.meetings.map((m) => m.start)), 24 * 60);
    if (earliest >= 9 * 60) score += 3;
    return score;
  }

  function groupByCourse(sections) {
    const groups = new Map();
    for (const s of sections) {
      if (!groups.has(s.course)) groups.set(s.course, []);
      groups.get(s.course).push(s);
    }
    return groups;
  }

  // Other courses that share a Course Tag (for example a Core requirement) and fit.
  // eligible(course) -> { state, reason } (see src/lib/eligibility.js); courses that are
  // "taken" or "blocked" are skipped and added to `skipped`.
  function findTagAlternatives({ course, period, known, fixed, exclude, limit = 5, now = Date.now(), prefs = null, eligible = null, skipped = null }) {
    const tags = new Set(known.filter((s) => s.course === course && s.tags).flatMap((s) => s.tags));
    if (!tags.size) return [];
    const others = groupByCourse(
      known.filter((s) => s.period === period && !exclude.has(s.course) && (s.tags || []).some((t) => tags.has(t)))
    );
    const results = [];
    for (const [other, sections] of others) {
      const check = eligible ? eligible(other) : { state: 'ok' };
      if (check.state === 'taken' || check.state === 'blocked') {
        if (skipped) skipped.push({ course: other, ...check });
        continue;
      }
      const formats = [...new Set(sections.map((s) => s.format))];
      const [best] = findCourseOptions({ course: other, period, formats, known, fixed, limit: 1, now, prefs });
      if (best) {
        const shared = (sections[0].tags || []).filter((t) => tags.has(t));
        results.push({ course: other, title: sections[0].title, sharedTags: shared, option: best, eligibility: check });
      }
    }
    results.sort((a, b) => a.option.prefIssues.length - b.option.prefIssues.length);
    return results.slice(0, limit);
  }

  // When no section of `course` fits around `fixed`, try moving one other class to a
  // different open section to make room: [{ move: { course, from, to }, option }].
  function findRearrangements({ course, period, formats, known, fixed, prefs = null, now = Date.now(), limit = 3 }) {
    const out = [];
    const others = [...new Set(fixed.map((s) => s.course))];
    for (const other of others) {
      const from = fixed.filter((s) => s.course === other);
      const rest = fixed.filter((s) => s.course !== other);
      const otherFormats = [...new Set(from.map((s) => s.format))];
      const moves = findCourseOptions({ course: other, period, formats: otherFormats, known, fixed: rest, limit: 6, now, prefs })
        .filter((o) => !o.waitlist && !o.sections.every((s) => from.some((f) => f.id === s.id)));
      for (const move of moves) {
        const [option] = findCourseOptions({ course, period, formats, known, fixed: rest.concat(move.sections), limit: 1, now, prefs });
        if (option && !option.waitlist) {
          out.push({ move: { course: other, from, to: move.sections }, option });
          break; // one way per class to move is enough
        }
      }
      if (out.length >= limit) break;
    }
    return out;
  }

  // Has the student registered from this plan yet? Being registered for one class
  // early (for example a lab added before the window opens) does not count: at
  // least half of the plan's courses must be registered.
  function registrationDone(plan, registered) {
    const registeredCourses = new Set(
      (registered || []).filter((s) => s.registration === 'Registered').map((s) => s.course)
    );
    const planCourses = [...new Set(plan.map((s) => s.course))];
    if (!planCourses.length) return false;
    const done = planCourses.filter((c) => registeredCourses.has(c)).length;
    return done > 0 && done * 2 >= planCourses.length;
  }

  // The main question: for each course in the plan, is it fine, at risk, or missing,
  // and if it is not fine, what else fits?
  //   plan:       sections in the saved schedule being checked
  //   registered: sections from View My Courses for the same period, or null if not seen yet
  //   known:      every section the extension has seen (latest copy of each)
  //   now:        the current time in ms, so tests can control what counts as stale
  //   alternatives: optional ({ course, period, fixed, exclude, prefs, eligible, skipped }) =>
  //               other courses that fill the same major requirement (src/lib/requirements.js)
  //   prefs:      the student's time preferences (see prefIssues)
  //   eligible:   optional (course, period) => { state, reason } (src/lib/eligibility.js)
  function analyzePlan({ plan, registered, known, now = Date.now(), alternatives = null, prefs = null, eligible = null }) {
    const period = plan.length ? plan[0].period : null;
    const latest = new Map(known.map((s) => [s.id, s]));
    const current = (s) => ({ ...s, ...(latest.get(s.id) || {}) });
    const registeredNow = (registered || []).filter((s) => s.registration === 'Registered').map(current);
    const registeredCourses = new Set(registeredNow.map((s) => s.course));
    const afterRegistration = registrationDone(plan, registered);
    const planCourses = groupByCourse(plan.map(current));
    // Classes already registered but not in this plan still take up time.
    const registeredElsewhere = registeredNow.filter((s) => !planCourses.has(s.course));
    const exclude = new Set([...planCourses.keys(), ...registeredCourses]);

    const results = [];
    for (const [course, sections] of planCourses) {
      const base = { course, title: sections[0].title, planSections: sections };

      if (registeredCourses.has(course)) {
        results.push({ ...base, state: 'registered' });
        continue;
      }

      let state;
      let fixed;
      if (afterRegistration) {
        state = 'missing';
        fixed = registeredNow;
      } else {
        const problem = sections.some((s) => s.status === 'Closed' || s.status === 'Waitlist');
        state = problem ? 'at-risk' : 'ok';
        fixed = plan.map(current).filter((s) => s.course !== course).concat(registeredElsewhere);
      }

      if (state === 'ok') {
        results.push({ ...base, state });
        continue;
      }

      const formats = [...new Set(sections.map((s) => s.format))];
      const options = findCourseOptions({ course, period, formats, known, fixed, now, prefs });
      // Backups the student can't take (prerequisites, already taken) are hidden but listed.
      const skipped = [];
      const canTake = eligible ? (c) => eligible(c, period) : null;
      const tagOptions = findTagAlternatives({ course, period, known, fixed, exclude, now, prefs, eligible: canTake, skipped });
      const reqOptions = alternatives ? alternatives({ course, period, fixed, exclude, prefs, eligible: canTake, skipped }) : [];
      const hidden = [...new Map(skipped.map((x) => [x.course, x])).values()];
      const seenOtherSections = known.some(
        (s) => s.course === course && s.period === period && !sections.some((p) => p.id === s.id)
      );
      // Formats where every section seen is closed, e.g. ["Lecture"]: the reason nothing fits.
      const fullFormats = seenOtherSections
        ? formats.filter((f) => !known.some((s) => s.course === course && s.period === period && s.format === f && isUsable(s)))
        : [];
      // After registering, if nothing fits as things are, see if moving one class makes room.
      const rearrangements = state === 'missing' && !options.some((o) => !o.waitlist)
        ? findRearrangements({ course, period, formats, known, fixed, prefs, now })
        : [];
      results.push({ ...base, state, options, tagOptions, reqOptions, rearrangements, hidden, seenOtherSections, fullFormats });
    }

    const order = { missing: 0, 'at-risk': 1, ok: 2, registered: 3 };
    return results.sort((a, b) => order[a.state] - order[b.state]);
  }

  // Merge a fresh copy of a section into an older one without losing fields
  // the new page did not show (View My Courses has no seat counts, for example).
  function mergeSection(older, newer) {
    if (!older) return newer;
    const merged = { ...older };
    for (const [k, v] of Object.entries(newer)) {
      if (v != null && !(Array.isArray(v) && v.length === 0 && Array.isArray(older[k]) && older[k].length)) merged[k] = v;
    }
    return merged;
  }

  function describeMeetings(section) {
    if (!section.meetings || !section.meetings.length) return 'time not listed';
    return section.meetings
      .map((m) => `${m.days.join(' ')} ${formatClock(m.start)}–${formatClock(m.end)}`)
      .join('; ');
  }

  const api = {
    parseClock,
    formatClock,
    parseDate,
    parseMeetingPatterns,
    parseSectionTitle,
    parseDays,
    normalizePeriod,
    isPeriodLabel,
    normalizeStatus,
    normalizeRegistration,
    normalizeFormat,
    normalizeSection,
    sectionsConflict,
    findCourseOptions,
    findTagAlternatives,
    findRearrangements,
    prefIssues,
    analyzePlan,
    registrationDone,
    isStale,
    hasNoTime,
    mergeSection,
    describeMeetings,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SRH = Object.assign(root.SRH || {}, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
