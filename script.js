"use strict";

/* ---------- Constants ---------- */
const STORAGE_KEY = "financeTracker.v2";
const CATEGORIES = {
  income: ["salary", "freelance", "business", "investment", "other"],
  expense: ["food", "entertainment", "shopping", "transport", "utilities", "investments", "other"],
};
const CATEGORY_COLORS = {
  food: "#ea580c", entertainment: "#f59e0b", shopping: "#eab308", transport: "#3b82f6",
  utilities: "#8b5cf6", investments: "#10b981", other: "#9ca3af",
};

/* ---------- State ---------- */
const state = { transactions: [], spendingLimit: 600.55, period: "month" };
let editingId = null;
let dialogType = "income";
let lastDeleted = null;
let toastTimer = null;
const charts = {};

/* ---------- DOM cache ---------- */
const $ = (id) => document.getElementById(id);
const el = {
  greeting: $("greeting"), period: $("periodSelect"), exportBtn: $("exportBtn"),
  incomeTotal: $("incomeTotal"), expenseTotal: $("expenseTotal"), balance: $("balanceAmount"),
  incomeChange: $("incomeChange"), expenseChange: $("expenseChange"),
  limit: $("spendingLimit"), used: $("spendingUsed"), progress: $("progressBar"), fill: $("progressFill"),
  editLimit: $("editLimitBtn"), chartType: $("chartType"), categoryList: $("categoryList"),
  search: $("searchInput"), fType: $("filterType"), fCategory: $("filterCategory"), sort: $("sortType"),
  body: $("txBody"), dialog: $("txDialog"), form: $("txForm"), title: $("dialogTitle"),
  amount: $("fAmount"), category: $("fCategory"), description: $("fDescription"), date: $("fDate"),
  error: $("formError"), submit: $("submitBtn"), toast: $("toast"),
};

/* ---------- Helpers ---------- */
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const formatCurrency = (v) => currency.format(v);
const capitalize = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const today = () => localDateString();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const formatDate = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const sum = (list) => list.reduce((a, t) => a + t.amount, 0);
const byType = (list, type) => list.filter((t) => t.type === type);
const monthKey = (offset = 0) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);

  return localDateString(d).slice(0, 7);
};
const inMonth = (list, key) => list.filter((t) => t.date.startsWith(key));

function inPeriod(list) {
  const now = today();
  if (state.period === "month") return list.filter((t) => t.date.startsWith(now.slice(0, 7)));
  if (state.period === "year") return list.filter((t) => t.date.startsWith(now.slice(0, 4)));
  return list;
}

/* ---------- Storage ---------- */
function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}
function isValidDateString(date) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);

  const parsedDate = new Date(0);
  parsedDate.setFullYear(year, month - 1, day);

  return (
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() === month - 1 &&
    parsedDate.getDate() === day
  );
}

function normalizeTransaction(transaction) {
  if (!transaction || typeof transaction !== "object") {
    return null;
  }

  const { id, type, amount, category, description, date } = transaction;

  const validType = ["income", "expense"].includes(type);

  const validCategory =
    validType &&
    CATEGORIES[type].includes(category);

  const validAmount =
    typeof amount === "number" &&
    Number.isFinite(amount) &&
    amount > 0;

  const validDescription =
    typeof description === "string" &&
    description.trim().length > 0;

  const validId =
    Number.isSafeInteger(id) &&
    id > 0;

  const validDate = isValidDateString(date);

  if (
    !validId ||
    !validType ||
    !validCategory ||
    !validAmount ||
    !validDescription ||
    !validDate
  ) {
    return null;
  }

  return {
    id,
    type,
    amount,
    category,
    description: description.trim(),
    date,
  };
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      state.transactions = Array.isArray(saved.transactions)
        ? saved.transactions
            .map(normalizeTransaction)
            .filter(Boolean)
        : [];

      state.spendingLimit =
        Number.isFinite(saved.spendingLimit) &&
        saved.spendingLimit > 0
          ? saved.spendingLimit
          : 600.55;

      state.period = ["month", "year", "all"].includes(saved.period)
        ? saved.period
        : "month";

      return;
    }
  } catch {
    // Fall through to sample data.
  }

  seedSampleData();
}

