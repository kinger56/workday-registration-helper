# Chrome Web Store listing

Everything to paste into the Chrome Web Store Developer Dashboard, tab by tab.

## Package

Upload `dist/workday-registration-helper-<version>.zip` (built with `npm run package`).

## Store listing tab

**Name** (comes from manifest.json): Registration Helper for Workday

**Summary** (from manifest.json `description`; max 132 characters):

> Finds open sections that fit your schedule when a Workday class is closed or doesn't register. Your data stays on your computer.

**Category:** Education

**Language:** English

**Description:**

```
Registering from a saved schedule in Workday usually works, until one class is full. Then every other class is registered and you have a few minutes to dig through the course list for a section that still fits.

Registration Helper does that search for you.

BEFORE REGISTRATION
Open a saved schedule. The helper marks any class that is Closed or Waitlisted and lists backup sections that fit around the rest of that plan.

AFTER REGISTRATION
Open View My Courses. The helper finds the classes from your plan that didn't register and lists sections that fit around the classes you actually got.

WHAT IT HANDLES
• Lecture + lab pairs: picks one lecture and one lab that don't clash with each other or your other classes
• Same requirement: suggests other courses with the same requirement tag (for example a general-education area) that fit
• Ranking: open before waitlist, more seats first, fresh seat counts before old ones
• Clear warnings when seat counts are old, a section has no listed meeting time, or every lecture is full

HOW TO USE IT
1. Open one of your saved schedules in Workday.
2. For a class marked "At risk", open your school's course section search for the term and search that course.
3. Go back to the saved schedule to see the backups. Click Copy to search for one in Workday, then register as usual.

PRIVATE BY DESIGN
• Reads only the Workday registration pages you open
• Stores everything in your browser, on your computer. Nothing is ever sent anywhere: no servers, analytics or tracking
• Never registers you. It only adds classes to a saved schedule when you click Add all
• "Clear data" deletes everything at any time
• Open source: https://github.com/kinger56/workday-registration-helper

SCHOOLS
Built and tested at Santa Clara University. Written to work at other Workday Student schools, which use the general rules until tested. If something looks wrong at your school, open an issue on GitHub.

Registration Helper is an independent project and is not affiliated with or endorsed by Workday, Inc. or any university.
```

**Screenshots** (1280×800): `store/screenshot-1.png`, `store/screenshot-2.png`, `store/screenshot-3.png`

**Small promo tile** (440×280): `store/promo-small.png`

**Icon** (128×128): comes from the package (`icons/icon128.png`)

**Official URL:** none

**Homepage URL:** https://github.com/kinger56/workday-registration-helper

**Support URL:** https://github.com/kinger56/workday-registration-helper/issues

## Privacy practices tab

**Single purpose:**

> Shows students which classes in their Workday saved schedule are closed or didn't register, and lists open class sections that fit the rest of their schedule.

**Permission justification: storage**

> Remembers the class sections the user has viewed, their saved schedules and their registered classes, so the extension can compare them across page visits. Stored locally with chrome.storage.local only; never transmitted.

**Permission justification: host permission (https://*.myworkday.com/*)**

> Reads class tables on Workday course-registration pages (saved schedule, my courses, course section search) and shows the extension's panel there. Each school has a different Workday address (for example www.myworkday.com/school or wd5.myworkday.com/school), so all of myworkday.com is needed. The extension does nothing on Workday pages that are not course-registration pages.

**Are you using remote code?** No, I am not using remote code.

**Data usage: what user data do you collect?** Tick **Website content**. The extension reads class tables from Workday pages and stores them locally; nothing is transmitted.

**Certify:**
- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://github.com/kinger56/workday-registration-helper/blob/main/PRIVACY.md

## Distribution tab

**Visibility:** Unlisted while friends test it (only people with the link can install), then Public.

**Regions:** All regions.

## Test instructions (for Google's reviewer)

Google's reviewers have no Workday login, so give them a way to see it work:

> The extension only acts on Workday Student course-registration pages, which require a university login. To see it work without one, open dev/demo.html from the source repository (https://github.com/kinger56/workday-registration-helper) through any local web server, as described in the README. That page mimics a Workday saved schedule with made-up data and runs the same code. Nothing is transmitted anywhere; all data stays in chrome.storage.local.
