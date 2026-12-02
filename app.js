/* app.js - UI logic. Uses AttendanceLogic from logic.js and localStorage for persistence. */
const L = window.AttendanceLogic;
const KEY = "attendance-app-v1";

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.students) && s.records) return s;
  } catch (e) { /* ignore corrupt data */ }
  return { students: [], records: {} };
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function showMessage(text, type) {
  const m = $("message");
  m.textContent = text;
  m.className = type;
  m.hidden = false;
  clearTimeout(showMessage.t);
  showMessage.t = setTimeout(() => (m.hidden = true), 3000);
}

/* ---------- Tabs ---------- */
document.querySelectorAll(".tab").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(btn.dataset.tab).classList.add("active");
    render();
  })
);

/* ---------- Add student ---------- */
$("student-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    state.students = L.addStudent(state.students, {
      regNo: $("regNo").value,
      name: $("name").value,
      className: $("className").value,
    });
    save();
    e.target.reset();
    showMessage("Student added successfully.", "success");
    render();
  } catch (err) {
    showMessage(err.message, "error");
  }
});

function renderStudents() {
  $("student-body").innerHTML = state.students.length
    ? state.students.map((s, i) =>
        `<tr><td>${i + 1}</td><td>${esc(s.regNo)}</td><td>${esc(s.name)}</td><td>${esc(s.className)}</td>
         <td><button class="danger" data-del="${s.id}">Delete</button></td></tr>`).join("")
    : `<tr><td colspan="5">No students added yet.</td></tr>`;
}
$("student-body").addEventListener("click", (e) => {
  const id = e.target.dataset.del;
  if (!id) return;
  if (!confirm("Delete this student and their attendance records?")) return;
  const r = L.removeStudent(state.students, state.records, Number(id));
  state.students = r.students;
  state.records = r.records;
  save();
  render();
});

/* ---------- Mark attendance ---------- */
$("att-date").value = new Date().toISOString().slice(0, 10);
$("att-date").addEventListener("change", renderMark);

function renderMark() {
  const date = $("att-date").value;
  const day = state.records[date] || {};
  $("mark-body").innerHTML = state.students.length
    ? state.students.map((s) =>
        `<tr><td>${esc(s.regNo)}</td><td>${esc(s.name)}</td>
         <td><input type="radio" name="s${s.id}" data-id="${s.id}" value="Present" ${day[s.id] === "Present" ? "checked" : ""}></td>
         <td><input type="radio" name="s${s.id}" data-id="${s.id}" value="Absent" ${day[s.id] === "Absent" ? "checked" : ""}></td></tr>`).join("")
    : `<tr><td colspan="4">Add students first.</td></tr>`;
}
$("mark-body").addEventListener("change", (e) => {
  if (e.target.type !== "radio") return;
  try {
    state.records = L.markAttendance(state.records, $("att-date").value, Number(e.target.dataset.id), e.target.value);
    save();
    showMessage("Attendance saved.", "success");
  } catch (err) {
    showMessage(err.message, "error");
    e.target.checked = false;
  }
});
$("all-present").addEventListener("click", () => {
  const date = $("att-date").value;
  try {
    state.students.forEach((s) => (state.records = L.markAttendance(state.records, date, s.id, "Present")));
    save();
    renderMark();
    showMessage("All students marked present.", "success");
  } catch (err) {
    showMessage(err.message, "error");
  }
});

/* ---------- Records ---------- */
function renderRecords() {
  const dates = Object.keys(state.records).sort();
  if (!dates.length || !state.students.length) {
    $("records-wrap").innerHTML = "<p>No attendance recorded yet.</p>";
    return;
  }
  const head = dates.map((d) => `<th>${esc(d)}</th>`).join("");
  const rows = state.students.map((s) => {
    const cells = dates.map((d) => {
      const v = state.records[d][s.id];
      return v ? `<td class="${v === "Present" ? "p" : "a"}">${v === "Present" ? "P" : "A"}</td>` : "<td>-</td>";
    }).join("");
    return `<tr><td>${esc(s.regNo)}</td><td>${esc(s.name)}</td>${cells}</tr>`;
  }).join("");
  $("records-wrap").innerHTML =
    `<div class="scroll"><table><thead><tr><th>Reg No</th><th>Name</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
     <p class="note">P = Present, A = Absent, - = not marked</p>`;
}

/* ---------- Report ---------- */
function renderReport() {
  const rep = L.buildReport(state.students, state.records);
  $("summary").innerHTML =
    `<div><b>${rep.totalStudents}</b>Students</div><div><b>${rep.totalDays}</b>Days recorded</div>
     <div><b>${rep.average}%</b>Average attendance</div><div><b>${rep.shortage}</b>Below ${L.MIN_PERCENT}%</div>`;
  $("report-body").innerHTML = rep.rows.length
    ? rep.rows.map((r) =>
        `<tr><td>${esc(r.regNo)}</td><td>${esc(r.name)}</td><td>${esc(r.className)}</td><td>${r.present}</td><td>${r.absent}</td>
         <td>${r.total}</td><td>${r.percentage}%</td><td class="${r.status === "Shortage" ? "bad" : "ok"}">${r.status}</td></tr>`).join("")
    : `<tr><td colspan="8">No data.</td></tr>`;
}
$("print-btn").addEventListener("click", () => window.print());
$("csv-btn").addEventListener("click", () => {
  const csv = L.reportToCSV(L.buildReport(state.students, state.records));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "attendance-report.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

function render() { renderStudents(); renderMark(); renderRecords(); renderReport(); }
render();
