import { create } from "zustand";

import {
  createAccount,
  deleteAccount,
  getAccounts,
  updateAccount,
} from "@/services/account-service";

import {
  adjustAccountBalance as adjustAccountBalanceService,
  createTransaction,
  deleteTransaction,
  getTransactions,
  updateTransaction,
} from "@/services/transaction-service";

import {
  createTransfer,
  deleteTransfer,
  getTransfers,
} from "@/services/transfer-service";

import { normalizeBudgetMonth } from "@/lib/finance/budget";
import { useBudgetStore } from "@/stores/use-budget-store";

import type {
  createAccountInput,
  createTransactionInput,
  createTransferInput,
  createdTransferResult,
  financialAccount,
  financialTransfer,
  transaction,
  updateAccountInput,
  updateTransactionInput,
} from "@/types/finances";

const FINANCE_CACHE_TTL = 30_000;

type financeState = {
  accounts: financialAccount[];
  // `transactions` is the currently selected workspace's list.
  // `transactionsByWorkspace` keeps the other workspace lists cached.
  transactions: transaction[];
  transactionsByWorkspace: Record<string, transaction[]>;

  accountsLoading: boolean;
  accountsError: string | null;
  accountsLoadedWorkspaceIds: string[];
  accountsFetchedAt: Record<string, number>;

  transfers: financialTransfer[];
  transfersLoading: boolean;
  transfersError: string | null;
  transfersWorkspaceId: string | null;

  transactionsLoading: boolean;
  transactionsError: string | null;
  transactionsWorkspaceId: string | null;
  transactionsLoadedWorkspaceIds: string[];
  transactionsLoadingWorkspaceIds: string[];
  transactionsFetchedAt: Record<string, number>;

  fetchAccounts: (workspaceId: string, force?: boolean) => Promise<void>;
  addAccount: (input: createAccountInput) => Promise<financialAccount>;
  editAccount: (
    id: string,
    input: updateAccountInput,
  ) => Promise<financialAccount>;
  removeAccount: (id: string) => Promise<void>;

  fetchTransactions: (workspaceId: string, force?: boolean) => Promise<void>;
  addTransaction: (input: createTransactionInput) => Promise<transaction>;
  editTransaction: (
    id: string,
    input: updateTransactionInput,
  ) => Promise<transaction>;
  removeTransaction: (id: string) => Promise<void>;

  adjustAccountBalance: (
    accountId: string,
    targetBalanceMinor: number,
  ) => Promise<transaction | null>;

  fetchTransfers: (workspaceId: string) => Promise<void>;
  addTransfer: (input: createTransferInput) => Promise<createdTransferResult>;

  resetFinance: () => void;
};

// Keep one in-flight request per workspace. This prevents multiple screens
// from issuing the same request at the same time.
const accountRequests = new Map<string, Promise<void>>();
const transactionRequests = new Map<string, Promise<void>>();

let transferRequestId = 0;
let financeGeneration = 0;

// =====================================================
// BUDGET REFRESH
// =====================================================

async function refreshBudgetIfNeeded(
  workspaceId: string,
  affectedTransactions: (transaction | undefined)[],
) {
  const { loadedWorkspaceId, loadedBudgetMonth, fetchBudgetOverview } =
    useBudgetStore.getState();

  // Only refresh the budget currently loaded for this workspace.
  if (
    !loadedWorkspaceId ||
    !loadedBudgetMonth ||
    loadedWorkspaceId !== workspaceId
  ) {
    return;
  }

  // Only expenses in the currently loaded budget month matter.
  const shouldRefresh = affectedTransactions.some(
    (item) =>
      item?.type === "expense" &&
      item.date.slice(0, 7) === loadedBudgetMonth.slice(0, 7),
  );

  if (shouldRefresh) {
    await fetchBudgetOverview(workspaceId, loadedBudgetMonth);
  }
}

function isCacheFresh(fetchedAt: number | undefined) {
  return fetchedAt !== undefined && Date.now() - fetchedAt < FINANCE_CACHE_TTL;
}

