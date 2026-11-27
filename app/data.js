// HearthLedger - Household Budget Data & Persistence

const DEFAULT_STATE = {
  monthlyIncome: 8450,
  month: "2026-11",

  envelopes: [
    { id: "housing",       name: "Housing",       allocated: 2100, spent: 2100 },
    { id: "groceries",     name: "Groceries",     allocated: 650,  spent: 487  },
    { id: "utilities",     name: "Utilities",     allocated: 280,  spent: 263  },
    { id: "childcare",     name: "Childcare",     allocated: 900,  spent: 900  },
    { id: "dining",        name: "Dining Out",    allocated: 300,  spent: 214  },
    { id: "transport",     name: "Transport",     allocated: 420,  spent: 391  },
    { id: "healthcare",    name: "Healthcare",    allocated: 350,  spent: 125  },
    { id: "entertainment", name: "Entertainment", allocated: 150,  spent: 87   },
    { id: "personal",      name: "Personal",      allocated: 200,  spent: 163  },
    { id: "savings",       name: "Savings",       allocated: 1100, spent: 1100 },
  ],

  transactions: [
    { id: "t01",  date: "2026-11-01", description: "Rent Payment",           category: "housing",       amount: 1850, type: "expense" },
    { id: "t02",  date: "2026-11-01", description: "Paycheck - Primary Job", category: "income",        amount: 6200, type: "income"  },
    { id: "t03",  date: "2026-11-02", description: "Kroger Grocery Run",     category: "groceries",     amount: 134,  type: "expense" },
    { id: "t04",  date: "2026-11-03", description: "HOA Fee",                category: "housing",       amount: 250,  type: "expense" },
    { id: "t05",  date: "2026-11-04", description: "Electric Bill",          category: "utilities",     amount: 112,  type: "expense" },
    { id: "t06",  date: "2026-11-05", description: "Daycare Tuition",        category: "childcare",     amount: 900,  type: "expense" },
    { id: "t07",  date: "2026-11-06", description: "Gas Station",            category: "transport",     amount: 58,   type: "expense" },
    { id: "t08",  date: "2026-11-07", description: "Freelance Invoice",      category: "income",        amount: 1250, type: "income"  },
    { id: "t09",  date: "2026-11-08", description: "Chipotle",               category: "dining",        amount: 32,   type: "expense" },
    { id: "t10",  date: "2026-11-09", description: "Trader Joe's",           category: "groceries",     amount: 89,   type: "expense" },
    { id: "t11",  date: "2026-11-10", description: "Internet Bill",          category: "utilities",     amount: 75,   type: "expense" },
    { id: "t12",  date: "2026-11-11", description: "Doctor Co-pay",          category: "healthcare",    amount: 45,   type: "expense" },
    { id: "t13",  date: "2026-11-12", description: "Netflix Subscription",   category: "entertainment", amount: 18,   type: "expense" },
    { id: "t14",  date: "2026-11-13", description: "Bus Pass",               category: "transport",     amount: 95,   type: "expense" },
    { id: "t15",  date: "2026-11-14", description: "Costco Groceries",       category: "groceries",     amount: 164,  type: "expense" },
    { id: "t16",  date: "2026-11-15", description: "Paycheck - Primary Job", category: "income",        amount: 1000, type: "income"  },
    { id: "t17",  date: "2026-11-16", description: "Italian Restaurant",     category: "dining",        amount: 87,   type: "expense" },
    { id: "t18",  date: "2026-11-17", description: "Haircut",                category: "personal",      amount: 45,   type: "expense" },
    { id: "t19",  date: "2026-11-18", description: "Gas Station",            category: "transport",     amount: 61,   type: "expense" },
    { id: "t20",  date: "2026-11-20", description: "Water & Sewer Bill",     category: "utilities",     amount: 76,   type: "expense" },
    { id: "t21",  date: "2026-11-21", description: "Pharmacy",               category: "healthcare",    amount: 80,   type: "expense" },
    { id: "t22",  date: "2026-11-25", description: "Transfer to Savings",    category: "savings",       amount: 1100, type: "expense" },
  ],

  recurringBills: [
    { id: "r01", name: "Rent",             amount: 1850, dueDay: 1,  category: "housing",       paid: true  },
    { id: "r02", name: "Electric",         amount: 112,  dueDay: 4,  category: "utilities",     paid: true  },
    { id: "r03", name: "Internet",         amount: 75,   dueDay: 10, category: "utilities",     paid: true  },
    { id: "r04", name: "Daycare",          amount: 900,  dueDay: 5,  category: "childcare",     paid: true  },
    { id: "r05", name: "Car Insurance",    amount: 177,  dueDay: 15, category: "transport",     paid: true  },
    { id: "r06", name: "Health Insurance", amount: 290,  dueDay: 28, category: "healthcare",    paid: false },
  ],

  savingsGoals: [
    { id: "g01", name: "Emergency Fund",   target: 25000, saved: 14200, icon: "shield"    },
    { id: "g02", name: "Vacation - Italy", target: 6000,  saved: 2350,  icon: "airplane"  },
    { id: "g03", name: "New Laptop",       target: 1800,  saved: 950,   icon: "laptop"    },
  ],

  history: [
    { month: "2026-06", income: 7800,  expenses: 6920 },
    { month: "2026-07", income: 8450,  expenses: 7210 },
    { month: "2026-08", income: 8450,  expenses: 7580 },
    { month: "2026-09", income: 9700,  expenses: 7340 },
    { month: "2026-10", income: 8450,  expenses: 6990 },
    { month: "2026-11", income: 8450,  expenses: 5830 },
  ],
};

const STORAGE_KEY = "hearthledger_state";

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
    return JSON.parse(raw);
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("HearthLedger: could not persist state", e);
  }
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

export function exportCsv(state) {
  const headers = ["Date", "Description", "Category", "Amount", "Type"];
  const rows = state.transactions.map((t) => [
    t.date,
    `"${t.description.replace(/"/g, '""')}"`,
    t.category,
    t.amount.toFixed(2),
    t.type,
  ]);
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hearthledger-${state.month}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default DEFAULT_STATE;
