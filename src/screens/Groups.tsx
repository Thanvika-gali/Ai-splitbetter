import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { 
  Plus, 
  Layers, 
  TrendingUp, 
  TrendingDown, 
  X
} from 'lucide-react';

interface GroupsProps {
  setCurrentScreen: (screen: string) => void;
  setSelectedGroupId: (id: string | null) => void;
}

export const Groups: React.FC<GroupsProps> = ({ setCurrentScreen, setSelectedGroupId }) => {
  const { groups, friends, createGroup, searchUserByExpenseId } = useApp();
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  
  // Member additions
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]); // User IDs of friends
  const [customExpenseId, setCustomExpenseId] = useState('');
  const [customMembers, setCustomMembers] = useState<any[]>([]); // Temp users searched & added
  const [searchingUser, setSearchingUser] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const handleOpenModal = () => {
    setGroupName('');
    setGroupDesc('');
    setSelectedFriends([]);
    setCustomMembers([]);
    setCustomExpenseId('');
    setSearchError('');
    setFormError('');
    setIsOpenModal(true);
  };

  const handleCustomSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    if (!customExpenseId.trim()) return;

    setSearchingUser(true);
    try {
      const foundUser = await searchUserByExpenseId(customExpenseId);
      if (foundUser) {
        // Check duplicate in friends
        const isFriend = friends.some(f => f.friend?.id === foundUser.id);
        const isCustomDup = customMembers.some(m => m.id === foundUser.id);
        
        if (isCustomDup || isFriend) {
          setSearchError('User is already added to the list.');
        } else {
          setCustomMembers([...customMembers, foundUser]);
          setCustomExpenseId('');
        }
      } else {
        setSearchError('User with this Expense ID not found.');
      }
    } catch (err) {
      setSearchError('Failed to search user.');
    } finally {
      setSearchingUser(false);
    }
  };

  const removeCustomMember = (id: string) => {
    setCustomMembers(customMembers.filter(m => m.id !== id));
  };

  const handleToggleFriend = (friendId: string) => {
    if (selectedFriends.includes(friendId)) {
      setSelectedFriends(selectedFriends.filter(id => id !== friendId));
    } else {
      setSelectedFriends([...selectedFriends, friendId]);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!groupName.trim()) {
      setFormError('Please enter a group name.');
      return;
    }

    setCreating(true);
    try {
      // Resolve member Expense IDs
      const expenseIdsToJoin: string[] = [];
      
      // 1. Get Expense IDs for selected friends
      friends.forEach(f => {
        if (f.friend && selectedFriends.includes(f.friend.id)) {
          expenseIdsToJoin.push(f.friend.expense_id);
        }
      });

      // 2. Get Expense IDs for custom users added
      customMembers.forEach(m => {
        expenseIdsToJoin.push(m.expense_id);
      });

      const res = await createGroup(groupName, groupDesc, expenseIdsToJoin);
      if (res.success && res.data) {
        setIsOpenModal(false);
        setSelectedGroupId(res.data.id);
        setCurrentScreen('group_details');
      } else {
        setFormError(res.error || 'Failed to create group.');
      }
    } catch (err) {
      setFormError('An error occurred.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300 text-left">
      
      {/* Header section */}
      <div className="flex justify-between items-center">
        <div className="flex flex-col">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-800">Groups</h2>
          <span className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-wider">
            Manage your shared expenses in groups
          </span>
        </div>
        <Button variant="primary" size="md" className="font-semibold shadow-sm" onClick={handleOpenModal}>
          <Plus size={16} className="mr-1.5" /> Create Group
        </Button>
      </div>

      {/* Group grid */}
      {groups.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center flex flex-col items-center gap-4 shadow-premium">
          <div className="p-4 bg-slate-50 text-slate-400 rounded-2xl">
            <Layers size={32} />
          </div>
          <div className="flex flex-col max-w-sm">
            <span className="font-bold text-slate-700 text-lg">Create your first group</span>
            <span className="text-sm text-slate-400 mt-1">
              Groups are perfect for tracking split expenses on trips, with flatmates, or colleagues.
            </span>
          </div>
          <Button variant="primary" size="md" className="font-semibold mt-2" onClick={handleOpenModal}>
            <Plus size={16} className="mr-1.5" /> Create Group
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group) => {
            const isOwed = (group.net_balance ?? 0) >= 0;
            return (
              <div
                key={group.id}
                onClick={() => {
                  setSelectedGroupId(group.id);
                  setCurrentScreen('group_details');
                }}
                className="bg-white rounded-2xl border border-slate-100 hover:border-slate-200/80 p-5 shadow-premium hover:-translate-y-0.5 transition-all duration-300 cursor-pointer flex flex-col justify-between gap-5"
              >
                <div className="flex flex-col">
                  <h3 className="font-bold text-slate-800 text-lg truncate leading-snug">
                    {group.name}
                  </h3>
                  {group.description && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {group.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-50 pt-4 mt-auto">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Net Status</span>
                    <span className={`text-sm font-semibold mt-1 flex items-center gap-1 ${
                      group.net_balance === 0 
                        ? 'text-slate-500' 
                        : isOwed 
                          ? 'text-success' 
                          : 'text-danger'
                    }`}>
                      {group.net_balance === 0 ? (
                        'Settled Up'
                      ) : (
                        <>
                          {isOwed ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                          {isOwed ? 'Owed' : 'Owe'} ${Math.abs(group.net_balance ?? 0).toFixed(2)}
                        </>
                      )}
                    </span>
                  </div>
                  
                  <div className="text-right flex items-center gap-1.5">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Expenses</span>
                      <span className="text-sm font-semibold text-slate-700 mt-1 block">
                        ${(group.total_expenses ?? 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Group Modal */}
      <Modal isOpen={isOpenModal} onClose={() => setIsOpenModal(false)} title="Create New Group">
        <form onSubmit={handleCreateGroup} className="flex flex-col gap-5 text-left">
          
          {formError && (
            <div className="p-3 bg-red-50 text-danger text-xs font-semibold rounded-xl border border-red-100">
              {formError}
            </div>
          )}

          <Input
            label="Group Name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Goa Trip, Flatmates"
            required
            disabled={creating}
          />

          <Input
            label="Description (Optional)"
            value={groupDesc}
            onChange={(e) => setGroupDesc(e.target.value)}
            placeholder="What is this group for?"
            disabled={creating}
          />

          {/* Friends Checklist */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Add Friends from List
            </span>
            {friends.filter(f => f.status === 'accepted').length === 0 ? (
              <span className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-100 text-center block">
                No accepted friends yet. Add them in Friends tab!
              </span>
            ) : (
              <div className="max-h-36 overflow-y-auto border border-slate-100 rounded-xl p-3 bg-slate-50/20 flex flex-col gap-2">
                {friends
                  .filter(f => f.status === 'accepted')
                  .map(friend => {
                    const isSelected = selectedFriends.includes(friend.friend?.id || '');
                    return (
                      <div
                        key={friend.id}
                        onClick={() => handleToggleFriend(friend.friend?.id || '')}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary/5 text-primary' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded text-primary focus:ring-primary h-3.5 w-3.5"
                          />
                          <span className="text-xs font-semibold text-slate-700">{friend.friend?.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">{friend.friend?.expense_id}</span>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Add custom member by ID */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Or Add Member by Expense ID
            </span>
            <div className="flex gap-2">
              <Input
                value={customExpenseId}
                onChange={(e) => setCustomExpenseId(e.target.value)}
                placeholder="e.g. EXP-RH72B"
                disabled={creating}
                className="py-2 text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCustomSearch}
                loading={searchingUser}
                className="shrink-0"
              >
                Add Member
              </Button>
            </div>
            {searchError && <span className="text-xs text-danger font-medium mt-0.5">{searchError}</span>}

            {/* List of Custom Added Members */}
            {customMembers.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-1">
                {customMembers.map(m => (
                  <div key={m.id} className="flex items-center gap-1 bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-full text-xs font-medium">
                    <span>{m.name}</span>
                    <button type="button" onClick={() => removeCustomMember(m.id)} className="text-slate-400 hover:text-slate-600">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full font-semibold mt-3 py-3"
            loading={creating}
          >
            Create Group
          </Button>

        </form>
      </Modal>

    </div>
  );
};
