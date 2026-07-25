import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { Avatar } from '../components/Avatar';
import { ReceiptUpload } from '../components/ReceiptUpload';
import { getMinimisedSettlements, calculateBalances } from '../lib/balance';
import { 
  Plus, 
  ArrowLeft, 
  Edit3, 
  FileText, 
  File,
  Eye,
  Info
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface GroupDetailsProps {
  groupId: string;
  onBack: () => void;
}

export const GroupDetails: React.FC<GroupDetailsProps> = ({ groupId, onBack }) => {
  const { 
    user, 
    getGroupDetails, 
    updateGroup, 
    addMemberToGroup, 
    addExpense, 
    uploadReceipt, 
    addSettlement 
  } = useApp();

  const [loading, setLoading] = useState(true);
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  
  // Modals state
  const [isOpenEditGroup, setIsOpenEditGroup] = useState(false);
  const [isOpenAddExpense, setIsOpenAddExpense] = useState(false);
  const [isOpenSettle, setIsOpenSettle] = useState(false);
  const [isOpenExpenseDetail, setIsOpenExpenseDetail] = useState(false);
  
  // Edit group form
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [addMemberExpenseId, setAddMemberExpenseId] = useState('');
  const [updatingGroup, setUpdatingGroup] = useState(false);
  const [editError, setEditError] = useState('');

  // Add expense form
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState('');
  const [expSplitMethod, setExpSplitMethod] = useState<'equal' | 'percentage' | 'exact'>('equal');
  const [expNotes, setExpNotes] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [expReceipt, setExpReceipt] = useState<File | null>(null);
  const [splitInclusions, setSplitInclusions] = useState<Record<string, boolean>>({}); // UserID -> In/Out
  const [splitShares, setSplitShares] = useState<Record<string, string>>({}); // UserID -> percentage/amount string
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseError, setExpenseError] = useState('');

  // Settle up form
  const [settlePayer, setSettlePayer] = useState('');
  const [settlePayee, setSettlePayee] = useState('');
  const [settleAmount, setSettleAmount] = useState('');
  const [settleMethod, setSettleMethod] = useState<'cash' | 'upi' | 'bank_transfer'>('cash');
  const [settleNotes, setSettleNotes] = useState('');
  const [savingSettlement, setSavingSettlement] = useState(false);
  const [settleError, setSettleError] = useState('');

  // Selected Expense Detail
  const [selectedExpense, setSelectedExpense] = useState<any>(null);

  useEffect(() => {
    loadGroupData();
  }, [groupId]);

  const loadGroupData = async () => {
    setLoading(true);
    const data = await getGroupDetails(groupId);
    if (data.group) {
      setGroup(data.group);
      setMembers(data.members);
      setExpenses(data.expenses);
      setSettlements(data.settlements);
      setEditName(data.group.name);
      setEditDesc(data.group.description || '');
      
      // Initialize splits in form
      const inclusions: Record<string, boolean> = {};
      const shares: Record<string, string> = {};
      data.members.forEach((m) => {
        inclusions[m.id] = true;
        shares[m.id] = '';
      });
      setSplitInclusions(inclusions);
      setSplitShares(shares);
      
      if (user) {
        setExpPaidBy(user.id);
      }
    }
    setLoading(false);
  };

  const handleEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setUpdatingGroup(true);
    try {
      const res = await updateGroup(groupId, editName, editDesc);
      if (res.success) {
        setIsOpenEditGroup(false);
        loadGroupData();
      } else {
        setEditError(res.error || 'Failed to update group.');
      }
    } catch (err) {
      setEditError('An error occurred.');
    } finally {
      setUpdatingGroup(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    if (!addMemberExpenseId.trim()) return;

    setUpdatingGroup(true);
    try {
      const res = await addMemberToGroup(groupId, addMemberExpenseId);
      if (res.success) {
        setAddMemberExpenseId('');
        loadGroupData();
      } else {
        setEditError(res.error || 'Failed to add member.');
      }
    } catch (err) {
      setEditError('An error occurred.');
    } finally {
      setUpdatingGroup(false);
    }
  };

  const handleSplitMethodChange = (method: 'equal' | 'percentage' | 'exact') => {
    setExpSplitMethod(method);
    const updatedShares: Record<string, string> = {};
    members.forEach(m => {
      updatedShares[m.id] = '';
    });
    setSplitShares(updatedShares);
  };

  const validateExpenseSplits = (): { valid: boolean; splits?: any[]; error?: string } => {
    const amountNum = Number(expAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      return { valid: false, error: 'Please enter a valid expense amount.' };
    }

    const activeMembers = members.filter(m => splitInclusions[m.id]);
    if (activeMembers.length === 0) {
      return { valid: false, error: 'Select at least one member to split with.' };
    }

    const splits: any[] = [];

    if (expSplitMethod === 'equal') {
      const shareVal = Number((amountNum / activeMembers.length).toFixed(2));
      let sum = 0;
      
      activeMembers.forEach((m, idx) => {
        // Adjust final member share to account for rounding differences
        const finalShare = idx === activeMembers.length - 1 ? Number((amountNum - sum).toFixed(2)) : shareVal;
        sum += finalShare;
        splits.push({ user_id: m.id, share: finalShare });
      });
    } else if (expSplitMethod === 'percentage') {
      let totalPct = 0;
      activeMembers.forEach((m) => {
        const pct = Number(splitShares[m.id] || 0);
        totalPct += pct;
      });

      if (Math.abs(totalPct - 100) > 0.01) {
        return { valid: false, error: `Percentages must add up to 100%. Current sum: ${totalPct}%` };
      }

      activeMembers.forEach((m) => {
        const pct = Number(splitShares[m.id] || 0);
        const shareVal = Number((amountNum * (pct / 100)).toFixed(2));
        splits.push({ user_id: m.id, share: shareVal });
      });
    } else if (expSplitMethod === 'exact') {
      let totalAmt = 0;
      activeMembers.forEach((m) => {
        const amt = Number(splitShares[m.id] || 0);
        totalAmt += amt;
        splits.push({ user_id: m.id, share: amt });
      });

      if (Math.abs(totalAmt - amountNum) > 0.01) {
        return { valid: false, error: `Exact amounts must equal the total expense ($${amountNum}). Current sum: $${totalAmt}` };
      }
    }

    return { valid: true, splits };
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError('');

    if (!expTitle.trim()) {
      setExpenseError('Please enter a title.');
      return;
    }

    const validation = validateExpenseSplits();
    if (!validation.valid) {
      setExpenseError(validation.error || 'Split validation failed.');
      return;
    }

    setSavingExpense(true);
    try {
      const res = await addExpense({
        title: expTitle,
        amount: Number(expAmount),
        paid_by: expPaidBy,
        group_id: groupId,
        split_method: expSplitMethod,
        notes: expNotes,
        date: expDate,
        splits: validation.splits || [],
      });

      if (res.success && res.data) {
        // Upload receipt if attached
        if (expReceipt) {
          await uploadReceipt(res.data.id, expReceipt);
        }

        // Celebrate receipt addition
        confetti({
          particleCount: 80,
          spread: 50,
          origin: { y: 0.8 }
        });

        setIsOpenAddExpense(false);
        // Reset form
        setExpTitle('');
        setExpAmount('');
        setExpNotes('');
        setExpReceipt(null);
        loadGroupData();
      } else {
        setExpenseError(res.error || 'Failed to save expense.');
      }
    } catch (err) {
      setExpenseError('An unexpected error occurred.');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleOpenSettleModal = (fromId: string, toId: string, amount: number) => {
    setSettlePayer(fromId);
    setSettlePayee(toId);
    setSettleAmount(amount.toString());
    setSettleNotes(`Settle up inside ${group?.name || 'group'}`);
    setSettleError('');
    setIsOpenSettle(true);
  };

  const handleAddSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettleError('');

    const amtNum = Number(settleAmount);
    if (isNaN(amtNum) || amtNum <= 0) {
      setSettleError('Please enter a valid amount.');
      return;
    }
    if (settlePayer === settlePayee) {
      setSettleError('Payer and Payee cannot be the same.');
      return;
    }

    setSavingSettlement(true);
    try {
      const res = await addSettlement({
        group_id: groupId,
        payer_id: settlePayer,
        payee_id: settlePayee,
        amount: amtNum,
        payment_method: settleMethod,
        notes: settleNotes,
        date: new Date().toISOString().split('T')[0],
      });

      if (res.success) {
        confetti({
          particleCount: 150,
          spread: 80,
          colors: ['#10B981', '#2563EB'],
          origin: { y: 0.7 }
        });
        setIsOpenSettle(false);
        loadGroupData();
      } else {
        setSettleError(res.error || 'Failed to save settlement.');
      }
    } catch (err) {
      setSettleError('An unexpected error occurred.');
    } finally {
      setSavingSettlement(false);
    }
  };

  const handleOpenExpenseDetails = (expense: any) => {
    setSelectedExpense(expense);
    setIsOpenExpenseDetail(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <svg className="animate-spin h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-sm text-slate-400">Loading group details...</span>
      </div>
    );
  }

  // Calculate Net Balances
  const balances = calculateBalances(members, expenses, settlements);
  
  // Calculate Minimized Settlement Paths
  const simplifiedSettlements = getMinimisedSettlements(members, expenses, settlements);

  // Group creator auth check
  const isCreator = user && group && group.created_by === user.id;

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300 text-left">
      
      {/* Back to list trigger */}
      <button 
        onClick={onBack} 
        className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider w-fit"
      >
        <ArrowLeft size={14} /> Back to Groups
      </button>

      {/* Header Area */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div className="flex flex-col">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 m-0">
            {group?.name}
          </h1>
          {group?.description && (
            <p className="text-sm text-slate-400 mt-1">{group.description}</p>
          )}
        </div>
        
        <div className="flex gap-2">
          {isCreator && (
            <Button variant="secondary" size="md" className="font-semibold text-xs py-2.5" onClick={() => setIsOpenEditGroup(true)}>
              <Edit3 size={14} className="mr-1.5" /> Edit Group
            </Button>
          )}
          <Button variant="primary" size="md" className="font-semibold text-xs py-2.5" onClick={() => setIsOpenAddExpense(true)}>
            <Plus size={14} className="mr-1.5" /> Add Expense
          </Button>
          <Button variant="glass" size="md" className="font-semibold text-xs py-2.5" onClick={() => handleOpenSettleModal(user?.id || '', '', 0)}>
            Settle Up
          </Button>
        </div>
      </div>

      {/* Details Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Expenses & Settlements List */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Section: Simplified Debts (Greedy minimizing results) */}
          {simplifiedSettlements.length > 0 && (
            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 shadow-premium">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Info size={14} className="text-primary" /> Simplified Debts (Settle Path)
              </h3>
              <div className="flex flex-col gap-2.5">
                {simplifiedSettlements.map((path, idx) => {
                  const isMePayer = user && path.from.id === user.id;
                  const isMePayee = user && path.to.id === user.id;
                  
                  return (
                    <div key={idx} className="bg-white border border-slate-100 p-3.5 rounded-xl flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={path.from.name} url={path.from.avatar_url} size="sm" />
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                          <span className={isMePayer ? 'text-primary font-bold' : ''}>{path.from.name}</span>
                          <span className="text-slate-400 font-normal">owes</span>
                          <span className={isMePayee ? 'text-success font-bold' : ''}>{path.to.name}</span>
                        </div>
                        <Avatar name={path.to.name} url={path.to.avatar_url} size="sm" />
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800">${path.amount.toFixed(2)}</span>
                        {user && (path.from.id === user.id || path.to.id === user.id) && (
                          <Button 
                            variant="glass" 
                            size="sm" 
                            className="text-[10px] font-bold py-1 px-2.5 rounded-lg"
                            onClick={() => handleOpenSettleModal(path.from.id, path.to.id, path.amount)}
                          >
                            Pay
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section: Expenses List */}
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-slate-800 tracking-tight">Expenses</h3>
            
            {expenses.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center flex flex-col items-center gap-3 shadow-premium">
                <FileText size={28} className="text-slate-300" />
                <span className="font-semibold text-slate-500 text-sm">No expenses logged yet</span>
                <Button variant="secondary" size="sm" className="font-semibold" onClick={() => setIsOpenAddExpense(true)}>
                  Add Expense
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {expenses.map((expense) => {
                  const myShare = expense.splits.find((s: any) => s.user_id === user?.id)?.share || 0;
                  const isPayer = expense.paid_by === user?.id;
                  
                  let balanceText = '';
                  let balanceColor = 'text-slate-500';
                  
                  if (isPayer) {
                    const totalOwedToMe = expense.amount - myShare;
                    balanceText = totalOwedToMe > 0 ? `You lent $${totalOwedToMe.toFixed(2)}` : 'You paid';
                    balanceColor = 'text-success';
                  } else {
                    balanceText = myShare > 0 ? `You borrowed $${myShare.toFixed(2)}` : 'Not involved';
                    balanceColor = myShare > 0 ? 'text-danger' : 'text-slate-400';
                  }

                  return (
                    <div
                      key={expense.id}
                      onClick={() => handleOpenExpenseDetails(expense)}
                      className="bg-white border border-slate-100 hover:border-slate-200/80 p-4 rounded-2xl flex items-center justify-between gap-4 cursor-pointer hover:-translate-y-0.5 transition-all duration-200 shadow-premium"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Receipt indicator or placeholder */}
                        <div className={`p-2.5 rounded-xl shrink-0 ${expense.receipt_url ? 'bg-violet-50 text-violet-500' : 'bg-slate-50 text-slate-400'}`}>
                          <FileText size={18} />
                        </div>
                        <div className="min-w-0 flex flex-col">
                          <span className="font-bold text-slate-800 text-sm truncate">{expense.title}</span>
                          <span className="text-[10px] font-semibold text-slate-400 mt-1 flex items-center gap-2.5 uppercase tracking-wide">
                            <span>Paid by {expense.payer_name}</span>
                            <span className="w-1 h-1 bg-slate-200 rounded-full" />
                            <span>{expense.date}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right flex flex-col">
                          <span className="font-bold text-slate-800 text-sm">${expense.amount.toFixed(2)}</span>
                          <span className={`text-[10px] font-semibold mt-1 uppercase tracking-wide ${balanceColor}`}>
                            {balanceText}
                          </span>
                        </div>
                        <Eye size={16} className="text-slate-300 hover:text-slate-500 transition-colors" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section: Settlements List */}
          {settlements.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-slate-800 tracking-tight">Recent Settlements</h3>
              <div className="flex flex-col gap-2.5 bg-white border border-slate-100 p-4 rounded-2xl shadow-premium">
                {settlements.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 text-xs py-2 border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={s.payer_name || 'User'} size="xs" />
                      <span className="font-semibold text-slate-700">{s.payer_name}</span>
                      <span className="text-slate-400">paid</span>
                      <span className="font-semibold text-slate-700">{s.payee_name}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                        {s.payment_method === 'cash' ? 'Cash' : s.payment_method === 'upi' ? 'UPI' : 'Bank'}
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="font-bold text-emerald-600">+${s.amount.toFixed(2)}</span>
                      <span className="text-[9px] text-slate-400 font-semibold">{s.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Group Members Detail */}
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">Group Balances</h3>
          
          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-premium flex flex-col gap-4">
            {members.map((member) => {
              const myBal = balances[member.id]?.net || 0;
              const isOwed = myBal >= 0;
              
              return (
                <div key={member.id} className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <Avatar name={member.name} url={member.avatar_url} size="md" />
                    <div className="flex flex-col text-left">
                      <span className="text-sm font-bold text-slate-800">{member.name}</span>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{member.expense_id}</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {myBal === 0 ? (
                      <span className="text-xs text-slate-400 font-medium">Settled Up</span>
                    ) : (
                      <span className={`text-xs font-bold ${isOwed ? 'text-success' : 'text-danger'}`}>
                        {isOwed ? 'Gets back' : 'Owes'} ${Math.abs(myBal).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Edit Group Modal */}
      <Modal isOpen={isOpenEditGroup} onClose={() => setIsOpenEditGroup(false)} title="Edit Group Config">
        <div className="flex flex-col gap-5">
          {editError && (
            <div className="p-3 bg-red-50 text-danger text-xs font-semibold rounded-xl border border-red-100">
              {editError}
            </div>
          )}

          <form onSubmit={handleEditGroup} className="flex flex-col gap-4">
            <Input
              label="Group Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Input
              label="Description"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
            <Button type="submit" variant="primary" loading={updatingGroup} className="font-semibold">
              Save Group Info
            </Button>
          </form>

          {/* Add member inside Edit Mode */}
          <form onSubmit={handleAddMember} className="border-t border-slate-100 pt-5 flex flex-col gap-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Add Member by Expense ID</h4>
            <div className="flex gap-2">
              <Input
                value={addMemberExpenseId}
                onChange={(e) => setAddMemberExpenseId(e.target.value)}
                placeholder="e.g. EXP-RH72B"
              />
              <Button type="submit" variant="secondary" loading={updatingGroup} className="shrink-0">
                Add
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Add Expense Modal */}
      <Modal isOpen={isOpenAddExpense} onClose={() => setIsOpenAddExpense(false)} title="Add Expense">
        <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
          {expenseError && (
            <div className="p-3 bg-red-50 text-danger text-xs font-semibold rounded-xl border border-red-100">
              {expenseError}
            </div>
          )}

          <Input
            label="Expense Name"
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="e.g. Flight Tickets, Dinner"
            required
            disabled={savingExpense}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Total Amount ($)"
              type="number"
              step="0.01"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="0.00"
              required
              disabled={savingExpense}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Paid By</label>
              <select
                value={expPaidBy}
                onChange={(e) => setExpPaidBy(e.target.value)}
                className="w-full rounded-xl border border-customBorder bg-white px-3 py-2.5 text-sm text-customText shadow-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                disabled={savingExpense}
              >
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Date"
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              required
              disabled={savingExpense}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Split Method</label>
              <select
                value={expSplitMethod}
                onChange={(e) => handleSplitMethodChange(e.target.value as any)}
                className="w-full rounded-xl border border-customBorder bg-white px-3 py-2.5 text-sm text-customText shadow-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                disabled={savingExpense}
              >
                <option value="equal">Split Equally</option>
                <option value="percentage">By Percentages</option>
                <option value="exact">By Exact Amounts</option>
              </select>
            </div>
          </div>

          {/* Members Split Details */}
          <div className="flex flex-col gap-2.5 border border-slate-100 p-4 rounded-xl bg-slate-50/20">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Split Split-up</span>
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
              {members.map((member) => {
                const isInvolved = splitInclusions[member.id] !== false;
                
                return (
                  <div key={member.id} className="flex items-center justify-between gap-4 p-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isInvolved}
                        onChange={(e) => setSplitInclusions({ ...splitInclusions, [member.id]: e.target.checked })}
                        className="rounded text-primary h-4 w-4"
                        disabled={savingExpense}
                      />
                      <Avatar name={member.name} size="xs" />
                      <span className="text-xs font-semibold text-slate-700">{member.name}</span>
                    </div>

                    {isInvolved && expSplitMethod !== 'equal' && (
                      <div className="w-24 relative flex items-center">
                        <input
                          type="number"
                          step="any"
                          value={splitShares[member.id] || ''}
                          onChange={(e) => setSplitShares({ ...splitShares, [member.id]: e.target.value })}
                          placeholder={expSplitMethod === 'percentage' ? '%' : '$'}
                          className="w-full text-right pr-6 pl-2 py-1 border border-customBorder rounded-lg text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          required
                          disabled={savingExpense}
                        />
                        <span className="absolute right-2 text-[10px] text-slate-400 font-bold">
                          {expSplitMethod === 'percentage' ? '%' : '$'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <Input
            label="Notes"
            value={expNotes}
            onChange={(e) => setExpNotes(e.target.value)}
            placeholder="Add detail notes (optional)"
            disabled={savingExpense}
          />

          <ReceiptUpload
            onFileSelect={(file) => setExpReceipt(file)}
            selectedFile={expReceipt}
            onClear={() => setExpReceipt(null)}
            loading={savingExpense}
          />

          <Button type="submit" variant="primary" loading={savingExpense} className="w-full font-semibold py-3 mt-2">
            Save Expense
          </Button>
        </form>
      </Modal>

      {/* Settle Up Modal */}
      <Modal isOpen={isOpenSettle} onClose={() => setIsOpenSettle(false)} title="Log Settlement">
        <form onSubmit={handleAddSettlement} className="flex flex-col gap-4">
          {settleError && (
            <div className="p-3 bg-red-50 text-danger text-xs font-semibold rounded-xl border border-red-100">
              {settleError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">From (Payer)</label>
              <select
                value={settlePayer}
                onChange={(e) => setSettlePayer(e.target.value)}
                className="w-full rounded-xl border border-customBorder bg-white px-3 py-2.5 text-sm text-customText shadow-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                required
                disabled={savingSettlement}
              >
                <option value="">Select Payer</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">To (Payee)</label>
              <select
                value={settlePayee}
                onChange={(e) => setSettlePayee(e.target.value)}
                className="w-full rounded-xl border border-customBorder bg-white px-3 py-2.5 text-sm text-customText shadow-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                required
                disabled={savingSettlement}
              >
                <option value="">Select Payee</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Settling Amount ($)"
              type="number"
              step="0.01"
              value={settleAmount}
              onChange={(e) => setSettleAmount(e.target.value)}
              placeholder="0.00"
              required
              disabled={savingSettlement}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Payment Method</label>
              <select
                value={settleMethod}
                onChange={(e) => setSettleMethod(e.target.value as any)}
                className="w-full rounded-xl border border-customBorder bg-white px-3 py-2.5 text-sm text-customText shadow-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                disabled={savingSettlement}
              >
                <option value="cash">Cash Payment</option>
                <option value="upi">UPI Transfer</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <Input
            label="Notes"
            value={settleNotes}
            onChange={(e) => setSettleNotes(e.target.value)}
            placeholder="Description or transaction reference"
            disabled={savingSettlement}
          />

          <Button type="submit" variant="primary" loading={savingSettlement} className="w-full font-semibold py-3 mt-2">
            Confirm Settlement
          </Button>
        </form>
      </Modal>

      {/* Expense Detail view modal */}
      <Modal isOpen={isOpenExpenseDetail} onClose={() => setIsOpenExpenseDetail(false)} title="Expense Detailed View">
        {selectedExpense && (
          <div className="flex flex-col gap-5">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-50 text-blue-500 rounded-2xl">
                <FileText size={28} />
              </div>
              <div className="flex flex-col text-left">
                <h4 className="font-extrabold text-slate-800 text-lg leading-tight">{selectedExpense.title}</h4>
                <span className="text-xl font-semibold text-slate-900 mt-1">${selectedExpense.amount.toFixed(2)}</span>
                <span className="text-xs text-slate-400 font-semibold uppercase mt-1 tracking-wider">
                  Paid by {selectedExpense.payer_name} on {selectedExpense.date}
                </span>
              </div>
            </div>

            {selectedExpense.notes && (
              <div className="flex flex-col gap-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Notes</span>
                <p className="text-xs font-medium text-slate-600">{selectedExpense.notes}</p>
              </div>
            )}

            {/* Split breakdown */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Splitting Breakdown</span>
              <div className="flex flex-col gap-2.5 bg-slate-50/20 border border-slate-100 p-4 rounded-xl">
                {selectedExpense.splits.map((s: any) => (
                  <div key={s.user_id} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Avatar name={s.user_name || 'User'} size="xs" />
                      <span className="font-semibold text-slate-700">{s.user_name}</span>
                    </div>
                    <span className="font-bold text-slate-800">${s.share.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Receipt Preview */}
            {selectedExpense.receipt_url && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Receipt File</span>
                <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm bg-slate-100">
                  {selectedExpense.receipt_url.startsWith('data:application/pdf') || selectedExpense.receipt_url.includes('.pdf') ? (
                    <div className="p-8 text-center flex flex-col items-center justify-center gap-2 bg-white">
                      <File size={32} className="text-red-500" />
                      <span className="text-xs font-bold text-slate-700">Receipt PDF Document</span>
                      <a
                        href={selectedExpense.receipt_url}
                        download={`receipt-${selectedExpense.title}.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-primary hover:underline mt-1 block"
                      >
                        Open / Download PDF
                      </a>
                    </div>
                  ) : (
                    <img
                      src={selectedExpense.receipt_url}
                      alt={`Receipt for ${selectedExpense.title}`}
                      className="w-full max-h-60 object-contain mx-auto bg-white"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

    </div>
  );
};
