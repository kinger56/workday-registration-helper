# Registration Helper for Workday

A Chrome extension for colleges that use Workday Student. Built at Santa Clara University, written to work at other Workday schools. When a class in your saved schedule is **closed**, or **doesn't register**, it shows the open sections that still fit around the rest of your schedule, including lecture + lab pairs and other courses that fill the same Core requirement.

![The panel on a demo saved schedule](docs/demo-panel.jpg)

## Why

Registering from a saved schedule usually works, until one class is full. Then you are left with every other class registered and a few minutes to dig through the course list for a section that fits. This extension does that search for you.

## What it does

- **Before registration:** open a saved schedule and it flags any class that is Closed or Waitlist, then lists backups that fit the rest of that plan.
- **After registration:** open **View My Courses** and it finds the classes from your plan that didn't register, then lists backups that fit around what you actually got.
- **Lecture + lab pairs:** for courses like PHYS 31 it picks one lecture and one lab that don't clash with each other or with your other classes.
- **Same requirement:** if a course carries a Course Tag (such as `Core Explorations :: Natural Science`), it also suggests other courses with that tag that fit.
- **Your classes, then three ready-made schedules:** after the survey (quarter, year, units, times, days off), **Your classes** lists what your major needs next, in your department's 4-year plan order, up to your units goal (what you've taken comes from View My Courses and classes you mark on the map; prerequisites and labs are checked). Remove any with ×, or search to add others ("math 13", "ENGL 2A", or words from the title, such as "ethics"). **Look up sections and make my options** searches the course search for them and builds 3 schedules from your list with open seats, no overlaps and labs paired. **Save all 3** makes them Workday saved schedules. Register from one; if a class fails, the panel finds a section that fits around what you got, or a class to move to make room.
- **Your preferences:** four quick questions (your year, units per term, earliest class and latest end, days off). Backups outside your times or days are left out unless nothing else fits, and the panel adds up the units in your plan against your range.
- **Prerequisites (SCU):** backups you can't take yet, because of a missing prerequisite or class standing, or classes you've already taken, are hidden and listed with the reason. Prerequisites that need a person to read them (majors only, placement, "MATH 30 and 31, or MATH 11, 12, and 13") are shown, not hidden.
- **My schedule:** one place for your whole schedule: a week view, total units against your goal, clashes and closed sections flagged. "Add to my schedule" on any suggestion swaps that course in. When it's right, save it to Workday: from the course search, **Create** makes a new saved schedule with every class in it (lecture and lab included), or from an existing saved schedule's **Add Course Sections**, **Add** puts the classes into that one.
- **Ranking:** open before waitlist, more seats first, and a small bonus for no 8 AM classes.
- Shows when each section was last seen, so you know how fresh the seat count is.
- **Your major (the first tab):** shows which major requirements you've finished, are taking, or still need, from the classes in View My Courses plus any AP or transfer credit you mark. Course search results and backups are labelled with what they count toward, and full classes get backups that fill the same requirement.
- **4-year plan map:** your major's classes by year and quarter, green when done, dashed green when you're taking or registered for them, red when still needed. Click a class to see arrows to its prerequisites and what it unlocks; **Full size** shows them all. SCU CSE follows the School of Engineering's sample 4-year plan; other majors are ordered by prerequisites.
- **Move and resize:** drag the header to move the open panel, drag any side or corner to resize it, and use A− / A+ to make text smaller or bigger (↺ resets). It remembers where you left it.

## What it never does

- It never registers you or drops a class, and never clicks Register or Start Registration.
- The only thing it changes in Workday is a **saved schedule**: it creates one or adds classes to one, and only when you click **Create** or **Add** in the panel. It then makes the same clicks you would (search, tick, Add Sections, OK), one class at a time, and shows you anything Workday refuses.
- It only searches Workday when you click **Look up sections and make my options** (or **Look up seats again**) (it opens the course search and searches each class, reading the results). Otherwise it reads only the pages you open.
- It never sends data anywhere. Everything stays in your browser (`chrome.storage.local`), and the **Clear data** button removes it. See the [privacy policy](PRIVACY.md).

## Install

The extension isn't in the Chrome Web Store yet, so it installs from GitHub in about two minutes:

