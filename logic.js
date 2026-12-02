/* logic.js - pure attendance functions (no DOM), so they can be unit-tested in Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AttendanceLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const MIN_PERCENT = 75; // minimum attendance required

  // students: [{ id, regNo, name, className }]
  // records:  { "YYYY-MM-DD": { [studentId]: "Present" | "Absent" } }

  function validateStudent(student, students) {
    const regNo = (student.regNo || "").trim();
    const name = (student.name || "").trim();
    const className = (student.className || "").trim();
    if (!regNo || !name || !className) return "All fields are required.";
    if (!/^[A-Za-z .'-]{2,}$/.test(name)) return "Name may contain letters only.";
    if (students.some((s) => s.regNo.toLowerCase() === regNo.toLowerCase()))
      return "Register number already exists.";
    return null;
  }

  function addStudent(students, student) {
    const err = validateStudent(student, students);
    if (err) throw new Error(err);
    const id = students.length ? Math.max(...students.map((s) => s.id)) + 1 : 1;
    return students.concat({
      id,
      regNo: student.regNo.trim(),
      name: student.name.trim(),
      className: student.className.trim(),
    });
  }

  function markAttendance(records, date, studentId, status) {
    if (!date) throw new Error("Please select a date.");
    if (status !== "Present" && status !== "Absent") throw new Error("Invalid status.");
    const copy = { ...records };
    copy[date] = { ...(copy[date] || {}), [studentId]: status };
    return copy;
  }

  function removeStudent(students, records, id) {
    const newRecords = {};
    for (const d of Object.keys(records)) {
      const day = { ...records[d] };
      delete day[id];
      if (Object.keys(day).length) newRecords[d] = day;
    }
    return { students: students.filter((s) => s.id !== id), records: newRecords };
  }

  function studentStats(records, studentId) {
    let present = 0, absent = 0;
    for (const d of Object.keys(records)) {
      const v = records[d][studentId];
      if (v === "Present") present++;
      else if (v === "Absent") absent++;
    }
    const total = present + absent;
    const percentage = total === 0 ? 0 : Math.round((present / total) * 10000) / 100;
    return { present, absent, total, percentage };
  }

  function buildReport(students, records) {
    const rows = students.map((s) => {
      const st = studentStats(records, s.id);
      return { ...s, ...st, status: st.total === 0 ? "No data" : st.percentage >= MIN_PERCENT ? "Eligible" : "Shortage" };
    });
    const withData = rows.filter((r) => r.total > 0);
    const average = withData.length
      ? Math.round((withData.reduce((a, r) => a + r.percentage, 0) / withData.length) * 100) / 100
      : 0;
    return {
      rows,
      totalStudents: students.length,
      totalDays: Object.keys(records).length,
      average,
      shortage: rows.filter((r) => r.status === "Shortage").length,
    };
  }

  function reportToCSV(report) {
    const head = ["Reg No", "Name", "Class", "Present", "Absent", "Total", "Percentage", "Status"];
    const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = report.rows.map((r) =>
      [r.regNo, r.name, r.className, r.present, r.absent, r.total, r.percentage + "%", r.status].map(esc).join(",")
    );
    return [head.map(esc).join(","), ...lines].join("\n");
  }

  return { MIN_PERCENT, validateStudent, addStudent, markAttendance, removeStudent, studentStats, buildReport, reportToCSV };
});
