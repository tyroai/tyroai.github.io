import {
  ACCOUNT_MAP,
  ACCOUNT_PREFIXES,
  ALL_ACCOUNT_PREFIXES,
  ALL_CATEGORY_KEYS,
  CATEGORIES,
  MAIN_ACCOUNTS,
  type ExpenseAccount,
} from "@/freight/lib/definitions/definitionsState";
import { isRestrictedCategory } from "@/freight/data/expenseCategoryLabels";

export type { ExpenseAccount };

export const EXPENSE_CATEGORIES: readonly string[] = CATEGORIES;

export const ALL_EXPENSE_CATEGORY_KEYS: readonly string[] = ALL_CATEGORY_KEYS;
export const ALL_EXPENSE_ACCOUNT_PREFIXES: readonly string[] = ALL_ACCOUNT_PREFIXES;

export const allCategoryCount = (seesPersonnel: boolean) =>
  ALL_CATEGORY_KEYS.filter((k) => seesPersonnel || !isRestrictedCategory(k)).length;

export const scopeCategoryKeys = (scope: "default" | "all" | "open"): readonly string[] =>
  scope === "default" ? CATEGORIES : ALL_CATEGORY_KEYS.filter((k) => scope === "all" || !isRestrictedCategory(k));

export const EXPENSE_ACCOUNTS: readonly ExpenseAccount[] = MAIN_ACCOUNTS;

export const EXPENSE_ACCOUNT_MAP: ReadonlyMap<string, ExpenseAccount> = ACCOUNT_MAP;

export const EXPENSE_ACCOUNT_PREFIXES: readonly string[] = ACCOUNT_PREFIXES;
