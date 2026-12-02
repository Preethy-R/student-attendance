# Student Attendance Management

A simple mini-project built with HTML, CSS and JavaScript using GitHub Copilot in VS Code.

## Features
- Add student details (register number, name, class) with validation
- Mark attendance (Present / Absent) for any date
- Display attendance records in a date-wise table
- Calculate attendance percentage per student (75% minimum)
- Generate, print and download (CSV) an attendance report

## Run locally
Open `index.html` in a browser (or use the VS Code *Live Server* extension).

## Test
```
node tests/logic.test.js
```

## Live demo
`https://<your-username>.github.io/student-attendance/`

## Files
| File | Purpose |
|------|---------|
| `index.html` | Page structure |
| `style.css` | Styling and print layout |
| `logic.js` | Attendance calculations (testable) |
| `app.js` | User interface and localStorage |
| `tests/logic.test.js` | Unit tests |
