const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");

// Load the actual stores with in-memory services; no Supabase connection is used.
const modules = {};
const records = new Map();
let fetchOverview;
let nextId = 0;

function load(file) {
  if (modules[file]) return modules[file].exports;
  const source = fs.readFileSync(path.join(__dirname, "..", "src", `${file}.ts`), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  modules[file] = module;
  function localRequire(id) {
    if (id === "@/services/budget-service") {
      return { getBudgetOverview: (...args) => fetchOverview(...args) };
    }
    if (id === "@/services/transaction-service") {
      return {
        createTransaction: async (input) => {
          const item = { ...input, id: String(++nextId) };
          records.set(item.id, item);
          return item;
        },
        updateTransaction: async (id, input) => {
          const item = { ...records.get(id), ...input };
          records.set(id, item);
          return item;
        },
        deleteTransaction: async (id) => { records.delete(id); },
      };
    }
    if (id.startsWith("@/services/")) return {};
    if (id.startsWith("@/")) return load(id.slice(2));
    return require(id);
  }
  new Function("require", "module", "exports", code)(localRequire, module, module.exports);
  return module.exports;
}

const budget = load("stores/use-budget-store").useBudgetStore;
const finance = load("stores/use-finance-store").useFinanceStore;
const workspace = "workspace-a";
const jan = "2026-01-01";
const feb = "2026-02-01";

function reset() {
  budget.getState().resetBudget();
  finance.getState().resetFinance();
  records.clear();
  nextId = 0;
  fetchOverview = async (id, month) => ({
    amountSpent: [...records.values()]
      .filter((item) => item.workspaceId === id && item.type === "expense" && item.date.slice(0, 7) === month.slice(0, 7))
      .reduce((sum, item) => sum + item.amountMinor, 0),
  });
}

function expense(date, amountMinor = 100) {
  return { workspaceId: workspace, accountId: "account", categoryId: "category", type: "expense", date, amountMinor };
}

test("expense creation, edit and deletion refresh a fresh budget cache", async () => {
  reset();
  await budget.getState().fetchBudgetOverview(workspace, jan);
  const item = await finance.getState().addTransaction(expense("2026-01-10"));
  assert.equal(budget.getState().overview.amountSpent, 100);
  await finance.getState().editTransaction(item.id, { amountMinor: 175 });
  assert.equal(budget.getState().overview.amountSpent, 175);
  await finance.getState().removeTransaction(item.id);
  assert.equal(budget.getState().overview.amountSpent, 0);
});

test("moving an expense invalidates both selected and inactive months", async () => {
  reset();
  const item = await finance.getState().addTransaction(expense("2026-01-10"));
  await budget.getState().fetchBudgetOverview(workspace, feb);
  await budget.getState().fetchBudgetOverview(workspace, jan);
  await finance.getState().editTransaction(item.id, { date: "2026-02-10" });
  assert.equal(budget.getState().overview.amountSpent, 0);
  await budget.getState().fetchBudgetOverview(workspace, feb);
  assert.equal(budget.getState().overview.amountSpent, 100);
});

test("a pre-mutation request cannot overwrite the refreshed overview", async () => {
  reset();
  let resolveOld;
  let calls = 0;
  fetchOverview = () => {
    calls++;
    return calls === 1
      ? new Promise((resolve) => { resolveOld = resolve; })
      : Promise.resolve({ amountSpent: 100 });
  };
  const oldRequest = budget.getState().fetchBudgetOverview(workspace, jan);
  await finance.getState().addTransaction(expense("2026-01-10"));
  resolveOld({ amountSpent: 0 });
  await oldRequest;
  assert.equal(calls, 2);
  assert.equal(budget.getState().overview.amountSpent, 100);
});

test("refresh failure retains cached data, reports the error, and permits retry", async () => {
  reset();
  await budget.getState().fetchBudgetOverview(workspace, jan);
  const cached = budget.getState().overview;
  const originalFetch = fetchOverview;
  fetchOverview = async () => { throw new Error("offline"); };
  await finance.getState().addTransaction(expense("2026-01-10"));
  assert.equal(budget.getState().overview, cached);
  assert.equal(budget.getState().error, "offline");
  fetchOverview = originalFetch;
  await budget.getState().fetchBudgetOverview(workspace, jan);
  assert.equal(budget.getState().overview.amountSpent, 100);
  assert.equal(budget.getState().error, null);
});

test("cached overview remains visible while its replacement is loading", async () => {
  reset();
  await budget.getState().fetchBudgetOverview(workspace, jan);
  const cached = budget.getState().overview;
  let resolveRefresh;
  fetchOverview = () => new Promise((resolve) => { resolveRefresh = resolve; });
  const mutation = finance.getState().addTransaction(expense("2026-01-10"));
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(budget.getState().overview, cached);
  assert.equal(budget.getState().loading, false);
  resolveRefresh({ amountSpent: 100 });
  await mutation;
  assert.equal(budget.getState().overview.amountSpent, 100);
});

test("income changes do not invalidate budget data", async () => {
  reset();
  let calls = 0;
  fetchOverview = async () => { calls++; return { amountSpent: 0 }; };
  await budget.getState().fetchBudgetOverview(workspace, jan);
  await finance.getState().addTransaction({ ...expense("2026-01-10"), type: "income" });
  await budget.getState().fetchBudgetOverview(workspace, jan);
  assert.equal(calls, 1);
});

test("uncached previous expense conservatively invalidates workspace months", async () => {
  reset();
  const item = await finance.getState().addTransaction(expense("2026-01-10"));
  await budget.getState().fetchBudgetOverview(workspace, jan);
  await budget.getState().fetchBudgetOverview(workspace, feb);
  finance.setState({ transactions: [], transactionsByWorkspace: {} });
  await finance.getState().editTransaction(item.id, { date: "2026-02-10" });
  assert.equal(budget.getState().overview.amountSpent, 100);
  await budget.getState().fetchBudgetOverview(workspace, jan);
  assert.equal(budget.getState().overview.amountSpent, 0);
});

test("a refreshed inactive budget cannot replace the newly selected workspace", async () => {
  reset();
  await budget.getState().fetchBudgetOverview(workspace, jan);
  let resolveRefresh;
  fetchOverview = (id) => id === workspace
    ? new Promise((resolve) => { resolveRefresh = resolve; })
    : Promise.resolve({ amountSpent: 77 });
  const mutation = finance.getState().addTransaction(expense("2026-01-10"));
  await Promise.resolve();
  await Promise.resolve();
  await budget.getState().fetchBudgetOverview("workspace-b", jan);
  resolveRefresh({ amountSpent: 100 });
  await mutation;
  assert.equal(budget.getState().loadedWorkspaceId, "workspace-b");
  assert.equal(budget.getState().overview.amountSpent, 77);
  await budget.getState().fetchBudgetOverview(workspace, jan);
  assert.equal(budget.getState().overview.amountSpent, 100);
});
