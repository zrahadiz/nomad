import { create } from "zustand";

import {
  createBudgetCategory as createBudgetCategoryService,
  createBudget as createBudgetService,
  deleteBudgetCategory as deleteBudgetCategoryService,
  deleteBudget as deleteBudgetService,
  getBudgetOverview,
  updateBudgetCategory as updateBudgetCategoryService,
  updateBudget as updateBudgetService,
} from "@/services/budget-service";

import type {
  budgetCategory,
  budgetOverview,
  createBudgetCategoryInput,
  createBudgetInput,
  monthlyBudget,
  updateBudgetCategoryInput,
  updateBudgetInput,
} from "@/types/budget";

// =====================================================
// CACHE CONFIGURATION
// =====================================================

const BUDGET_CACHE_TTL = 30_000;

type budgetCacheEntry = {
  overview: budgetOverview | null;
  fetchedAt: number;
  invalidated?: boolean;
};

const budgetCache = new Map<string, budgetCacheEntry>();
const budgetRequests = new Map<string, Promise<void>>();
const budgetCacheVersions = new Map<string, number>();

let budgetGeneration = 0;

function getBudgetCacheKey(workspaceId: string, budgetMonth: string): string {
  return `${workspaceId}:${budgetMonth}`;
}

function invalidateBudgetCache(
  workspaceId: string,
  budgetMonth: string,
  preserve = false,
): void {
  const key = getBudgetCacheKey(workspaceId, budgetMonth);

  const cached = budgetCache.get(key);
  if (preserve && cached) {
    budgetCache.set(key, { ...cached, invalidated: true });
  } else {
    budgetCache.delete(key);
  }
  budgetRequests.delete(key);

  budgetCacheVersions.set(key, (budgetCacheVersions.get(key) ?? 0) + 1);
}

// =====================================================
// STORE TYPES
// =====================================================

type budgetStore = {
  overview: budgetOverview | null;

  loading: boolean;
  error: string | null;

  loadedWorkspaceId: string | null;
  loadedBudgetMonth: string | null;

  fetchBudgetOverview: (
    workspaceId: string,
    budgetMonth: string,
    force?: boolean,
  ) => Promise<void>;
  invalidateExpenseBudgets: (
    workspaceId: string,
    budgetMonths: string[] | null,
  ) => Promise<void>;

  createBudget: (
    input: createBudgetInput,
    refreshOverview?: boolean,
  ) => Promise<monthlyBudget>;

  updateBudget: (budgetId: string, input: updateBudgetInput) => Promise<void>;

  deleteBudget: (budgetId: string, refreshOverview?: boolean) => Promise<void>;

  createBudgetCategory: (
    input: createBudgetCategoryInput,
    refreshOverview?: boolean,
  ) => Promise<budgetCategory>;

  updateBudgetCategory: (
    categoryBudgetId: string,
    input: updateBudgetCategoryInput,
  ) => Promise<void>;

  deleteBudgetCategory: (
    categoryBudgetId: string,
    refreshOverview?: boolean,
  ) => Promise<void>;

  resetBudget: () => void;
};

// =====================================================
// STORE
// =====================================================

