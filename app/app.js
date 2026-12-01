/* HomeLedger — household budget, fully offline. Data lives in localStorage only. */
"use strict";

var CATEGORIES = [
  { name: "Housing", color: "#0f766e" },
  { name: "Groceries", color: "#65a30d" },
  { name: "Dining", color: "#d97706" },
  { name: "Transport", color: "#2563eb" },
  { name: "Utilities", color: "#7c3aed" },
  { name: "Entertainment", color: "#db2777" },
  { name: "Health", color: "#0891b2" },
  { name: "Shopping", color: "#ea580c" },
  { name: "Education", color: "#4d7c0f" },
  { name: "Other", color: "#6b7280" }
];
var INCOME_CATS = ["Salary", "Side income", "Refund"];
var MONTHS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
var DEFAULT_BUDGETS = { Housing: 4200, Groceries: 2800, Dining: 800, Transport: 600,
  Utilities: 600, Entertainment: 500, Health: 400, Shopping: 900, Education: 1600, Other: 500 };
var STORE_KEY = "homeledger-v1";

/* Deterministic demo data: recurring household costs plus a few one-offs per month. */
function seed() {
  var tx = [], id = 1;
  var oneOffs = {
    "2026-06": [["2026-06-12", "Air conditioner repair", "Other", 680], ["2026-06-20", "Birthday gift for mum", "Shopping", 420]],
    "2026-07": [["2026-07-08", "Summer camp fee", "Education", 2200], ["2026-07-19", "New curtains", "Shopping", 560]],
    "2026-08": [["2026-08-15", "Family day trip tickets", "Entertainment", 480], ["2026-08-26", "Dental check-up", "Health", 320]],
    "2026-09": [["2026-09-10", "New school bag & stationery", "Education", 380], ["2026-09-22", "Mid-Autumn gifts", "Shopping", 640]],
    "2026-10": [["2026-10-03", "National Day dinner out", "Dining", 520], ["2026-10-17", "Winter clothes", "Shopping", 780]],
    "2026-11": [["2026-11-11", "Singles' Day home goods", "Shopping", 860], ["2026-11-24", "Flu vaccine", "Health", 260]]
  };
  var vary = { "2026-06": 0, "2026-07": 40, "2026-08": -30, "2026-09": 20, "2026-10": 60, "2026-11": -10 };
  MONTHS.forEach(function (m) {
    var v = vary[m];
    var add = function (date, desc, cat, amount, type) {
      tx.push({ id: id++, date: date, desc: desc, cat: cat, amount: amount, type: type || "expense" });
    };
    add(m + "-01", "Monthly rent", "Housing", 3800);
    add(m + "-05", "Salary — engineering firm", "Salary", 18500, "income");
    add(m + "-06", "Weekend freelance CAD work", "Side income", 1150 + v, "income");
    add(m + "-03", "Supermarket — weekly shop", "Groceries", 640 + v);
    add(m + "-10", "Supermarket — weekly shop", "Groceries", 610 - v);
    add(m + "-17", "Supermarket — weekly shop", "Groceries", 680 + v);
    add(m + "-24", "Supermarket — weekly shop", "Groceries", 590 - v);
    add(m + "-10", "Electricity + water + gas", "Utilities", 430 + v);
    add(m + "-02", "Metro card top-up", "Transport", 300);
    add(m + "-14", "Taxi & ride-hailing", "Transport", 140 + v);
    add(m + "-07", "Family dinner out", "Dining", 210 + v);
    add(m + "-21", "Lunch with colleagues", "Dining", 150 - v);
    add(m + "-15", "Child tutoring", "Education", 1500);
    add(m + "-09", "Cinema night", "Entertainment", 160 + v);
    add(m + "-27", "Pharmacy & vitamins", "Health", 190 - v);
    (oneOffs[m] || []).forEach(function (o) { add(o[0], o[1], o[2], o[3]); });
  });
  return {
    month: "2026-11",
    tx: tx,
    budgets: Object.assign({}, DEFAULT_BUDGETS),
    goals: [
      { id: 1, name: "Emergency fund", target: 20000, saved: 12500 },
      { id: 2, name: "Family trip — spring", target: 8000, saved: 3600 },
      { id: 3, name: "New laptop", target: 6500, saved: 6500 }
    ],
    nextId: id,
    nextGoalId: 4
  };
}

function load() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) { var s = JSON.parse(raw); if (s && s.tx && s.budgets) return s; }
  } catch (e) { /* corrupted storage: fall through to seed */ }
  return seed();
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }

