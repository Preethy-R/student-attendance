// Run with: node tests/logic.test.js   (uses only Node's built-in assert; no installs needed)
const assert = require("assert");
const L = require("../logic.js");

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("PASS  " + name); }
  catch (e) { console.error("FAIL  " + name + "\n      " + e.message); process.exitCode = 1; }
}

const s1 = { regNo: "R101", name: "Asha", className: "II BCA" };
const s2 = { regNo: "R102", name: "Ravi", className: "II BCA" };

test("addStudent adds a student with id 1", () => {
  const list = L.addStudent([], s1);
  assert.strictEqual(list.length, 1);
  assert.strictEqual(list[0].id, 1);
});
test("addStudent rejects empty fields", () => {
  assert.throws(() => L.addStudent([], { regNo: "", name: "A", className: "X" }), /required/);
});
test("addStudent rejects duplicate register number (case-insensitive)", () => {
  const list = L.addStudent([], s1);
  assert.throws(() => L.addStudent(list, { ...s2, regNo: "r101" }), /already exists/);
});
test("addStudent rejects names with digits", () => {
  assert.throws(() => L.addStudent([], { ...s1, name: "Asha123" }), /letters only/);
});
test("markAttendance stores status and does not mutate input", () => {
  const before = {};
  const after = L.markAttendance(before, "2026-12-01", 1, "Present");
  assert.deepStrictEqual(before, {});
  assert.strictEqual(after["2026-12-01"][1], "Present");
});
test("markAttendance rejects missing date and bad status", () => {
  assert.throws(() => L.markAttendance({}, "", 1, "Present"), /date/);
  assert.throws(() => L.markAttendance({}, "2026-12-01", 1, "Late"), /Invalid/);
});
test("percentage: 3 present of 4 days = 75", () => {
  let r = {};
  ["01", "02", "03"].forEach((d) => (r = L.markAttendance(r, "2026-12-" + d, 1, "Present")));
  r = L.markAttendance(r, "2026-12-04", 1, "Absent");
  const st = L.studentStats(r, 1);
  assert.deepStrictEqual(st, { present: 3, absent: 1, total: 4, percentage: 75 });
});
test("percentage is 0 (no divide-by-zero) when nothing marked", () => {
  assert.strictEqual(L.studentStats({}, 1).percentage, 0);
});
test("percentage rounds to 2 decimals (1 of 3 = 33.33)", () => {
  let r = L.markAttendance({}, "2026-12-01", 1, "Present");
  r = L.markAttendance(r, "2026-12-02", 1, "Absent");
  r = L.markAttendance(r, "2026-12-03", 1, "Absent");
  assert.strictEqual(L.studentStats(r, 1).percentage, 33.33);
});
test("report flags Shortage below 75% and Eligible at 75%+", () => {
  const students = L.addStudent(L.addStudent([], s1), s2);
  let r = {};
  ["01", "02", "03", "04"].forEach((d) => {
    r = L.markAttendance(r, "2026-12-" + d, 1, "Present");
    r = L.markAttendance(r, "2026-12-" + d, 2, d === "04" || d === "03" ? "Absent" : "Present");
  });
  const rep = L.buildReport(students, r);
  assert.strictEqual(rep.rows[0].status, "Eligible");
  assert.strictEqual(rep.rows[1].status, "Shortage");
  assert.strictEqual(rep.shortage, 1);
  assert.strictEqual(rep.totalDays, 4);
  assert.strictEqual(rep.average, 75);
});
test("removeStudent also removes their records", () => {
  const students = L.addStudent(L.addStudent([], s1), s2);
  let r = L.markAttendance({}, "2026-12-01", 1, "Present");
  r = L.markAttendance(r, "2026-12-01", 2, "Absent");
  const out = L.removeStudent(students, r, 1);
  assert.strictEqual(out.students.length, 1);
  assert.strictEqual(out.records["2026-12-01"][1], undefined);
  assert.strictEqual(out.records["2026-12-01"][2], "Absent");
});
test("CSV export has header and one row per student", () => {
  const students = L.addStudent([], s1);
  const csv = L.reportToCSV(L.buildReport(students, L.markAttendance({}, "2026-12-01", 1, "Present")));
  const lines = csv.split("\n");
  assert.strictEqual(lines.length, 2);
  assert.ok(lines[1].includes("100%"));
});

console.log(`\n${passed} tests passed`);