export const useBudgetStore = create<budgetStore>((set, get) => {
  // ===================================================
  // FETCH HELPER
  // ===================================================

  const loadBudgetOverview = async (
    workspaceId: string,
    budgetMonth: string,
    force = false,
  ): Promise<void> => {
    const key = getBudgetCacheKey(workspaceId, budgetMonth);

    const cachedEntry = budgetCache.get(key);
    const existingRequest = budgetRequests.get(key);

    const isCurrentlySelected = () => {
      const state = get();

      return (
        state.loadedWorkspaceId === workspaceId &&
        state.loadedBudgetMonth === budgetMonth
      );
    };

    set({
      loadedWorkspaceId: workspaceId,
      loadedBudgetMonth: budgetMonth,
      overview: cachedEntry?.overview ?? null,
      error: null,
      loading: !cachedEntry,
    });

    if (
      !force &&
      cachedEntry &&
      !cachedEntry.invalidated &&
      Date.now() - cachedEntry.fetchedAt < BUDGET_CACHE_TTL
    ) {
      set({ loading: false });
      return;
    }

    if (existingRequest) {
      return existingRequest;
    }

    const generation = budgetGeneration;
    const cacheVersion = budgetCacheVersions.get(key) ?? 0;

    let request: Promise<void> | undefined;

    request = (async () => {
      try {
        const overview = await getBudgetOverview(workspaceId, budgetMonth);

        if (
          generation !== budgetGeneration ||
          cacheVersion !== (budgetCacheVersions.get(key) ?? 0)
        ) {
          return;
        }

        budgetCache.set(key, {
          overview,
          fetchedAt: Date.now(),
        });

        if (isCurrentlySelected()) {
          set({
            overview,
            loading: false,
            error: null,
          });
        }
      } catch (error) {
        if (
          generation !== budgetGeneration ||
          cacheVersion !== (budgetCacheVersions.get(key) ?? 0)
        ) {
          return;
        }

        if (isCurrentlySelected()) {
          set({
            loading: false,
            error:
              error instanceof Error ? error.message : "Failed to load budget.",
          });
        }
      } finally {
        if (request && budgetRequests.get(key) === request) {
          budgetRequests.delete(key);
        }

        if (
          generation === budgetGeneration &&
          isCurrentlySelected() &&
          !budgetRequests.has(key)
        ) {
          set({ loading: false });
        }
      }
    })();

    budgetRequests.set(key, request);

    return request;
  };

  // ===================================================
  // INVALIDATE CURRENTLY SELECTED BUDGET
  // ===================================================

  const invalidateLoadedBudget = (): {
    workspaceId: string | null;
    budgetMonth: string | null;
  } => {
    const { loadedWorkspaceId, loadedBudgetMonth } = get();

    if (loadedWorkspaceId && loadedBudgetMonth) {
      invalidateBudgetCache(loadedWorkspaceId, loadedBudgetMonth);
    }

    return { workspaceId: loadedWorkspaceId, budgetMonth: loadedBudgetMonth };
  };

  // ===================================================
  // REFRESH IF THE SAME BUDGET IS STILL SELECTED
  // ===================================================

  const refreshIfStillSelected = async (
    workspaceId: string | null,
    budgetMonth: string | null,
    shouldRefresh: boolean,
  ): Promise<void> => {
    if (!shouldRefresh || !workspaceId || !budgetMonth) return;

    const state = get();

    if (
      state.loadedWorkspaceId === workspaceId &&
      state.loadedBudgetMonth === budgetMonth
    ) {
      await loadBudgetOverview(workspaceId, budgetMonth, true);
    }
  };

  // ===================================================
  // STORE STATE AND ACTIONS
  // ===================================================

  return {
    overview: null,

    loading: false,
    error: null,

    loadedWorkspaceId: null,
    loadedBudgetMonth: null,

    // =================================================
    // FETCH BUDGET OVERVIEW
    // =================================================

    fetchBudgetOverview: async (workspaceId, budgetMonth, force = false) => {
      await loadBudgetOverview(workspaceId, budgetMonth, force);
    },

    invalidateExpenseBudgets: async (workspaceId, budgetMonths) => {
      const state = get();
      const prefix = `${workspaceId}:`;
      const months =
        budgetMonths === null
          ? [
              ...new Set([
                ...[...budgetCache.keys(), ...budgetRequests.keys()]
                  .filter((key) => key.startsWith(prefix))
                  .map((key) => key.slice(prefix.length)),
                ...(state.loadedWorkspaceId === workspaceId &&
                state.loadedBudgetMonth
                  ? [state.loadedBudgetMonth]
                  : []),
              ]),
            ]
          : [...new Set(budgetMonths)];

      for (const month of months) {
        invalidateBudgetCache(workspaceId, month, true);
      }

      if (
        state.loadedWorkspaceId === workspaceId &&
        state.loadedBudgetMonth &&
        months.includes(state.loadedBudgetMonth)
      ) {
        await loadBudgetOverview(workspaceId, state.loadedBudgetMonth, true);
      }
    },

    // =================================================
    // CREATE BUDGET
    // =================================================

    createBudget: async (input, refreshOverview = true) => {
      set({ error: null });

      try {
        const budget = await createBudgetService(input);

        // Invalidate the exact workspace and month being created.
        invalidateBudgetCache(input.workspaceId, input.budgetMonth);

        if (refreshOverview) {
          const state = get();

          if (
            state.loadedWorkspaceId === input.workspaceId &&
            state.loadedBudgetMonth === input.budgetMonth
          ) {
            await loadBudgetOverview(
              input.workspaceId,
              input.budgetMonth,
              true,
            );
          }
        }

        return budget;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to create budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // UPDATE BUDGET
    // =================================================

    updateBudget: async (budgetId, input) => {
      const { loadedWorkspaceId, loadedBudgetMonth } = get();

      set({ error: null });

      try {
        await updateBudgetService(budgetId, input);

        if (loadedWorkspaceId && loadedBudgetMonth) {
          invalidateBudgetCache(loadedWorkspaceId, loadedBudgetMonth);

          await refreshIfStillSelected(
            loadedWorkspaceId,
            loadedBudgetMonth,
            true,
          );
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to update budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // DELETE BUDGET
    // =================================================

    deleteBudget: async (budgetId, refreshOverview = true) => {
      set({ error: null });

      try {
        await deleteBudgetService(budgetId);

        const selected = invalidateLoadedBudget();

        await refreshIfStillSelected(
          selected.workspaceId,
          selected.budgetMonth,
          refreshOverview,
        );
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to delete budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // CREATE CATEGORY BUDGET
    // =================================================

    createBudgetCategory: async (input, refreshOverview = true) => {
      set({ error: null });

      try {
        const createdCategory = await createBudgetCategoryService(input);

        const selected = invalidateLoadedBudget();

        await refreshIfStillSelected(
          selected.workspaceId,
          selected.budgetMonth,
          refreshOverview,
        );

        return createdCategory;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to create category budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // UPDATE CATEGORY BUDGET
    // =================================================

    updateBudgetCategory: async (categoryBudgetId, input) => {
      const { loadedWorkspaceId, loadedBudgetMonth } = get();

      set({ error: null });

      try {
        await updateBudgetCategoryService(categoryBudgetId, input);

        if (loadedWorkspaceId && loadedBudgetMonth) {
          invalidateBudgetCache(loadedWorkspaceId, loadedBudgetMonth);

          await refreshIfStillSelected(
            loadedWorkspaceId,
            loadedBudgetMonth,
            true,
          );
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to update category budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // DELETE CATEGORY BUDGET
    // =================================================

    deleteBudgetCategory: async (categoryBudgetId, refreshOverview = true) => {
      set({ error: null });

      try {
        await deleteBudgetCategoryService(categoryBudgetId);

        const selected = invalidateLoadedBudget();

        await refreshIfStillSelected(
          selected.workspaceId,
          selected.budgetMonth,
          refreshOverview,
        );
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to delete category budget.";

        set({ error: message });
        throw error;
      }
    },

    // =================================================
    // RESET
    // =================================================

    resetBudget: () => {
      budgetGeneration++;

      budgetCache.clear();
      budgetRequests.clear();
      budgetCacheVersions.clear();

      set({
        overview: null,
        loading: false,
        error: null,
        loadedWorkspaceId: null,
        loadedBudgetMonth: null,
      });
    },
  };
});