var state = load();
var fmt = function (n) { return "¥" + Math.round(n).toLocaleString("en-US"); };
var monthLabel = function (m) {
  var p = m.split("-"); return MONTH_NAMES[parseInt(p[1], 10) - 1] + " " + p[0];
};
var monthTx = function (m) { return state.tx.filter(function (t) { return t.date.slice(0, 7) === m; }); };
var catColor = function (name) {
  var c = CATEGORIES.find(function (x) { return x.name === name; });
  return c ? c.color : "#6b7280";
};

/* ---------- routing ---------- */
function route() {
  var r = (location.hash || "#/overview").replace("#/", "") || "overview";
  if (["overview", "transactions", "budgets", "goals", "reports"].indexOf(r) < 0) r = "overview";
  document.querySelectorAll(".page").forEach(function (p) { p.classList.remove("active"); });
  document.getElementById("page-" + r).classList.add("active");
  document.querySelectorAll(".nav a").forEach(function (a) {
    a.classList.toggle("active", a.dataset.route === r);
  });
  render();
}
window.addEventListener("hashchange", route);

/* ---------- overview ---------- */
function renderOverview() {
  var txs = monthTx(state.month);
  var income = 0, expense = 0;
  txs.forEach(function (t) { if (t.type === "income") income += t.amount; else expense += t.amount; });
  var saved = income - expense;
  document.getElementById("sumIncome").textContent = fmt(income);
  document.getElementById("sumExpense").textContent = fmt(expense);
  document.getElementById("sumSaved").textContent = fmt(saved);
  document.getElementById("sumRate").textContent = income ? Math.round(saved / income * 100) + "%" : "—";
  document.getElementById("sumIncomeSub").textContent = txs.filter(function (t) { return t.type === "income"; }).length + " income entries";
  document.getElementById("sumExpenseSub").textContent = txs.filter(function (t) { return t.type === "expense"; }).length + " expenses · daily avg " + fmt(expense / 30);
  document.getElementById("sumSavedSub").textContent = saved >= 0 ? "On track — under budget" : "Over income this month";
  document.getElementById("sumRateSub").textContent = "Target: 20% of income";

  /* donut: spending by category */
  var byCat = {};
  txs.forEach(function (t) { if (t.type === "expense") byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
  var entries = Object.keys(byCat).map(function (k) { return { cat: k, amount: byCat[k] }; })
    .sort(function (a, b) { return b.amount - a.amount; });
  drawDonut(document.getElementById("donut"), entries, expense);
  document.getElementById("donutLegend").innerHTML = entries.map(function (e) {
    return '<li><span class="dot" style="background:' + catColor(e.cat) + '"></span>' + e.cat +
      " " + fmt(e.amount) + " (" + Math.round(e.amount / expense * 100) + "%)</li>";
  }).join("") || "<li>No spending yet this month.</li>";

  /* bars: income vs spending, last 6 months */
  var months = MONTHS.slice(-6);
  var data = months.map(function (m) {
    var ts = monthTx(m), inc = 0, exp = 0;
    ts.forEach(function (t) { if (t.type === "income") inc += t.amount; else exp += t.amount; });
    return { m: m, inc: inc, exp: exp };
  });
  drawBars(document.getElementById("bars"), data);

  /* budget glance: 3 worst / closest */
  var glance = CATEGORIES.map(function (c) {
    var spent = 0;
    txs.forEach(function (t) { if (t.type === "expense" && t.cat === c.name) spent += t.amount; });
    return { cat: c.name, spent: spent, budget: state.budgets[c.name] || 0 };
  }).sort(function (a, b) { return (b.spent / b.budget) - (a.spent / a.budget); }).slice(0, 3);
  document.getElementById("budgetGlance").innerHTML = glance.map(function (g) {
    var pct = g.budget ? Math.round(g.spent / g.budget * 100) : 0;
    return '<div class="budget-row"><div class="row-head"><span><b>' + g.cat + '</b> — ' + fmt(g.spent) +
      " of " + fmt(g.budget) + '</span><span>' + pct + '%</span></div>' +
      '<div class="bar"><i style="width:' + Math.min(pct, 100) + '%" class="' + (pct > 100 ? "over" : pct > 85 ? "warn" : "") + '"></i></div></div>';
  }).join("");

  var recent = state.tx.slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
  document.getElementById("recentTx").innerHTML = recent.map(function (t) {
    return "<li><span>" + t.date.slice(5) + " · " + t.desc + " <span style='color:var(--muted)'>(" + t.cat + ")</span></span>" +
      '<span class="' + (t.type === "income" ? "pos" : "neg") + '">' + (t.type === "income" ? "+" : "−") + fmt(t.amount) + "</span></li>";
  }).join("");
}

function drawDonut(cv, entries, total) {
  var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  if (!entries.length || !total) { ctx.fillStyle = "#6b7280"; ctx.font = "16px sans-serif"; ctx.fillText("No spending yet.", 20, 40); return; }
  var cx = 130, cy = 150, r = 105, r2 = 62, a = -Math.PI / 2;
  entries.forEach(function (e) {
    var sweep = e.amount / total * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a, a + sweep); ctx.closePath();
    ctx.fillStyle = catColor(e.cat); ctx.fill();
    a += sweep;
  });
  ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.fillStyle = "#1f2937"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(fmt(total), cx, cy - 2);
  ctx.fillStyle = "#6b7280"; ctx.font = "13px sans-serif"; ctx.fillText("spent", cx, cy + 18);
  ctx.textAlign = "left";
  /* side labels */
  var y = 36;
  entries.slice(0, 6).forEach(function (e) {
    ctx.fillStyle = catColor(e.cat); ctx.fillRect(280, y - 10, 12, 12);
    ctx.fillStyle = "#1f2937"; ctx.font = "14px sans-serif";
    ctx.fillText(e.cat + "  " + Math.round(e.amount / total * 100) + "%", 298, y);
    y += 30;
  });
}

function drawBars(cv, data) {
  var ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  var max = Math.max.apply(null, data.map(function (d) { return Math.max(d.inc, d.exp); })) || 1;
  var base = H - 34, top = 16, bw = 26, gap = 46;
  var x0 = 30;
  data.forEach(function (d, i) {
    var x = x0 + i * (bw * 2 + gap);
    var ih = (d.inc / max) * (base - top), eh = (d.exp / max) * (base - top);
    ctx.fillStyle = "#0f766e"; ctx.fillRect(x, base - ih, bw, ih);
    ctx.fillStyle = "#dc2626"; ctx.fillRect(x + bw + 4, base - eh, bw, eh);
    ctx.fillStyle = "#6b7280"; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(d.m.slice(5) + "月", x + bw, base + 18);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "#0f766e"; ctx.fillRect(30, 6, 12, 12);
  ctx.fillStyle = "#1f2937"; ctx.font = "13px sans-serif"; ctx.fillText("Income", 46, 16);
  ctx.fillStyle = "#dc2626"; ctx.fillRect(120, 6, 12, 12);
  ctx.fillStyle = "#1f2937"; ctx.fillText("Spending", 136, 16);
}

/* ---------- transactions ---------- */
function fillCategorySelects() {
  var opts = CATEGORIES.map(function (c) { return '<option value="' + c.name + '">' + c.name + "</option>"; }).join("");
  var incomeOpts = INCOME_CATS.map(function (c) { return '<option value="' + c + '">' + c + "</option>"; }).join("");
  var fCat = document.getElementById("fCat");
  var sync = function () {
    fCat.innerHTML = document.getElementById("fType").value === "income" ? incomeOpts : opts;
  };
  document.getElementById("fType").addEventListener("change", sync);
  sync();
  document.getElementById("filterCat").innerHTML = '<option value="all">All categories</option>' +
    CATEGORIES.map(function (c) { return '<option value="' + c.name + '">' + c.name + "</option>"; }).join("") +
    INCOME_CATS.map(function (c) { return '<option value="' + c + '">' + c + "</option>"; }).join("");
}

function renderTransactions() {
  document.getElementById("txMonthLabel").textContent = monthLabel(state.month);
  var ft = document.getElementById("filterType").value;
  var fc = document.getElementById("filterCat").value;
  var q = document.getElementById("filterText").value.trim().toLowerCase();
  var rows = monthTx(state.month).filter(function (t) {
    return (ft === "all" || t.type === ft) && (fc === "all" || t.cat === fc) &&
      (!q || t.desc.toLowerCase().indexOf(q) >= 0);
  }).sort(function (a, b) { return b.date.localeCompare(a.date) || b.id - a.id; });
  document.getElementById("txTable").innerHTML = rows.map(function (t) {
    return "<tr><td>" + t.date + "</td><td>" + escapeHtml(t.desc) + "</td><td>" + t.cat + "</td>" +
      '<td class="num ' + (t.type === "income" ? "pos" : "neg") + '">' + (t.type === "income" ? "+" : "−") + fmt(t.amount) + "</td>" +
      '<td><button class="del" data-del="' + t.id + '" title="Delete">×</button></td></tr>';
  }).join("") || '<tr><td colspan="5">No transactions match.</td></tr>';
  var inc = 0, exp = 0;
  rows.forEach(function (t) { if (t.type === "income") inc += t.amount; else exp += t.amount; });
  document.getElementById("txTotals").textContent =
    rows.length + " shown · Income " + fmt(inc) + " · Spending " + fmt(exp) + " · Net " + fmt(inc - exp);
  document.querySelectorAll("[data-del]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.tx = state.tx.filter(function (t) { return t.id !== parseInt(b.dataset.del, 10); });
      save(); render();
    });
  });
}

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ---------- budgets ---------- */
function renderBudgets() {
  document.getElementById("budgetMonthLabel").textContent = monthLabel(state.month);
  var txs = monthTx(state.month);
  var totalB = 0, totalS = 0;
  document.getElementById("budgetList").innerHTML = CATEGORIES.map(function (c) {
    var spent = 0;
    txs.forEach(function (t) { if (t.type === "expense" && t.cat === c.name) spent += t.amount; });
    var b = state.budgets[c.name] || 0;
    totalB += b; totalS += spent;
    var pct = b ? Math.round(spent / b * 100) : 0;
    return '<div class="budget-row"><div class="row-head"><span><b>' + c.name + '</b> — ' + fmt(spent) +
      " of " + fmt(b) + " · " + (b - spent >= 0 ? fmt(b - spent) + " left" : fmt(spent - b) + " over") +
      '</span><span><input type="number" min="0" step="10" value="' + b + '" data-budget="' + c.name + '" aria-label="' + c.name + ' budget"> ' + pct + "%</span></div>" +
      '<div class="bar"><i style="width:' + Math.min(pct, 100) + '%" class="' + (pct > 100 ? "over" : pct > 85 ? "warn" : "") + '"></i></div></div>';
  }).join("");
  document.getElementById("budgetTotals").textContent =
    "Total budget " + fmt(totalB) + " · Total spent " + fmt(totalS) + " · " + fmt(totalB - totalS) + (totalB - totalS >= 0 ? " left" : " over budget");
  document.querySelectorAll("[data-budget]").forEach(function (inp) {
    inp.addEventListener("change", function () {
      var v = Math.max(0, parseFloat(inp.value) || 0);
      state.budgets[inp.dataset.budget] = v;
      save(); render();
    });
  });
}

