import {
  SUBSIDIARY_ACCOUNTS,
  SUBSIDIARY_CENTER,
  type ExpenseAccount,
} from "@/freight/lib/definitions/definitionsState";

export const SUBSIDIARY_COST_CENTER: Readonly<Record<string, string>> = SUBSIDIARY_CENTER;

export const SUBSIDIARY_EXPENSE_ACCOUNTS: readonly ExpenseAccount[] = SUBSIDIARY_ACCOUNTS;
