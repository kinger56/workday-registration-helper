# SCU Registration Helper

A Chrome extension for Santa Clara University's Workday. When a class in your saved schedule is **closed**, or **doesn't register**, it shows the open sections that still fit around the rest of your schedule, including lecture + lab pairs and other courses that fill the same Core requirement.

![The panel on a demo saved schedule](docs/demo-panel.jpg)

## Why

Registering from a saved schedule usually works, until one class is full. Then you are left with every other class registered and a few minutes to dig through the course list for a section that fits. This extension does that search for you.

## What it does

- **Before registration:** open a saved schedule and it flags any class that is Closed or Waitlist, then lists backups that fit the rest of that plan.
- **After registration:** open **View My Courses** and it finds the classes from your plan that didn't register, then lists backups that fit around what you actually got.
- **Lecture + lab pairs:** for courses like PHYS 31 it picks one lecture and one lab that don't clash with each other or with your other classes.
- **Same requirement:** if a course carries a Course Tag (such as `Core Explorations :: Natural Science`), it also suggests other courses with that tag that fit.
- **Ranking:** open before waitlist, more seats first, and a small bonus for no 8 AM classes.
- Shows when each section was last seen, so you know how fresh the seat count is.

## What it never does

- It never clicks Register or changes anything in Workday. You add the class yourself.
- It never queries Workday by itself. It only reads pages you open.
- It never sends data anywhere. Everything stays in your browser (`chrome.storage.local`), and the **Clear data** button removes it.

## Install (developer mode)

1. Download or clone this repository.
2. In Chrome, go to `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open Workday (`myworkday.com/scu`). A red **Registration Helper** tab appears on the right edge. Click it to open; drag the closed tab up or down if it covers something.

## How to use it

1. **View My Saved Schedules** → click a schedule's name. The helper reads it.
2. For any class marked *At risk*, open **SCU Find Course Sections** (not the plain "Find Course Sections", which hides seats and lecture/lab), choose the quarter, and search the course (for example `PHYS 31`). The helper remembers every section shown, with its seats.
3. Go back to the saved schedule to see the backups.
4. After registering, open **View My Courses**. Anything missing is marked *Missing*, with backups that fit.

## How it works

| File | What it does |
| --- | --- |
| `src/lib/schedule.js` | Pure logic with no browser code: parses Workday's meeting patterns (`M W F \| 10:30 AM - 11:35 AM`), checks time conflicts, builds lecture + lab combinations and ranks them. |
| `src/content/parse.js` | Reads Workday's tables by their column headers, including the two-row headers on saved schedules, and finds which quarter each table belongs to. |
| `src/content/store.js` | Saves sections, plans and registered classes in `chrome.storage.local`. |
| `src/content/panel.js` | The panel, drawn in a shadow root so Workday's styles don't affect it. |
| `src/content/main.js` | Re-reads the page whenever Workday changes it (Workday is a single-page app). |

Finding backups is a small constraint-satisfaction problem. For each course, it takes every combination of one section per required format (Lecture, Laboratory, …), drops the ones that are closed or clash with a fixed set of classes, and sorts the rest.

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
- **Built against SCU's Workday layout as of December 2026.** If Workday changes its tables, the panel says it couldn't read the page instead of failing silently, and `parse.js` needs updating.
- Workday's standard *Find Course Sections* report isn't supported (no seat counts or lecture/lab type). The panel points to *SCU Find Course Sections* instead.
- It does not know prerequisites.

Not affiliated with Santa Clara University or Workday.

## License

MIT