/* ---------- goals ---------- */
function renderGoals() {
  document.getElementById("goalGrid").innerHTML = state.goals.map(function (g) {
    var pct = Math.min(100, Math.round(g.saved / g.target * 100));
    var done = g.saved >= g.target;
    return '<div class="goal"><h3>' + escapeHtml(g.name) + '</h3>' +
      '<div class="big">' + fmt(g.saved) + ' <span style="font-size:15px;color:var(--muted)">/ ' + fmt(g.target) + "</span></div>" +
      '<div class="bar" style="margin:10px 0"><i style="width:' + pct + '%"></i></div>' +
      "<p>" + pct + "% · " + (done ? '<span class="done-tag">✓ Reached!</span>' : fmt(g.target - g.saved) + " to go") + "</p>" +
      (done ? "" : '<div class="addrow"><input type="number" min="1" step="1" placeholder="Add ¥…" data-add="' + g.id + '">' +
        '<button class="btn" data-addbtn="' + g.id + '">Add</button></div>') +
      "</div>";
  }).join("") || "<p>No goals yet — add one below.</p>";
  document.querySelectorAll("[data-addbtn]").forEach(function (b) {
    b.addEventListener("click", function () {
      var inp = document.querySelector('[data-add="' + b.dataset.addbtn + '"]');
      var v = parseFloat(inp.value);
      if (!v || v <= 0) return;
      var g = state.goals.find(function (x) { return x.id === parseInt(b.dataset.addbtn, 10); });
      if (g) { g.saved = Math.min(g.target, g.saved + v); save(); render(); }
    });
  });
}