function seedSampleData() {
  const d = (offset, day) => {
    const x = new Date();
    x.setDate(1);
    x.setMonth(x.getMonth() + offset);
    x.setDate(day);

    return localDateString(x);
  };

  const rows = [
    ["income", 2400, "salary", "Monthly salary", 0, 1],
    ["expense", 120.5, "food", "Groceries", 0, 3],
    ["expense", 45, "shopping", "Shoes", 0, 5],
    ["expense", 12, "entertainment", "Cinema", 0, 6],
    ["income", 300, "freelance", "Logo project", 0, 8],
    ["expense", 80, "utilities", "Electricity", 0, 9],
    ["income", 2400, "salary", "Monthly salary", -1, 1],
    ["expense", 310, "food", "Groceries", -1, 12],
    ["expense", 200, "investments", "Index fund", -1, 15],
    ["income", 2300, "salary", "Monthly salary", -2, 1],
    ["expense", 150, "transport", "Car service", -2, 10],
  ];

  state.transactions = rows.map(
    ([type, amount, category, description, m, day], i) => ({
      id: Date.now() + i,
      type,
      amount,
      category,
      description,
      date: d(m, day),
    })
  );
}

/* ---------- Rendering ---------- */
function render() {
  renderDashboard();
  renderCategories();
  renderTable();
  renderCharts();
}

function setChange(node, current, previous) {
  if (state.period !== "month") { node.textContent = ""; return; }
  if (!previous) { node.className = "change muted"; node.textContent = "No data last month"; return; }
  const pct = ((current - previous) / previous) * 100;
  node.className = "change " + (pct >= 0 ? "up" : "down");
  node.innerHTML = `<i class="fas fa-arrow-${pct >= 0 ? "up" : "down"}" aria-hidden="true"></i> ${Math.abs(pct).toFixed(1)}% vs last month`;
}

function renderDashboard() {
  const scoped = inPeriod(state.transactions);
  const income = sum(byType(scoped, "income"));
  const expenses = sum(byType(scoped, "expense"));
  el.incomeTotal.textContent = formatCurrency(income);
  el.expenseTotal.textContent = formatCurrency(expenses);
  el.balance.textContent = formatCurrency(sum(byType(state.transactions, "income")) - sum(byType(state.transactions, "expense")));

  const prev = inMonth(state.transactions, monthKey(-1));
  setChange(el.incomeChange, income, sum(byType(prev, "income")));
  setChange(el.expenseChange, expenses, sum(byType(prev, "expense")));

  const monthSpend = sum(byType(inMonth(state.transactions, monthKey()), "expense"));
  const pct = Math.min((monthSpend / state.spendingLimit) * 100, 100);
  el.limit.textContent = formatCurrency(state.spendingLimit);
  el.used.textContent = `${formatCurrency(monthSpend)} spent this month (${Math.round((monthSpend / state.spendingLimit) * 100)}%)`;
  el.fill.style.width = pct + "%";
  el.fill.classList.toggle("over", monthSpend > state.spendingLimit);
  el.progress.setAttribute("aria-valuenow", Math.round(pct));
}

function categoryTotals() {
  const totals = {};
  byType(inPeriod(state.transactions), "expense").forEach((t) => { totals[t.category] = (totals[t.category] || 0) + t.amount; });
  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
}

function renderCategories() {
  const rows = categoryTotals();
  el.categoryList.innerHTML = rows.length
    ? rows.map(([c, v]) => `<li class="expense-category"><div class="category-info"><span class="category-dot" style="background:${CATEGORY_COLORS[c] || "#9ca3af"}"></span><span>${esc(capitalize(c))}</span></div><span>${formatCurrency(v)}</span></li>`).join("")
    : `<li class="expense-category muted">No expenses in this period</li>`;
}

function visibleTransactions() {
  const kw = el.search.value.trim().toLowerCase();
  let list = state.transactions.filter((t) =>
    (el.fType.value === "all" || t.type === el.fType.value) &&
    (el.fCategory.value === "all" || t.category === el.fCategory.value) &&
    (!kw || t.category.toLowerCase().includes(kw) || t.description.toLowerCase().includes(kw)));
  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date) || b.id - a.id,
    oldest: (a, b) => a.date.localeCompare(b.date) || a.id - b.id,
    highest: (a, b) => b.amount - a.amount,
    lowest: (a, b) => a.amount - b.amount,
  };
  return list.sort(sorters[el.sort.value]);
}

