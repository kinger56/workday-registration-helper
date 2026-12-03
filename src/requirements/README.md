# Major requirements

One file per school (or school division) and catalog year, e.g. `scu-engineering-2026-27.js`. A file exports one major or a list of majors.
After adding a file, run `npm run manifest` so Chrome loads it, then `npm test`.

## Format

```js
{
  id: 'scu-cse-bs-2026-27',            // school-major-degree-catalog year, unique
  school: 'scu',                       // Workday tenant (see src/schools.js)
  name: 'Computer Science and Engineering (BS)',
  catalogYear: '2026-27',
  workdayNames: ['Computer Science and Engineering Major (BS)'], // as Workday shows it, to detect the major
  source: 'https://...',               // the Bulletin page it was copied from
  checked: false,                      // true once a student in the major has compared it with the Bulletin
  requirements: [
    { id: 'phys', group: 'Natural science', label: 'PHYS 31, 32, 33', all: ['PHYS 31', 'PHYS 32', 'PHYS 33'] },
    { id: 'ecen', group: 'Engineering', label: 'ECEN 21 (or CSEN 21)', all: [['ECEN 21', 'CSEN 21']] },
    { id: 'math', group: 'Mathematics', label: 'One of MATH 53, CSCI 166', choose: 1, from: ['MATH 53', 'CSCI 166'] },
    { id: 'electives', group: 'Electives', label: '3 upper-division electives', choose: 3,
      from: [{ subject: 'CSEN', min: 101, max: 180 }, 'ECEN 115'] },
    { id: 'enrichment', group: 'Other', label: 'Educational enrichment', manual: true, note: 'What counts...' },
  ],
}
```

- `all`: every course listed. An inner list means any one of them (equivalent or cross-listed courses).
- `choose: N` with `from`: N different courses from the list. `{ subject, min, max }` is a number range; labs (numbers ending in L) don't count unless `labs: true`.
- `manual`: rules a program can't check (advisor approval, units in a theme, GPA, study abroad). The panel shows the note and says to check with an advisor.
- `note`: anything a student should know (substitutions, advisor approval, limits).
- `workdayNames`: how Workday names the major, e.g. `Mechanical Engineering Major (BS)`. Detection picks the longest matching name; majors with tracks share a name and the student picks the track.
- A course is used for at most one requirement. Fixed lists claim courses first, then short choices, then ranges.

## When the Bulletin can't be written this way

Some rules don't fit: unit totals instead of course counts, "no more than one from group B", tracks or concentrations, minimum grades. Don't guess. Use `manual` with a note quoting the rule in your own words, or split the major into one file per track (e.g. `scu-econ-ba-...`, `scu-econ-ba-quant-...`).

The University Core Curriculum is not included; Course Tags cover it on SCU's course search.