/* ---------- reports ---------- */
function renderReports() {
  document.getElementById("reportMonthLabel").textContent = monthLabel(state.month);
  var txs = monthTx(state.month);
  var income = 0, expense = 0, top = { cat: "—", amount: 0 };
  var byCat = {};
  txs.forEach(function (t) {
    if (t.type === "income") income += t.amount;
    else { expense += t.amount; byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; }
  });
  Object.keys(byCat).forEach(function (k) { if (byCat[k] > top.amount) top = { cat: k, amount: byCat[k] }; });
  document.getElementById("reportInsights").innerHTML =
    "<p>• Income " + fmt(income) + ", spending " + fmt(expense) + ", saved " + fmt(income - expense) +
    " (savings rate " + (income ? Math.round((income - expense) / income * 100) : 0) + "%)." +
    "<br>• Biggest category: <b>" + top.cat + "</b> at " + fmt(top.amount) + " — " +
    (expense ? Math.round(top.amount / expense * 100) : 0) + "% of spending." +
    "<br>• Daily average spend: " + fmt(expense / 30) + ". Largest single expense: " +
    (function () { var m = null; txs.forEach(function (t) { if (t.type === "expense" && (!m || t.amount > m.amount)) m = t; }); return m ? escapeHtml(m.desc) + " (" + fmt(m.amount) + ")" : "—"; })() + "</p>";
  document.getElementById("reportTable").innerHTML = CATEGORIES.map(function (c) {
    var spent = byCat[c.name] || 0, b = state.budgets[c.name] || 0;
    var status = spent > b ? "Over" : spent > b * 0.85 ? "Close" : "OK";
    return "<tr><td>" + c.name + '</td><td class="num">' + fmt(b) + '</td><td class="num">' + fmt(spent) +
      '</td><td class="num">' + fmt(b - spent) + "</td><td>" + status + "</td></tr>";
  }).join("");
}

