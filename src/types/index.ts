export interface User {
  id: string;
  name: string;
  email: string;
  expense_id: string;
  avatar_url?: string;
  created_at?: string;
}

export interface Friendship {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted';
  created_at: string;
  friend?: User; // Joined user detail
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  created_by: string;
  created_at: string;
  members?: User[];
  total_expenses?: number;
  net_balance?: number; // User's personal net balance in this group
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  joined_at: string;
}

export type SplitMethod = 'equal' | 'percentage' | 'exact';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  paid_by: string; // User ID who paid
  group_id?: string; // Optional (if group expense)
  split_method: SplitMethod;
  receipt_url?: string;
  notes?: string;
  date: string;
  created_at: string;
  splits: ExpenseSplit[];
  payer_name?: string; // Resolved client-side
}

export interface ExpenseSplit {
  id?: string;
  expense_id?: string;
  user_id: string;
  share: number; // For equal: share value, percentage: percentage value, exact: exact value
  user_name?: string; // Resolved client-side
}

export type PaymentMethod = 'cash' | 'upi' | 'bank_transfer';

export interface Settlement {
  id: string;
  group_id?: string;
  payer_id: string; // Person who pays money
  payee_id: string; // Person who receives money
  amount: number;
  payment_method: PaymentMethod;
  notes?: string;
  date: string;
  created_at: string;
  payer_name?: string;
  payee_name?: string;
}

export interface Activity {
  id: string;
  user_id: string;
  group_id?: string;
  type: 'expense_added' | 'settlement_completed' | 'receipt_uploaded' | 'group_joined';
  entity_id: string;
  description: string;
  created_at: string;
}