async function invalidateExpenseBudgets(
  transaction: transaction,
  previous?: transaction,
  previousRequired = false,
) {
  const expenses = [previous, transaction].filter(
    (item): item is transaction => item?.type === "expense",
  );
  if (expenses.length === 0) return;

  const months = expenses
    .map((item) => normalizeBudgetMonth(item.date))
    .filter((month): month is string => month !== null);

  await useBudgetStore.getState().invalidateExpenseBudgets(
    transaction.workspaceId,
    (previousRequired && !previous) || months.length !== expenses.length
      ? null
      : months,
  );
}

export const useFinanceStore = create<financeState>((set, get) => ({
  accounts: [],
  transactions: [],
  transactionsByWorkspace: {},
  transfers: [],

  accountsLoading: false,
  accountsError: null,
  accountsLoadedWorkspaceIds: [],
  accountsFetchedAt: {},

  transfersLoading: false,
  transfersError: null,
  transfersWorkspaceId: null,

  transactionsLoading: false,
  transactionsError: null,
  transactionsWorkspaceId: null,
  transactionsLoadedWorkspaceIds: [],
  transactionsLoadingWorkspaceIds: [],
  transactionsFetchedAt: {},

  // =====================================================
  // ACCOUNTS
  // =====================================================

  fetchAccounts: async (workspaceId, force = false) => {
    if (!workspaceId) return;

    const existingRequest = accountRequests.get(workspaceId);
    if (existingRequest) return existingRequest;

    const state = get();
    const alreadyLoaded =
      state.accountsLoadedWorkspaceIds.includes(workspaceId);
    const cacheIsFresh = isCacheFresh(state.accountsFetchedAt[workspaceId]);

    if (!force && alreadyLoaded && cacheIsFresh) {
      return;
    }

    const requestGeneration = financeGeneration;

    set({
      accountsLoading: true,
      accountsError: null,
    });

    let request!: Promise<void>;
    request = (async () => {
      try {
        const accounts = await getAccounts(workspaceId);

        // Ignore results from requests started before a finance reset.
        if (requestGeneration !== financeGeneration) return;

        set((current) => ({
          // Keep cached accounts from other workspaces.
          accounts: [
            ...current.accounts.filter(
              (account) => account.workspaceId !== workspaceId,
            ),
            ...accounts,
          ],
          accountsLoadedWorkspaceIds:
            current.accountsLoadedWorkspaceIds.includes(workspaceId)
              ? current.accountsLoadedWorkspaceIds
              : [...current.accountsLoadedWorkspaceIds, workspaceId],
          accountsFetchedAt: {
            ...current.accountsFetchedAt,
            [workspaceId]: Date.now(),
          },
        }));
      } catch (error) {
        if (requestGeneration !== financeGeneration) return;

        console.error("Failed to fetch accounts:", error);
        set({
          accountsError:
            error instanceof Error ? error.message : "Failed to load accounts.",
        });
      } finally {
        if (
          requestGeneration === financeGeneration &&
          accountRequests.get(workspaceId) === request
        ) {
          accountRequests.delete(workspaceId);
          set({ accountsLoading: accountRequests.size > 0 });
        }
      }
    })();

    accountRequests.set(workspaceId, request);
    return request;
  },

  addAccount: async (input) => {
    const account = await createAccount(input);

    set((state) => ({
      accounts: [
        ...state.accounts.filter((item) => item.id !== account.id),
        account,
      ],
    }));

    return account;
  },

  editAccount: async (id, input) => {
    const account = await updateAccount(id, input);

    set((state) => ({
      accounts: state.accounts.map((item) => (item.id === id ? account : item)),
    }));

    return account;
  },

  removeAccount: async (id) => {
    const account = get().accounts.find((item) => item.id === id);

    const stateBeforeDelete = get();
    const allCachedTransactions = [
      ...stateBeforeDelete.transactions,
      ...Object.values(stateBeforeDelete.transactionsByWorkspace).flat(),
    ];
    const affectedTransactions = allCachedTransactions.filter(
      (item, index, items) =>
        items.findIndex((candidate) => candidate.id === item.id) === index &&
        (item.accountId === id || item.destinationAccountId === id) &&
        item.type === "expense",
    );

    await deleteAccount(id);

    set((state) => {
      const nextCache = Object.fromEntries(
        Object.entries(state.transactionsByWorkspace).map(
          ([workspaceId, items]) => [
            workspaceId,
            items.filter(
              (item) =>
                item.accountId !== id && item.destinationAccountId !== id,
            ),
          ],
        ),
      );

      return {
        accounts: state.accounts.filter((item) => item.id !== id),
        transactionsByWorkspace: nextCache,
        transactions:
          nextCache[state.transactionsWorkspaceId ?? ""] ??
          state.transactions.filter(
            (item) => item.accountId !== id && item.destinationAccountId !== id,
          ),
        transfers: state.transfers.filter(
          (item) => item.fromAccountId !== id && item.toAccountId !== id,
        ),
      };
    });

    if (account) {
      await refreshBudgetIfNeeded(account.workspaceId, affectedTransactions);
    }
  },

  // =====================================================
  // TRANSACTIONS
  // =====================================================

  fetchTransactions: async (workspaceId, force = false) => {
    if (!workspaceId) return;

    const state = get();
    const cachedTransactions = state.transactionsByWorkspace[workspaceId] ?? [];
    const existingRequest = transactionRequests.get(workspaceId);

    if (existingRequest) {
      set({
        transactions: cachedTransactions,
        transactionsWorkspaceId: workspaceId,
        transactionsLoading: true,
      });
      return existingRequest;
    }

    const alreadyLoaded =
      state.transactionsLoadedWorkspaceIds.includes(workspaceId);
    const cacheIsFresh = isCacheFresh(state.transactionsFetchedAt[workspaceId]);

    // Reuse a recently loaded workspace without another network request.
    if (!force && alreadyLoaded && cacheIsFresh) {
      set({
        transactions: cachedTransactions,
        transactionsWorkspaceId: workspaceId,
        transactionsLoading: false,
        transactionsError: null,
      });
      return;
    }

    const requestGeneration = financeGeneration;

    // Show cached data immediately while refreshing it in the background.
    set((current) => ({
      transactions: current.transactionsByWorkspace[workspaceId] ?? [],
      transactionsWorkspaceId: workspaceId,
      transactionsLoading: true,
      transactionsError: null,
      transactionsLoadingWorkspaceIds:
        current.transactionsLoadingWorkspaceIds.includes(workspaceId)
          ? current.transactionsLoadingWorkspaceIds
          : [...current.transactionsLoadingWorkspaceIds, workspaceId],
    }));

    let request!: Promise<void>;
    request = (async () => {
      try {
        const transactions = await getTransactions(workspaceId);

        if (requestGeneration !== financeGeneration) return;

        set((current) => ({
          transactionsByWorkspace: {
            ...current.transactionsByWorkspace,
            [workspaceId]: transactions,
          },
          // A request for an inactive workspace must not replace the visible list.
          transactions:
            current.transactionsWorkspaceId === workspaceId
              ? transactions
              : current.transactions,
          transactionsLoadedWorkspaceIds:
            current.transactionsLoadedWorkspaceIds.includes(workspaceId)
              ? current.transactionsLoadedWorkspaceIds
              : [...current.transactionsLoadedWorkspaceIds, workspaceId],
          transactionsFetchedAt: {
            ...current.transactionsFetchedAt,
            [workspaceId]: Date.now(),
          },
          transactionsError:
            current.transactionsWorkspaceId === workspaceId
              ? null
              : current.transactionsError,
        }));
      } catch (error) {
        if (requestGeneration !== financeGeneration) return;

        console.error("Failed to fetch transactions:", error);
        const message =
          error instanceof Error
            ? error.message
            : "Failed to load transactions.";

        set((current) =>
          current.transactionsWorkspaceId === workspaceId
            ? { transactionsError: message }
            : current,
        );
      } finally {
        if (
          requestGeneration === financeGeneration &&
          transactionRequests.get(workspaceId) === request
        ) {
          transactionRequests.delete(workspaceId);
          set((current) => {
            const loadingWorkspaceIds =
              current.transactionsLoadingWorkspaceIds.filter(
                (id) => id !== workspaceId,
              );

            return {
              transactionsLoadingWorkspaceIds: loadingWorkspaceIds,
              transactionsLoading: loadingWorkspaceIds.includes(
                current.transactionsWorkspaceId ?? "",
              ),
            };
          });
        }
      }
    })();

    transactionRequests.set(workspaceId, request);
    return request;
  },

  addTransaction: async (input) => {
    const transaction = await createTransaction(input);

    set((state) => {
      const workspaceTransactions =
        state.transactionsByWorkspace[transaction.workspaceId] ?? [];
      const updatedWorkspaceTransactions = [
        ...workspaceTransactions.filter((item) => item.id !== transaction.id),
        transaction,
      ];

      return {
        transactionsByWorkspace: {
          ...state.transactionsByWorkspace,
          [transaction.workspaceId]: updatedWorkspaceTransactions,
        },
        transactions:
          state.transactionsWorkspaceId === transaction.workspaceId
            ? updatedWorkspaceTransactions
            : state.transactions,
      };
    });

    await invalidateExpenseBudgets(transaction);

    return transaction;
  },

  editTransaction: async (id, input) => {
    const stateBeforeUpdate = get();
    const previousTransaction =
      stateBeforeUpdate.transactions.find((item) => item.id === id) ??
      Object.values(stateBeforeUpdate.transactionsByWorkspace)
        .flat()
        .find((item) => item.id === id);

    const transaction = await updateTransaction(id, input);

    set((state) => {
      const nextCache = { ...state.transactionsByWorkspace };

      // Remove the old record from any cached workspace before inserting the updated one.
      for (const [workspaceId, items] of Object.entries(nextCache)) {
        nextCache[workspaceId] = items.filter((item) => item.id !== id);
      }

      nextCache[transaction.workspaceId] = [
        ...(nextCache[transaction.workspaceId] ?? []),
        transaction,
      ];

      return {
        transactionsByWorkspace: nextCache,
        transactions:
          state.transactionsWorkspaceId === transaction.workspaceId
            ? nextCache[transaction.workspaceId]
            : state.transactionsWorkspaceId === previousTransaction?.workspaceId
              ? (nextCache[state.transactionsWorkspaceId] ?? [])
              : state.transactions,
      };
    });

    await invalidateExpenseBudgets(transaction, previousTransaction, true);

    return transaction;
  },

  removeTransaction: async (id) => {
    const currentState = get();
    const transaction =
      currentState.transactions.find((item) => item.id === id) ??
      Object.values(currentState.transactionsByWorkspace)
        .flat()
        .find((item) => item.id === id);

    if (!transaction) {
      throw new Error("Transaction not found.");
    }

    const isTransfer =
      transaction.type === "transfer_out" || transaction.type === "transfer_in";

    if (isTransfer) {
      if (!transaction.transferId) {
        throw new Error("Transfer information could not be found.");
      }

      // Delete the transfer and both linked transaction records.
      await deleteTransfer(transaction.transferId);

      set((state) => {
        const nextCache = Object.fromEntries(
          Object.entries(state.transactionsByWorkspace).map(
            ([workspaceId, items]) => [
              workspaceId,
              items.filter(
                (item) => item.transferId !== transaction.transferId,
              ),
            ],
          ),
        );

        return {
          transactionsByWorkspace: nextCache,
          transactions:
            nextCache[state.transactionsWorkspaceId ?? ""] ??
            state.transactions.filter(
              (item) => item.transferId !== transaction.transferId,
            ),
          transfers: state.transfers.filter(
            (item) => item.id !== transaction.transferId,
          ),
        };
      });

      return;
    }

    if (
      transaction.type !== "income" &&
      transaction.type !== "expense" &&
      transaction.type !== "balance_adjustment"
    ) {
      throw new Error("This transaction cannot be deleted.");
    }

    await deleteTransaction(id);

    set((state) => {
      const nextCache = { ...state.transactionsByWorkspace };

      for (const [workspaceId, items] of Object.entries(nextCache)) {
        nextCache[workspaceId] = items.filter((item) => item.id !== id);
      }

      return {
        transactionsByWorkspace: nextCache,
        transactions:
          nextCache[state.transactionsWorkspaceId ?? ""] ??
          state.transactions.filter((item) => item.id !== id),
      };
    });

    await invalidateExpenseBudgets(transaction);
  },

  adjustAccountBalance: async (accountId, targetBalanceMinor) => {
    const transaction = await adjustAccountBalanceService(
      accountId,
      targetBalanceMinor,
    );

    if (!transaction) {
      return null;
    }

    set((state) => {
      const workspaceTransactions =
        state.transactionsByWorkspace[transaction.workspaceId] ?? [];
      const updatedWorkspaceTransactions = [
        ...workspaceTransactions.filter((item) => item.id !== transaction.id),
        transaction,
      ];

      return {
        transactionsByWorkspace: {
          ...state.transactionsByWorkspace,
          [transaction.workspaceId]: updatedWorkspaceTransactions,
        },
        transactions:
          state.transactionsWorkspaceId === transaction.workspaceId
            ? updatedWorkspaceTransactions
            : state.transactions,
      };
    });

    return transaction;
  },

  // =====================================================
  // TRANSFERS
  // =====================================================

  fetchTransfers: async (workspaceId) => {
    const requestId = ++transferRequestId;

    set({
      transfers: [],
      transfersLoading: true,
      transfersError: null,
      transfersWorkspaceId: workspaceId,
    });

    try {
      const transfers = await getTransfers(workspaceId);

      if (requestId !== transferRequestId) return;

      set({ transfers });
    } catch (error) {
      if (requestId !== transferRequestId) return;

      console.error("Failed to fetch transfers:", error);
      set({
        transfersError:
          error instanceof Error ? error.message : "Failed to load transfers.",
      });
    } finally {
      if (requestId === transferRequestId) {
        set({ transfersLoading: false });
      }
    }
  },

  addTransfer: async (input) => {
    const result = await createTransfer(input);

    const state = get();
    const currentWorkspaceId = state.transactionsWorkspaceId;
    const currentTransfersWorkspaceId = state.transfersWorkspaceId;

    if (
      currentWorkspaceId &&
      currentWorkspaceId === currentTransfersWorkspaceId &&
      (currentWorkspaceId === input.fromWorkspaceId ||
        currentWorkspaceId === input.toWorkspaceId)
    ) {
      await Promise.all([
        get().fetchTransactions(currentWorkspaceId, true),
        get().fetchTransfers(currentWorkspaceId),
      ]);
    }

    return result;
  },

  // =====================================================
  // RESET
  // =====================================================

  resetFinance: () => {
    financeGeneration++;
    accountRequests.clear();
    transactionRequests.clear();
    transferRequestId++;

    set({
      accounts: [],
      transactions: [],
      transactionsByWorkspace: {},
      transfers: [],

      accountsLoading: false,
      accountsError: null,
      accountsLoadedWorkspaceIds: [],
      accountsFetchedAt: {},

      transfersLoading: false,
      transfersError: null,
      transfersWorkspaceId: null,

      transactionsLoading: false,
      transactionsError: null,
      transactionsWorkspaceId: null,
      transactionsLoadedWorkspaceIds: [],
      transactionsLoadingWorkspaceIds: [],
      transactionsFetchedAt: {},
    });
  },
}));
