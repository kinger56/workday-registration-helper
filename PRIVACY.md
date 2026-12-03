# Privacy Policy: Registration Helper for Workday

**Effective date:** December 2, 2026

Registration Helper for Workday ("the extension") is a Chrome extension that helps students find open class sections that fit their schedule during course registration in Workday Student. This policy explains what information the extension handles and what it does with it.

## The short version

- The extension reads class information from the Workday pages **you open**.
- That information is stored **only on your own computer**, in your browser.
- The extension **never sends any information anywhere**: not to the developer, not to your school, not to Workday, and not to anyone else. It contains no analytics, tracking, ads or remote code.
- You can delete everything it has stored at any time.

## What the extension reads

The extension runs only on pages at `*.myworkday.com`. On most Workday pages it does nothing. It reads page content only on these course-registration pages:

- a saved schedule (for example "View Student Registration Saved Schedule")
- your registered courses (for example "View My Courses")
- course section search results (for example "Find Course Sections")

From the class tables on those pages, it reads:

- course codes, section numbers and course titles
- the term (for example "Winter 2027 Quarter")
- meeting days, times, rooms and dates
- instructor names, as shown in the table
- section status (Open, Closed, Waitlist), seat counts and course tags (such as general-education requirements)
- your registration status for a section (for example "Registered")
- the names you gave your saved schedules

It does **not** collect or store your name, student ID, grades, financial information or messages. Some of these can appear on the same registration pages. The extension looks only for the class tables, the term and the saved schedule's name, and keeps nothing else. It does not read Workday pages other than the registration pages listed above, or pages on any other website.

## What the extension stores, and where

The information above is saved with Chrome's `storage.local` feature, which keeps it in your browser profile on your computer. It is not synced to your Google account or to other devices. The extension also saves where you placed its panel on the screen.

Each school's information is stored separately, keyed by the school's Workday address.

The extension uses this information only to show you, inside the extension's own panel on the Workday page:

- which classes in a saved schedule are closed or didn't register
- which other sections fit around the rest of your schedule

## What the extension does not do

- It does not send, upload, sell, rent or share any information with anyone.
- It does not contact any server. The extension makes no network requests of its own.
- It does not use cookies, analytics, advertising or tracking of any kind.
- It never registers for or drops a class. The only change it can make in Workday is creating a saved schedule or adding sections to one of your saved schedules, and only after you click **Create** or **Add** in the panel. It does this with the same clicks you would make on that page, in your own browser; nothing is sent anywhere else. When you click **Find my classes**, it searches your school's course search for the classes your major needs, the same way you would, and keeps the results in your browser.
- It does not load or run code from outside the extension.

## Copying to your clipboard

If you click a **Copy** button in the panel, the extension copies the section numbers shown (for example "PHYS 31-4 + PHYS 31-15") to your clipboard so you can paste them into Workday's search. It writes to the clipboard only when you click, and never reads from it.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `storage` | To remember the class sections you have viewed, your saved schedules and your registered classes between page visits, so it can compare them. |
| Access to `*.myworkday.com` | To read class tables on Workday registration pages and show the panel there. Schools use different Workday addresses (for example `www.myworkday.com/school` or `wd5.myworkday.com/school`), so the extension needs all of `myworkday.com`. It does nothing on Workday pages that are not course-registration pages. |

## Deleting your information

- **Clear data:** the **Clear data** button at the bottom of the panel deletes everything stored for that school.
- **Uninstall:** removing the extension from Chrome deletes everything it has stored.

## Children

The extension is meant for college and university students. It is not directed at children under 13 and does not knowingly collect information from them.

## Changes to this policy

If this policy changes, the new version will be posted here with a new effective date. Any change that would send information off your computer would be stated clearly here before it took effect.

## Open source

The extension's full source code is public at <https://github.com/kinger56/workday-registration-helper>, so anyone can check that it does what this policy says.

## Contact

Questions about this policy or the extension: open an issue at <https://github.com/kinger56/workday-registration-helper/issues>.

---

Registration Helper for Workday is an independent project. It is not affiliated with or endorsed by Workday, Inc. or any university.
