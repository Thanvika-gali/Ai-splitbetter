import type { User, Expense, Settlement } from '../types';

export interface UserBalance {
  user: User;
  paid: number;
  owed: number;
  net: number;
}

export interface SettlementPath {
  from: User;
  to: User;
  amount: number;
}

/**
 * Calculates the total paid, owed, and net balance for each group member,
 * taking into account all expenses, splits, and settlements.
 */
export function calculateBalances(
  members: User[],
  expenses: Expense[],
  settlements: Settlement[]
): Record<string, UserBalance> {
  const balances: Record<string, UserBalance> = {};

  // Initialize balances for all members
  members.forEach((member) => {
    balances[member.id] = {
      user: member,
      paid: 0,
      owed: 0,
      net: 0,
    };
  });

  // Calculate expenses paid and owed
  expenses.forEach((expense) => {
    const paidById = expense.paid_by;
    const amount = Number(expense.amount);

    if (balances[paidById]) {
      balances[paidById].paid += amount;
    }

    // Process splits
    expense.splits.forEach((split) => {
      const debtorId = split.user_id;
      const share = Number(split.share);

      if (balances[debtorId]) {
        balances[debtorId].owed += share;
      }
    });
  });

  // Apply settlements
  settlements.forEach((settlement) => {
    const payerId = settlement.payer_id;
    const payeeId = settlement.payee_id;
    const amount = Number(settlement.amount);

    if (balances[payerId]) {
      // Payer paid money, so their debt decreases (net goes up)
      balances[payerId].paid += amount;
    }

    if (balances[payeeId]) {
      // Payee received money, so their receivable decreases (net goes down)
      balances[payeeId].owed += amount;
    }
  });

  // Calculate net balances (Net = Paid - Owed)
  Object.keys(balances).forEach((userId) => {
    const b = balances[userId];
    b.net = Number((b.paid - b.owed).toFixed(2));
  });

  return balances;
}

/**
 * Minimizes transactions to settle all debts in the group using a greedy algorithm.
 */
export function getMinimisedSettlements(
  members: User[],
  expenses: Expense[],
  settlements: Settlement[]
): SettlementPath[] {
  const balances = calculateBalances(members, expenses, settlements);
  
  // Create lists of debtors (net < 0) and creditors (net > 0)
  const debtors = Object.values(balances)
    .filter((b) => b.net < -0.01)
    .map((b) => ({ user: b.user, amount: Math.abs(b.net) }));

  const creditors = Object.values(balances)
    .filter((b) => b.net > 0.01)
    .map((b) => ({ user: b.user, amount: b.net }));

  const paths: SettlementPath[] = [];

  // Sort by amount descending
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];

    if (debtor.amount < 0.01) {
      dIdx++;
      continue;
    }
    if (creditor.amount < 0.01) {
      cIdx++;
      continue;
    }

    const settleAmount = Number(Math.min(debtor.amount, creditor.amount).toFixed(2));

    paths.push({
      from: debtor.user,
      to: creditor.user,
      amount: settleAmount,
    });

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;

    if (debtor.amount < 0.01) {
      dIdx++;
    }
    if (creditor.amount < 0.01) {
      cIdx++;
    }
  }

  return paths;
}