1. Go to the [latest release](https://github.com/kinger56/workday-registration-helper/releases/latest) and download `workday-registration-helper-<version>.zip`.
2. Unzip it. You get a folder containing `manifest.json`.
3. In Chrome, go to `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the unzipped folder. Keep the folder: Chrome loads the extension from it.
5. Open your school's Workday (any `*.myworkday.com` address). A red **Registration Helper** tab appears on the right edge of registration pages. Click it to open; drag the closed tab up or down if it covers something.

Chrome may show a reminder about developer-mode extensions; that's normal for extensions installed this way.

**Updating:** download the new release, replace the folder's contents, then click the reload arrow on the extension's card in `chrome://extensions`.

## How to use it

1. **View My Saved Schedules** → click a schedule's name. The helper reads it.
2. For any class marked *At risk*, open **SCU Find Course Sections** (not the plain "Find Course Sections", which hides seats and lecture/lab), choose the quarter, and search the course (for example `PHYS 31`). The helper remembers every section shown, with its seats.
3. Go back to the saved schedule to see the backups.
4. After registering, open **View My Courses**. Anything missing is marked *Missing*, with backups that fit.

## How it works

| File | What it does |
| --- | --- |
| `src/lib/schedule.js` | Pure logic with no browser code: parses Workday's meeting patterns (`M W F \| 10:30 AM - 11:35 AM`), checks time conflicts, builds lecture + lab combinations and ranks them. |
| `src/schools.js` | Per-school settings, and how a page is recognised from its title. |
| `src/content/parse.js` | Reads Workday's tables by their column headers, including two-row headers, and finds which term each table belongs to. |
| `src/content/store.js` | Saves sections, plans and registered classes in `chrome.storage.local`. |
| `src/content/panel.js` | The panel, drawn in a shadow root so Workday's styles don't affect it. |
| `src/content/main.js` | Re-reads the page whenever Workday changes it (Workday is a single-page app). |

Finding backups is a small constraint-satisfaction problem. For each course, it takes every combination of one section per required format (Lecture, Laboratory, …), drops the ones that are closed or clash with a fixed set of classes, and sorts the rest.

## Schools

| School | Status |
| --- | --- |
| Santa Clara University | Tested on real pages |
| Other Workday schools | General rules: should work, not yet tested |

The extension runs on every `*.myworkday.com` page but only shows the panel on registration pages (saved schedules, My Courses, course search). Each school's data is stored separately.

Schools word things differently, so the reader accepts:

- **Class names** such as `PHYS 31-18 - Title`, `CS 101-001 - Title`, `MATH-2414-003` and `ART H 1A-2`
- **Days** such as `M W F`, `MWF`, `TR`, `TTh`, `Tu Th` and `Mon/Wed/Fri`
- **Times** in 12-hour or 24-hour format, including `11:00 - 12:15 PM`
- **Terms** such as `Winter 2027 Quarter`, `Fall 2026 Semester` and `2026 Fall`
- **Seats** written as `26/30`, `25 of 30`, a *Seats Available* column, or separate *Capacity* and *Enrolled* columns
- **Column names** under several common names (see `COLUMNS` in `src/lib/schedule.js`)

### Adding a school

Most schools need nothing. Add an entry to `src/schools.js` only for things that can't be guessed, such as the name of a school's own course-search report:

1. Find the school's Workday *tenant*: the first part of the path after `myworkday.com`. For `https://wd5.myworkday.com/example/d/home.htmld` it is `example`.
2. Copy the `scu` entry, change the key, and fill in what differs: `catalogReports`, extra `columns` names, or extra `pageTitles`.
3. Add a test with a row copied from that school's page, with names and IDs removed.

## Major requirements

Requirements come from each school's catalog, one file per school in `src/requirements/` (format in [`src/requirements/README.md`](src/requirements/README.md)).

| School | Majors | Catalog |
| --- | --- | --- |
| Santa Clara University | 49 majors (60 entries, counting tracks and emphases) across Engineering, Business, and Arts and Sciences | 2026–27 Undergraduate Bulletin |

About 89% of requirements are checked automatically. The rest (unit totals, unlisted "approved" course lists, advisor approvals) are shown as "check with your advisor", with the rule spelled out. Every major is marked **not yet checked by a student in it** until someone in that major compares it with the Bulletin: if that's you, please open an issue or pull request. This is not an official degree audit; your school's audit and your advisor have the final say. Grades and the University Core Curriculum are not included.

## Development

```bash
npm test
```

The tests use Node's built-in test runner (Node 18+), need no installs, and use made-up courses.

To see the panel without Workday, serve the folder and open `dev/demo.html`:

```bash
python3 -m http.server 8766
```

Then visit `http://localhost:8766/dev/demo.html`.

## Limits

- **Seat counts are only as fresh as the last time you opened the page.** Anything older than an hour is marked *check again* and ranked below fresh results.
- **Sections with no meeting time** (online or TBA) can't clash on paper, so they are labelled and ranked below sections with a time.
- **Lecture/lab pairing rules aren't on the pages it reads.** It pairs any lecture with any lab that fits. If a course requires a specific pair, Workday refuses it when you register; try the next suggestion.
- **Tested on SCU's Workday as of December 2026.** Other schools use the general rules until someone tests them. If Workday changes its tables, the panel says it couldn't read the page instead of failing silently, and `parse.js` needs updating.
- Workday's standard *Find Course Sections* report isn't supported (no seat counts or lecture/lab type). The panel points to *SCU Find Course Sections* instead.
- **Prerequisites come from the 2026-27 Bulletin, for SCU only.** About two thirds of SCU's 1,100 prerequisites are simple enough to check; the rest are shown as text. Grades aren't known, so "C- or better in CSEN 11" only checks that CSEN 11 was taken. Courses you took before Workday shows them (AP, transfer) count once you mark them as credit. Rebuild the data with `node scripts/build-scu-courses.js`.

Not affiliated with or endorsed by Workday, Inc. or any university.

## License

MIT
