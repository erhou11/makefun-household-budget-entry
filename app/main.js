// HearthLedger — App entry: routing + event wiring
import { loadState, saveState, resetState, exportCsv } from './data.js';
import { renderOverview, renderEnvelopes, renderLedger, renderBills } from './views.js';

const app = document.getElementById('app');
const nav = document.querySelector('nav');

let state = loadState();
let filters = { category: '', type: '', search: '' };

const ROUTES = {
  '#/':          () => renderOverview(state),
  '#/envelopes': () => renderEnvelopes(state),
  '#/ledger':    () => renderLedger(state, filters),
  '#/bills':      () => renderBills(state),
};

function currentRoute() {
  return ROUTES[location.hash] ? location.hash : '#/';
}

function render() {
  const route = currentRoute();
  app.innerHTML = ROUTES[route]();
  nav.querySelectorAll('a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === route);
  });
}

function commit() {
  saveState(state);
  render();
}

// ── Event delegation ──────────────────────────────────────────────────────────

app.addEventListener('change', (ev) => {
  const el = ev.target;

  if (el.dataset.action === 'envelope-limit') {
    const env = state.envelopes.find(e => e.id === el.dataset.envelopeId);
    const val = Number(el.value);
    if (env && Number.isFinite(val) && val >= 0) {
      env.allocated = Math.round(val * 100) / 100;
      commit();
    }
    return;
  }

  if (el.dataset.action === 'toggle-bill-paid') {
    const bill = state.recurringBills.find(b => b.id === el.dataset.billId);
    if (bill) {
      bill.paid = el.checked;
      commit();
    }
    return;
  }

  if (el.dataset.filter) {
    filters[el.dataset.filter] = el.value;
    render();
  }
});

app.addEventListener('submit', (ev) => {
  const form = ev.target;

  if (form.id === 'add-transaction-form') {
    ev.preventDefault();
    const fd = new FormData(form);
    const date = fd.get('date');
    const description = String(fd.get('description') || '').trim();
    const category = fd.get('category');
    const amount = Number(fd.get('amount'));
    const type = fd.get('type');

    if (!date || !description || !category || !(amount > 0)) return;

    state.transactions.push({
      id: 't' + Date.now().toString(36),
      date, description, category, type,
      amount: Math.round(amount * 100) / 100,
    });

    if (type === 'expense') {
      const env = state.envelopes.find(e => e.id === category);
      if (env) env.spent += Number(amount);
    } else {
      state.monthlyIncome += 0; // income tracked per-transaction; overview uses monthlyIncome
    }
    form.reset();
    document.getElementById('txn-date').valueAsDate = new Date();
    commit();
  }
});

app.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;

  if (action === 'delete-transaction') {
    const id = btn.dataset.transactionId;
    const txn = state.transactions.find(t => t.id === id);
    if (txn && txn.type === 'expense') {
      const env = state.envelopes.find(e => e.id === txn.category);
      if (env) env.spent = Math.max(0, env.spent - txn.amount);
    }
    state.transactions = state.transactions.filter(t => t.id !== id);
    commit();
    return;
  }

  if (action === 'export-csv') {
    exportCsv(state);
    return;
  }

  if (action === 'reset-state') {
    if (!confirm('Reset all data back to the demo household?')) return;
    state = resetState();
    filters = { category: '', type: '', search: '' };
    commit();
    return;
  }

  if (action === 'goal-contribute') {
    contribute(btn.dataset.goalId, Number(btn.dataset.amount));
    return;
  }

  if (action === 'goal-contribute-custom') {
    const input = app.querySelector(
      `[data-goal-input][data-goal-id="${btn.dataset.goalId}"]`
    );
    const amount = Number(input && input.value);
    if (amount > 0) {
      contribute(btn.dataset.goalId, amount);
      input.value = '';
    }
    return;
  }
});

function contribute(goalId, amount) {
  const goal = state.savingsGoals.find(g => g.id === goalId);
  if (!goal || !(amount > 0)) return;
  goal.saved = Math.min(goal.target, goal.saved + amount);
  commit();
}

app.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset.filter === 'search') {
    filters.search = el.value;
    // re-render table only; keep focus by re-rendering and restoring cursor
    render();
    const again = document.getElementById('ledger-search');
    if (again) {
      again.focus();
      again.setSelectionRange(again.value.length, again.value.length);
    }
  }
});

window.addEventListener('hashchange', () => {
  filters = { category: '', type: '', search: '' };
  render();
});

// ── Boot ─────────────────────────────────────────────────────────────────────

if (!location.hash) location.hash = '#/';
render();