/* ---------- month nav & render ---------- */
function renderMonthLabel() {
  document.getElementById("monthLabel").textContent = monthLabel(state.month);
}
function render() {
  renderMonthLabel();
  renderOverview(); renderTransactions(); renderBudgets(); renderGoals(); renderReports();
}

document.getElementById("prevMonth").addEventListener("click", function () {
  var i = MONTHS.indexOf(state.month);
  if (i > 0) { state.month = MONTHS[i - 1]; save(); render(); }
});
document.getElementById("nextMonth").addEventListener("click", function () {
  var i = MONTHS.indexOf(state.month);
  if (i < MONTHS.length - 1) { state.month = MONTHS[i + 1]; save(); render(); }
});

document.getElementById("txForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var amount = parseFloat(document.getElementById("fAmount").value);
  var date = document.getElementById("fDate").value;
  var desc = document.getElementById("fDesc").value.trim();
  if (!date || !desc || !amount || amount <= 0) { document.getElementById("formMsg").textContent = "Fill in date, description and a positive amount."; return; }
  state.tx.push({ id: state.nextId++, date: date, desc: desc,
    cat: document.getElementById("fCat").value, amount: amount,
    type: document.getElementById("fType").value });
  if (MONTHS.indexOf(date.slice(0, 7)) < 0) MONTHS.push(date.slice(0, 7));
  state.month = date.slice(0, 7);
  save(); render();
  document.getElementById("formMsg").textContent = "Added ✓ — " + desc + " " + fmt(amount) + ".";
  e.target.reset();
  document.getElementById("fDate").value = new Date().toISOString().slice(0, 10);
});

document.getElementById("goalForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var name = document.getElementById("gName").value.trim();
  var target = parseFloat(document.getElementById("gTarget").value);
  var savedAmt = parseFloat(document.getElementById("gSaved").value) || 0;
  if (!name || !target || target <= 0) return;
  state.goals.push({ id: state.nextGoalId++, name: name, target: target, saved: Math.min(target, savedAmt) });
  save(); render(); e.target.reset();
});

["filterType", "filterCat"].forEach(function (id) {
  document.getElementById(id).addEventListener("change", renderTransactions);
});
document.getElementById("filterText").addEventListener("input", renderTransactions);

document.getElementById("exportBtn").addEventListener("click", function () {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "homeledger-" + state.month + ".json"; a.click();
  URL.revokeObjectURL(a.href);
  document.getElementById("dataMsg").textContent = "Exported ✓";
});
document.getElementById("importBtn").addEventListener("click", function () {
  document.getElementById("importFile").click();
});
document.getElementById("importFile").addEventListener("change", function (e) {
  var f = e.target.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try {
      var s = JSON.parse(r.result);
      if (s && s.tx && s.budgets) { state = s; save(); render(); document.getElementById("dataMsg").textContent = "Imported ✓"; }
      else document.getElementById("dataMsg").textContent = "That file is not HomeLedger data.";
    } catch (err) { document.getElementById("dataMsg").textContent = "Could not read that file."; }
  };
  r.readAsText(f);
});
document.getElementById("resetBtn").addEventListener("click", function () {
  if (confirm("Reset all data to the demo household? Your edits will be lost.")) {
    state = seed(); save(); render();
    document.getElementById("dataMsg").textContent = "Reset to demo data ✓";
  }
});

/* ---------- init ---------- */
fillCategorySelects();
document.getElementById("fDate").value = "2026-11-28";
route();
