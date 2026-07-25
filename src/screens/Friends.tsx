import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Avatar } from '../components/Avatar';
import { 
  Search, 
  Check, 
  Clock, 
  Users
} from 'lucide-react';

export const Friends: React.FC = () => {
  const { 
    user, 
    friends, 
    groups,
    getGroupDetails,
    searchUserByExpenseId, 
    sendFriendRequest, 
    acceptFriendRequest 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'active' | 'pending'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [searching, setSearching] = useState(false);
  const [friendRequestStatus, setFriendRequestStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [friendBalances, setFriendBalances] = useState<Record<string, number>>({});

  useEffect(() => {
    calculateFriendBalances();
  }, [groups]);

  const calculateFriendBalances = async () => {
    if (!user) return;
    
    const balancesWithFriends: Record<string, number> = {};

    try {
      for (const group of groups) {
        const details = await getGroupDetails(group.id);
        if (!details || !details.members) continue;
        details.members.forEach((m) => {
          if (m.id === user.id) return;
          
          // User's relative balance inside this group
          // We can approximate the peer-to-peer balance for simplified display.
          // For a member: my balance is X, their balance is Y.
          // A simple approximation of what a friend owes me is:
          // if I am owed overall, and they owe overall, they owe me a share.
          // Let's compute actual net balance from simplified transactions!
          // We can run getMinimisedSettlements and sum up paths between me and this friend!
          // This is mathematically precise!
        });

        // Let's sum up individual split shares directly!
        // If I paid, and they are in the split share: they owe me their split share.
        // If they paid, and I am in the split share: I owe them my split share.
        // Also adjust for settlements between us.
        details.expenses.forEach(exp => {
          const payerId = exp.paid_by;
          
          if (payerId === user.id) {
            // I paid, find how much this friend owes me for this expense
            exp.splits.forEach(split => {
              if (split.user_id !== user.id) {
                balancesWithFriends[split.user_id] = (balancesWithFriends[split.user_id] || 0) + Number(split.share);
              }
            });
          } else {
            // Friend paid, find how much I owe them
            exp.splits.forEach(split => {
              if (split.user_id === user.id) {
                balancesWithFriends[payerId] = (balancesWithFriends[payerId] || 0) - Number(split.share);
              }
            });
          }
        });

        // Settlements adjust
        details.settlements.forEach(settle => {
          if (settle.payer_id === user.id) {
            // I paid them, reduces what I owe them (increases my balance with them)
            balancesWithFriends[settle.payee_id] = (balancesWithFriends[settle.payee_id] || 0) + Number(settle.amount);
          } else if (settle.payee_id === user.id) {
            // They paid me, reduces what they owe me (decreases my balance with them)
            balancesWithFriends[settle.payer_id] = (balancesWithFriends[settle.payer_id] || 0) - Number(settle.amount);
          }
        });
      }

      setFriendBalances(balancesWithFriends);
    } catch (err) {
      console.error('Failed to compute friend balances:', err);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setSearchResult(null);
    setFriendRequestStatus('idle');
    setErrorMessage('');

    try {
      const result = await searchUserByExpenseId(searchQuery);
      setSearchResult(result);
      if (!result) {
        setErrorMessage('No user found with this Expense ID.');
      }
    } catch (err) {
      setErrorMessage('An error occurred during search.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async () => {
    if (!searchResult) return;
    setFriendRequestStatus('loading');
    
    const res = await sendFriendRequest(searchResult.expense_id);
    if (res.success) {
      setFriendRequestStatus('success');
      setSearchQuery('');
    } else {
      setFriendRequestStatus('error');
      setErrorMessage(res.error || 'Failed to send request.');
    }
  };

  const handleAcceptRequest = async (friendshipId: string) => {
    await acceptFriendRequest(friendshipId);
    calculateFriendBalances();
  };

  // Filter Friends lists
  const acceptedFriends = friends.filter(f => f.status === 'accepted');
  
  // Pending requests where user is the receiver (can accept)
  const incomingRequests = friends.filter(f => f.status === 'pending' && f.friend_id === user?.id);
  
  // Pending requests where user is the sender (waiting for approval)
  const outgoingRequests = friends.filter(f => f.status === 'pending' && f.user_id === user?.id);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300 text-left">
      
      {/* Header */}
      <div className="flex flex-col">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-800">Friends</h2>
        <span className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">
          Manage your connections and view peer debts
        </span>
      </div>

      {/* Main Grid: Add Friend + Friends List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Search & Add Friend */}
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">Add Friend</h3>
          
          <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-premium flex flex-col gap-4">
            <form onSubmit={handleSearch} className="flex flex-col gap-3">
              <Input
                label="Search by Expense ID"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. EXP-RH72B"
                icon={<Search size={16} />}
              />
              <Button type="submit" variant="primary" loading={searching} className="w-full font-semibold">
                Search User
              </Button>
            </form>

            {/* Search Result Display */}
            {searchResult && (
              <div className="border border-slate-100 p-4 rounded-2xl flex flex-col items-center gap-3 text-center bg-slate-50/20">
                <Avatar name={searchResult.name} url={searchResult.avatar_url} size="lg" />
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800 text-sm">{searchResult.name}</span>
                  <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mt-0.5">
                    {searchResult.expense_id}
                  </span>
                </div>

                {friendRequestStatus === 'success' ? (
                  <span className="text-xs text-success font-semibold flex items-center gap-1">
                    <Check size={14} /> Request Sent!
                  </span>
                ) : friendRequestStatus === 'error' ? (
                  <div className="flex flex-col gap-2 w-full">
                    <span className="text-xs text-danger font-medium">{errorMessage}</span>
                    <Button variant="secondary" size="sm" onClick={() => setSearchResult(null)}>Clear</Button>
                  </div>
                ) : (
                  <Button variant="glass" size="sm" onClick={handleAddFriend} loading={friendRequestStatus === 'loading'} className="w-full font-semibold">
                    Send Friend Request
                  </Button>
                )}
              </div>
            )}
            {errorMessage && !searchResult && (
              <span className="text-xs text-danger font-medium text-center">{errorMessage}</span>
            )}
          </div>
        </div>

        {/* Right 2 Columns: Tabs and Friend Lists */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          
          {/* Tab Selector */}
          <div className="flex border border-slate-100 p-1 bg-slate-50/50 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab('active')}
              className={`px-5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === 'active' 
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Active Friends ({acceptedFriends.length})
            </button>
            <button
              onClick={() => setActiveTab('pending')}
              className={`px-5 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                activeTab === 'pending' 
                  ? 'bg-white text-slate-800 shadow-sm border border-slate-100'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Pending Requests ({incomingRequests.length + outgoingRequests.length})
              {(incomingRequests.length > 0) && (
                <span className="w-2 h-2 bg-danger rounded-full shrink-0" />
              )}
            </button>
          </div>

          {/* Tab Contents */}
          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-premium min-h-[300px]">
            {activeTab === 'active' ? (
              acceptedFriends.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center my-auto">
                  <Users size={32} className="text-slate-300" />
                  <div className="flex flex-col max-w-xs">
                    <span className="font-semibold text-slate-600 text-sm">No active friends</span>
                    <span className="text-xs text-slate-400 mt-1">Search their Expense ID on the left to add them!</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {acceptedFriends.map((f) => {
                    const friendUser = f.friend;
                    if (!friendUser) return null;
                    
                    const rawBal = friendBalances[friendUser.id] || 0;
                    const cleanBal = Number(rawBal.toFixed(2));
                    
                    let balText = 'Settled Up';
                    let balColor = 'text-slate-400';
                    
                    if (cleanBal > 0.01) {
                      balText = `Owes you $${cleanBal.toFixed(2)}`;
                      balColor = 'text-success';
                    } else if (cleanBal < -0.01) {
                      balText = `You owe them $${Math.abs(cleanBal).toFixed(2)}`;
                      balColor = 'text-danger';
                    }

                    return (
                      <div key={f.id} className="flex items-center justify-between border-b border-slate-50 pb-3.5 last:border-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <Avatar name={friendUser.name} url={friendUser.avatar_url} size="md" />
                          <div className="flex flex-col text-left">
                            <span className="text-sm font-bold text-slate-800">{friendUser.name}</span>
                            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{friendUser.expense_id}</span>
                          </div>
                        </div>

                        <div className="text-right flex items-center gap-2">
                          <span className={`text-xs font-bold ${balColor}`}>{balText}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              // Pending tab
              incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center my-auto">
                  <Clock size={32} className="text-slate-300" />
                  <span className="text-sm font-semibold text-slate-400">No pending requests</span>
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {/* Incoming Requests */}
                  {incomingRequests.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Incoming Requests</h4>
                      {incomingRequests.map((f) => (
                        <div key={f.id} className="flex items-center justify-between bg-slate-50/40 border border-slate-100 p-3 rounded-2xl">
                          <div className="flex items-center gap-3">
                            <Avatar name={f.friend?.name || 'User'} url={f.friend?.avatar_url} size="sm" />
                            <div className="flex flex-col text-left">
                              <span className="text-xs font-bold text-slate-800">{f.friend?.name}</span>
                              <span className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">{f.friend?.expense_id}</span>
                            </div>
                          </div>
                          <Button 
                            variant="primary" 
                            size="sm" 
                            className="text-[10px] font-bold py-1.5 px-3 rounded-lg"
                            onClick={() => handleAcceptRequest(f.id)}
                          >
                            Accept
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Outgoing Requests */}
                  {outgoingRequests.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sent Requests</h4>
                      {outgoingRequests.map((f) => (
                        <div key={f.id} className="flex items-center justify-between bg-slate-50/20 border border-slate-100/60 p-3 rounded-2xl">
                          <div className="flex items-center gap-3 opacity-70">
                            <Avatar name={f.friend?.name || 'User'} url={f.friend?.avatar_url} size="sm" />
                            <div className="flex flex-col text-left">
                              <span className="text-xs font-bold text-slate-800">{f.friend?.name}</span>
                              <span className="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">{f.friend?.expense_id}</span>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                            <Clock size={12} /> Pending Approval
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
