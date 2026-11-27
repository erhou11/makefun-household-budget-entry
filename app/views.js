// HearthLedger — View renderers
import { exportCsv } from './data.js';
import { renderDonutChart, renderMonthlyBarChart } from './charts.js';

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmt(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(spent, allocated) {
  if (!allocated) return 0;
  return Math.min(100, Math.round((spent / allocated) * 100));
}

function barColor(p) {
  if (p >= 100) return '#ef4444';
  if (p >= 85)  return '#f97316';
  return '#10b981';
}

// ── Overview ─────────────────────────────────────────────────────────────────

export function renderOverview(state) {
  const totalSpent = state.envelopes.reduce((s, e) => s + e.spent, 0);
  const totalAllocated = state.envelopes.reduce((s, e) => s + e.allocated, 0);
  const remaining = state.monthlyIncome - totalSpent;
  const savingsTotal = state.savingsGoals.reduce((s, g) => s + g.saved, 0);
  const savingsTarget = state.savingsGoals.reduce((s, g) => s + g.target, 0);

  const goalCards = state.savingsGoals.map(g => {
    const p = pct(g.saved, g.target);
    return `
    <div class="goal-card">
      <div class="goal-header">
        <span class="goal-name">${esc(g.name)}</span>
        <span class="goal-amounts">$${fmt(g.saved)} / $${fmt(g.target)}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${p}%;background:${barColor(p)}"></div>
      </div>
      <div class="goal-actions">
        <button data-action="goal-contribute" data-goal-id="${esc(g.id)}" data-amount="100">+$100</button>
        <input type="number" min="1" placeholder="Custom $"
          data-goal-input data-goal-id="${esc(g.id)}">
        <button data-action="goal-contribute-custom" data-goal-id="${esc(g.id)}">Add</button>
      </div>
    </div>`;
  }).join('');

  return `
  <section class="overview">
    <div class="summary-bar">
      <div class="summary-card">
        <span class="label">Monthly Income</span>
        <span class="value income">$${fmt(state.monthlyIncome)}</span>
      </div>
      <div class="summary-card">
        <span class="label">Total Spent</span>
        <span class="value expense">$${fmt(totalSpent)}</span>
      </div>
      <div class="summary-card">
        <span class="label">Remaining</span>
        <span class="value ${remaining < 0 ? 'expense' : 'income'}">$${fmt(remaining)}</span>
      </div>
      <div class="summary-card">
        <span class="label">Budgeted</span>
        <span class="value">$${fmt(totalAllocated)}</span>
      </div>
    </div>

    <div class="charts-row">
      <div class="chart-box">
        <h3>Spending by Category</h3>
        ${renderDonutChart(state.envelopes)}
      </div>
      <div class="chart-box">
        <h3>6-Month History</h3>
        ${renderMonthlyBarChart(state.history)}
      </div>
    </div>

    <div class="goals-section">
      <h3>Savings Goals
        <span class="goal-summary">$${fmt(savingsTotal)} of $${fmt(savingsTarget)}</span>
      </h3>
      <div class="goals-grid">${goalCards}</div>
    </div>
  </section>`;
}

// ── Envelopes ─────────────────────────────────────────────────────────────────

export function renderEnvelopes(state) {
  const rows = state.envelopes.map(e => {
    const p = pct(e.spent, e.allocated);
    const over = e.spent > e.allocated;
    return `
    <div class="envelope-card ${over ? 'over-budget' : ''}" data-envelope-id="${esc(e.id)}">
      <div class="env-top">
        <span class="env-name">${esc(e.name)}</span>
        <span class="env-pct">${p}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${p}%;background:${barColor(p)}"></div>
      </div>
      <div class="env-figures">
        <span class="spent">Spent $${fmt(e.spent)}</span>
        <span class="remaining ${over ? 'over' : ''}">
          ${over ? 'Over' : 'Left'} $${fmt(Math.abs(e.allocated - e.spent))}
        </span>
        <span class="allocated">Budget $${fmt(e.allocated)}</span>
      </div>
      <div class="env-edit">
        <label>Limit
          <input type="number" min="0" step="10"
            value="${e.allocated}"
            data-action="envelope-limit"
            data-envelope-id="${esc(e.id)}"
            aria-label="Budget limit for ${esc(e.name)}">
        </label>
      </div>
    </div>`;
  }).join('');

  return `<section class="envelopes"><div class="envelopes-grid">${rows}</div></section>`;
}

// ── Ledger ────────────────────────────────────────────────────────────────────

export function renderLedger(state, filters = {}) {
  const { category = '', type = '', search = '' } = filters;

  const categories = [...new Set(state.transactions.map(t => t.category))].sort();

  let txns = state.transactions.slice().sort((a, b) => b.date.localeCompare(a.date));
  if (category) txns = txns.filter(t => t.category === category);
  if (type)     txns = txns.filter(t => t.type === type);
  if (search)   txns = txns.filter(t =>
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    t.category.toLowerCase().includes(search.toLowerCase())
  );

  const rows = txns.map(t => `
    <tr data-transaction-id="${esc(t.id)}">
      <td>${esc(t.date)}</td>
      <td>${esc(t.description)}</td>
      <td><span class="cat-badge cat-${esc(t.category)}">${esc(t.category)}</span></td>
      <td class="amount ${t.type}">${t.type === 'income' ? '+' : '-'}$${fmt(t.amount)}</td>
      <td>
        <button data-action="delete-transaction" data-transaction-id="${esc(t.id)}"
          aria-label="Delete ${esc(t.description)}">×</button>
      </td>
    </tr>`).join('');

  const catOptions = categories.map(c =>
    `<option value="${esc(c)}" ${category === c ? 'selected' : ''}>${esc(c)}</option>`
  ).join('');

  return `
  <section class="ledger">
    <div class="ledger-toolbar">
      <input type="text" id="ledger-search" placeholder="Search transactions…"
        value="${esc(search)}" data-filter="search" aria-label="Search transactions">

      <select id="ledger-filter-category" data-filter="category" aria-label="Filter by category">
        <option value="">All categories</option>
        ${catOptions}
      </select>

      <select id="ledger-filter-type" data-filter="type" aria-label="Filter by type">
        <option value="" ${!type ? 'selected' : ''}>All types</option>
        <option value="expense" ${type === 'expense' ? 'selected' : ''}>Expenses</option>
        <option value="income"  ${type === 'income'  ? 'selected' : ''}>Income</option>
      </select>

      <button id="btn-export-csv" data-action="export-csv">Export CSV</button>
      <button id="btn-reset" data-action="reset-state" class="btn-danger">Reset Data</button>
    </div>

    <form id="add-transaction-form" data-action="add-transaction" novalidate>
      <fieldset>
        <legend>Add Transaction</legend>
        <input type="date"   id="txn-date"   name="date"   required aria-label="Date">
        <input type="text"   id="txn-desc"   name="description" required placeholder="Description" aria-label="Description">
        <select id="txn-category" name="category" required aria-label="Category">
          <option value="">Category…</option>
          ${categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
        </select>
        <input type="number" id="txn-amount" name="amount" min="0.01" step="0.01" required placeholder="Amount" aria-label="Amount">
        <select id="txn-type" name="type" required aria-label="Type">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <button type="submit">Add</button>
      </fieldset>
    </form>

    <div class="table-wrap">
      <table class="ledger-table">
        <thead>
          <tr>
            <th>Date</th><th>Description</th><th>Category</th>
            <th>Amount</th><th></th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="5" class="empty">No transactions match.</td></tr>'}</tbody>
      </table>
    </div>
  </section>`;
}

// ── Bills ─────────────────────────────────────────────────────────────────────

export function renderBills(state) {
  const today = new Date();
  const rows = state.recurringBills
    .slice()
    .sort((a, b) => a.dueDay - b.dueDay)
    .map(b => {
      const daysLeft = b.dueDay - today.getDate();
      const urgent = !b.paid && daysLeft <= 3;
      return `
      <tr class="${b.paid ? 'paid' : urgent ? 'urgent' : ''}" data-bill-id="${esc(b.id)}">
        <td>${esc(b.name)}</td>
        <td><span class="cat-badge cat-${esc(b.category)}">${esc(b.category)}</span></td>
        <td class="amount">$${fmt(b.amount)}</td>
        <td>Day ${b.dueDay}</td>
        <td>
          <label class="toggle-label">
            <input type="checkbox"
              data-action="toggle-bill-paid"
              data-bill-id="${esc(b.id)}"
              ${b.paid ? 'checked' : ''}
              aria-label="${esc(b.name)} paid">
            ${b.paid ? 'Paid' : urgent ? 'Due soon' : 'Unpaid'}
          </label>
        </td>
      </tr>`;
    }).join('');

  const totalDue  = state.recurringBills.reduce((s, b) => s + b.amount, 0);
  const totalPaid = state.recurringBills.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);

  return `
  <section class="bills">
    <div class="bills-summary">
      <span>Total monthly bills: <strong>$${fmt(totalDue)}</strong></span>
      <span>Paid so far: <strong class="income">$${fmt(totalPaid)}</strong></span>
      <span>Outstanding: <strong class="expense">$${fmt(totalDue - totalPaid)}</strong></span>
    </div>
    <div class="table-wrap">
      <table class="bills-table">
        <thead>
          <tr><th>Bill</th><th>Category</th><th>Amount</th><th>Due</th><th>Status</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}
