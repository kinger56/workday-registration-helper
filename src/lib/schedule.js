// Pure scheduling logic: no DOM, no Chrome APIs.
// Loaded as a content script in the browser (exposes globalThis.SRH)
// and with require() in the Node tests (module.exports).
(function (root) {
  'use strict';

  const DAY_TOKENS = ['M', 'T', 'W', 'Th', 'F', 'Sa', 'Su'];
  const TIME_RANGE = /(\d{1,2}:\d{2}\s*[AP]M)\s*-\s*(\d{1,2}:\d{2}\s*[AP]M)/i;

  // "2:15 PM" -> minutes after midnight (855)
  function parseClock(text) {
    const m = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(String(text).trim());
    if (!m) return null;
    let hours = Number(m[1]) % 12;
    if (m[3].toUpperCase() === 'PM') hours += 12;
    return hours * 60 + Number(m[2]);
  }

  // 855 -> "2:15 PM"
  function formatClock(minutes) {
    const h24 = Math.floor(minutes / 60);
    const mins = String(minutes % 60).padStart(2, '0');
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mins} ${suffix}`;
  }

  // "01/04/2027" -> "2027-01-04" (sorts and compares as text)
  function parseDate(text) {
    const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(String(text || ''));
    return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
  }

  // Workday writes one meeting per line:
  //   "M W F | 10:30 AM - 11:35 AM | RM 1308 SCDI"
  //   "T Th | 2:00 PM - 3:40 PM"
  function parseMeetingPatterns(text) {
    const meetings = [];
    for (const line of String(text || '').split(/\n+/)) {
      const parts = line.split('|').map((p) => p.trim());
      const timeIndex = parts.findIndex((p) => TIME_RANGE.test(p));
      if (timeIndex < 1) continue;
      const days = parts[timeIndex - 1].split(/\s+/).filter((d) => DAY_TOKENS.includes(d));
      const [, from, to] = TIME_RANGE.exec(parts[timeIndex]);
      const start = parseClock(from);
      const end = parseClock(to);
      if (!days.length || start == null || end == null) continue;
      const location = parts.slice(timeIndex + 1).filter(Boolean).join(' ');
      meetings.push({ days, start, end, location });
    }
    return meetings;
  }

  // "PHYS 31-18 - Physics for Scientists and Engineers I (-)"
  //   -> { course: "PHYS 31", section: "18", title: "Physics for Scientists and Engineers I" }
  function parseSectionTitle(text) {
    const m = /^([A-Z]{2,5})\s+(\w+)-(\w+)\s+-\s+(.*?)(?:\s*\(-\))?\s*$/.exec(String(text || '').split('\n')[0].trim());
    if (!m) return null;
    return { course: `${m[1]} ${m[2]}`, section: m[3], title: m[4] };
  }

  // Turn one table row ({ "Column Header": "cell text" }) into a section object.
  // Works for all three pages: a saved schedule, View My Courses and Find Course Sections.
  function normalizeSection(row, context) {
    const pick = (...names) => {
      for (const n of names) if (row[n] != null && String(row[n]).trim() !== '') return String(row[n]).trim();
      return '';
    };
    const parsed = parseSectionTitle(pick('Course Section', 'Section'));
    if (!parsed) return null;

    const period = pick('Academic Period') || (context && context.period) || 'Unknown period';
    let meetingText = pick('Meeting Patterns');
    // Find Course Sections puts the room in its own "Locations" column.
    const locations = pick('Locations');
    if (locations && meetingText && !meetingText.includes(locations)) meetingText += ` | ${locations}`;

    const section = {
      id: `${period}|${parsed.course}-${parsed.section}`,
      period,
      course: parsed.course,
      section: parsed.section,
      title: parsed.title,
      format: pick('Instructional Format') || 'Section',
      instructor: pick('Instructor', 'All Instructors'),
      meetings: parseMeetingPatterns(meetingText),
      start: parseDate(pick('Start Date')),
      end: parseDate(pick('End Date')),
      units: pick('Units') || null,
    };

    const status = pick('Section Status');
    if (status) section.status = status; // Open, Closed, Waitlist

    const registration = pick('Registration Status');
    if (registration) section.registration = registration; // Registered, Dropped, ...

    const seats = /(\d+)\s*\/\s*(\d+)/.exec(pick('Enrolled/Capacity'));
    if (seats) {
      section.enrolled = Number(seats[1]);
      section.capacity = Number(seats[2]);
      section.seatsLeft = Math.max(0, section.capacity - section.enrolled);
    }

    const tags = pick('Course Tags');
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

  // Every way to pick one section of each needed format (e.g. one Lecture + one Laboratory),
  // keeping only combinations that are not closed and fit around `fixed`.
  function findCourseOptions({ course, period, formats, known, fixed, limit = 5, now = Date.now() }) {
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

    return combos
      .map((sections) => ({ sections, score: scoreCombo(sections, now) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ sections }) => ({
        sections: sections.slice().sort((a, b) => formatRank(a.format) - formatRank(b.format)),
        waitlist: sections.some((s) => s.status === 'Waitlist'),
        seatsLeft: minSeats(sections),
        stale: sections.some((s) => isStale(s, now)),
        noTime: sections.some(hasNoTime),
      }));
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
  function findTagAlternatives({ course, period, known, fixed, exclude, limit = 5, now = Date.now() }) {
    const tags = new Set(known.filter((s) => s.course === course && s.tags).flatMap((s) => s.tags));
    if (!tags.size) return [];
    const others = groupByCourse(
      known.filter((s) => s.period === period && !exclude.has(s.course) && (s.tags || []).some((t) => tags.has(t)))
    );
    const results = [];
    for (const [other, sections] of others) {
      const formats = [...new Set(sections.map((s) => s.format))];
      const [best] = findCourseOptions({ course: other, period, formats, known, fixed, limit: 1, now });
      if (best) {
        const shared = (sections[0].tags || []).filter((t) => tags.has(t));
        results.push({ course: other, title: sections[0].title, sharedTags: shared, option: best });
      }
    }
    return results.slice(0, limit);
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
  function analyzePlan({ plan, registered, known, now = Date.now() }) {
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
      const options = findCourseOptions({ course, period, formats, known, fixed, now });
      const tagOptions = findTagAlternatives({ course, period, known, fixed, exclude, now });
      const seenOtherSections = known.some(
        (s) => s.course === course && s.period === period && !sections.some((p) => p.id === s.id)
      );
      // Formats where every section seen is closed, e.g. ["Lecture"]: the reason nothing fits.
      const fullFormats = seenOtherSections
        ? formats.filter((f) => !known.some((s) => s.course === course && s.period === period && s.format === f && isUsable(s)))
        : [];
      results.push({ ...base, state, options, tagOptions, seenOtherSections, fullFormats });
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
    normalizeSection,
    sectionsConflict,
    findCourseOptions,
    findTagAlternatives,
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