function renderTable() {
  const list = visibleTransactions();
  if (!list.length) {
    el.body.innerHTML = `<tr><td class="empty" colspan="5">${state.transactions.length ? "No transactions match your filters." : "No transactions yet. Use the + or − button to add one."}</td></tr>`;
    return;
  }
  el.body.innerHTML = list.map((t) => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>${esc(t.description)}</td>
      <td>${esc(capitalize(t.category))}</td>
      <td class="${t.type === "income" ? "pos" : "neg"}">${t.type === "income" ? "+" : "−"}${formatCurrency(t.amount)}</td>
      <td>
        <button type="button" class="action-btn edit-btn" data-edit="${t.id}" aria-label="Edit ${esc(t.description)}"><i class="fas fa-edit" aria-hidden="true"></i></button>
        <button type="button" class="action-btn delete-btn" data-delete="${t.id}" aria-label="Delete ${esc(t.description)}"><i class="fas fa-trash" aria-hidden="true"></i></button>
      </td>
    </tr>`).join("");
}

function populateCategoryFilter() {
  const all = [...new Set([...CATEGORIES.income, ...CATEGORIES.expense])];
  el.fCategory.innerHTML = `<option value="all">All categories</option>` + all.map((c) => `<option value="${c}">${capitalize(c)}</option>`).join("");
}

/* ---------- Charts (Chart.js) ---------- */
function lastMonths(n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const key = monthKey(i - (n - 1));
    const label = new Date(key + "-01T00:00:00").toLocaleDateString("en-US", { month: "short" });
    const list = inMonth(state.transactions, key);
    return { label, income: sum(byType(list, "income")), expense: sum(byType(list, "expense")) };
  });
}

function upsertChart(name, canvasId, config) {
  if (typeof Chart === "undefined") return; // CDN unavailable
  if (charts[name]) charts[name].destroy();
  charts[name] = new Chart($(canvasId), config);
}

function renderCharts() {
  const months = lastMonths();
  const common = { responsive: true, maintainAspectRatio: false };
  if (el.chartType.value === "bar") {
    upsertChart("main", "mainChart", {
      type: "bar",
      data: { labels: months.map((m) => m.label), datasets: [
        { label: "Income", data: months.map((m) => m.income), backgroundColor: "#10b981", borderRadius: 4 },
        { label: "Expense", data: months.map((m) => m.expense), backgroundColor: "#ea580c", borderRadius: 4 }] },
      options: common,
    });
  } else {
    upsertChart("main", "mainChart", {
      type: "line",
      data: { labels: months.map((m) => m.label), datasets: [
        { label: "Net (income − expense)", data: months.map((m) => m.income - m.expense), borderColor: "#3b82f6", backgroundColor: "rgba(59,130,246,.15)", fill: true, tension: 0.3 }] },
      options: common,
    });
  }
  const cats = categoryTotals();
  upsertChart("category", "categoryChart", {
    type: "doughnut",
    data: { labels: cats.map(([c]) => capitalize(c)), datasets: [{ data: cats.map(([, v]) => v), backgroundColor: cats.map(([c]) => CATEGORY_COLORS[c] || "#9ca3af") }] },
    options: { ...common, plugins: { legend: { display: false } } },
  });
}

/* ---------- Dialog / CRUD ---------- */
function fillCategories(type, selected = "") {
  el.category.innerHTML = `<option value="">Select category</option>` +
    CATEGORIES[type].map((c) => `<option value="${c}"${c === selected ? " selected" : ""}>${capitalize(c)}</option>`).join("");
}

function openDialog(type, transaction = null) {
  dialogType = type;
  editingId = transaction ? transaction.id : null;
  const verb = transaction ? "Edit" : "Add";
  el.title.textContent = `${verb} ${type}`;
  el.submit.textContent = transaction ? "Save changes" : `Add ${type}`;
  fillCategories(type, transaction?.category);
  el.amount.value = transaction ? transaction.amount : "";
  el.description.value = transaction ? transaction.description : "";
  el.date.value = transaction ? transaction.date : today();
  clearErrors();
  el.dialog.showModal();
  el.amount.focus();
}

function clearErrors() {
  el.error.textContent = "";
  [el.amount, el.category, el.description, el.date].forEach((f) => f.removeAttribute("aria-invalid"));
}

function validate() {
  clearErrors();

  const amount = Number(el.amount.value);
  const category = el.category.value;
  const description = el.description.value.trim();
  const date = el.date.value;

  const checks = [
    [
      el.amount,
      !el.amount.value.trim() ||
        !el.amount.validity.valid ||
        !Number.isFinite(amount) ||
        Math.round(amount * 100) / 100 <= 0,
      "Enter a valid amount greater than 0.",
    ],
    [
      el.category,
      !CATEGORIES[dialogType]?.includes(category),
      "Choose a valid category.",
    ],
    [
      el.description,
      !description,
      "Add a short description.",
    ],
    [
      el.date,
      !isValidDateString(date),
      "Choose a valid date.",
    ],
  ];

  const bad = checks.find(([, failed]) => failed);

  if (!bad) return true;

  bad[0].setAttribute("aria-invalid", "true");
  el.error.textContent = bad[2];
  bad[0].focus();

  return false;
}


function saveTransaction(event) {
  event.preventDefault();

  if (!validate()) return;

  const data = {
    type: dialogType,
    amount: Math.round(Number(el.amount.value) * 100) / 100,
    category: el.category.value,
    description: el.description.value.trim(),
    date: el.date.value,
  };

  if (editingId !== null) {
    const i = state.transactions.findIndex(
      (t) => t.id === editingId
    );

    if (i < 0) {
      showToast("Transaction could not be found.");
      return;
    }

    state.transactions[i] = {
      id: editingId,
      ...data,
    };

    showToast("Transaction updated");
  } else {
    let newId = Date.now();

    while (state.transactions.some((t) => t.id === newId)) {
      newId++;
    }

    state.transactions.push({
      id: newId,
      ...data,
    });

    showToast(`${capitalize(dialogType)} added`);
  }

  editingId = null;

  saveData();
  render();
  el.dialog.close();
}

function deleteTransaction(id) {
  const i = state.transactions.findIndex((t) => t.id === id);
  if (i < 0) return;
  lastDeleted = { item: state.transactions[i], index: i };
  state.transactions.splice(i, 1);
  saveData();
  render();
  showToast("Transaction deleted", { label: "Undo", run: undoDelete });
}

function undoDelete() {
  if (!lastDeleted) return;
  state.transactions.splice(lastDeleted.index, 0, lastDeleted.item);
  lastDeleted = null;
  saveData();
  render();
  showToast("Transaction restored");
}

function showToast(message, action) {
  clearTimeout(toastTimer);
  el.toast.textContent = message;
  if (action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = action.label;
    btn.addEventListener("click", () => { action.run(); });
    el.toast.append(btn);
  }
  el.toast.hidden = false;
  toastTimer = setTimeout(() => { el.toast.hidden = true; lastDeleted = null; }, 6000);
}

/* ---------- Export ---------- */
function exportCsv() {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Date", "Type", "Category", "Description", "Amount"],
    ...visibleTransactions().map((t) => [t.date, t.type, t.category, t.description, t.amount.toFixed(2)])];
  const blob = new Blob([rows.map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `transactions-${today()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Events ---------- */
function bindEvents() {
  document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => openDialog(b.dataset.add)));
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => el.dialog.close()));
  el.dialog.addEventListener("click", (e) => { if (e.target === el.dialog) el.dialog.close(); }); // backdrop click
  el.form.addEventListener("submit", saveTransaction);

  el.body.addEventListener("click", (e) => {
    const edit = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-delete]");
    if (edit) {
      const t = state.transactions.find((x) => x.id === Number(edit.dataset.edit));
      if (t) openDialog(t.type, t);
    }
    if (del) deleteTransaction(Number(del.dataset.delete));
  });

  [el.search, el.fType, el.fCategory, el.sort].forEach((c) => c.addEventListener("input", renderTable));
  el.chartType.addEventListener("change", renderCharts);
  el.period.addEventListener("change", () => { state.period = el.period.value; saveData(); render(); });
  el.exportBtn.addEventListener("click", exportCsv);
  el.editLimit.addEventListener("click", () => {
    const v = parseFloat(prompt("Monthly spending limit (USD):", state.spendingLimit));
    if (v > 0) { state.spendingLimit = v; saveData(); render(); }
  });
}

/* ---------- Init ---------- */
function greeting() {
  const h = new Date().getHours();
  return `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, Hama!`;
}

document.addEventListener("DOMContentLoaded", () => {
  loadData();
  el.greeting.textContent = greeting();
  el.period.value = state.period;
  populateCategoryFilter();
  bindEvents();
  render();
});