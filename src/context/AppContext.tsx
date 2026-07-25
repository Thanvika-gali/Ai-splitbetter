import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, Group, Expense, Settlement, Activity, Friendship, ExpenseSplit } from '../types';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { calculateBalances } from '../lib/balance';

// Local Storage Keys
const MOCK_USER_KEY = 'splitbetter_mock_user';
const MOCK_FRIENDS_KEY = 'splitbetter_mock_friends';
const MOCK_GROUPS_KEY = 'splitbetter_mock_groups';
const MOCK_GROUP_MEMBERS_KEY = 'splitbetter_mock_group_members';
const MOCK_EXPENSES_KEY = 'splitbetter_mock_expenses';
const MOCK_SETTLEMENTS_KEY = 'splitbetter_mock_settlements';
const MOCK_ACTIVITIES_KEY = 'splitbetter_mock_activities';
const BACKEND_MODE_KEY = 'splitbetter_backend_mode';

// Default mock profile
const defaultMockUser: User = {
  id: 'mock-user-chinni-12345',
  name: 'Chinni',
  email: 'chinni@example.com',
  expense_id: 'EXP-8X92K',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
  created_at: new Date(2026, 0, 1).toISOString(),
};

// Seed friends
const seedFriends: User[] = [
  { id: 'user-rahul', name: 'Rahul Sharma', email: 'rahul@example.com', expense_id: 'EXP-RH72B', avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80' },
  { id: 'user-priya', name: 'Priya Patel', email: 'priya@example.com', expense_id: 'EXP-PR49M', avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80' },
  { id: 'user-amit', name: 'Amit Verma', email: 'amit@example.com', expense_id: 'EXP-AM21X', avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80' },
];

const seedFriendships = (myId: string): Friendship[] => [
  { id: 'f-1', user_id: myId, friend_id: 'user-rahul', status: 'accepted', created_at: new Date(2026, 0, 2).toISOString(), friend: seedFriends[0] },
  { id: 'f-2', user_id: myId, friend_id: 'user-priya', status: 'accepted', created_at: new Date(2026, 0, 2).toISOString(), friend: seedFriends[1] },
  { id: 'f-3', user_id: myId, friend_id: 'user-amit', status: 'pending', created_at: new Date(2026, 0, 5).toISOString(), friend: seedFriends[2] },
];

// Seed groups
const seedGroups = (myId: string): Group[] => [
  { id: 'g-goa', name: 'Goa Trip', description: 'Sun, sand, and split expenses!', created_by: myId, created_at: new Date(2026, 0, 10).toISOString() },
  { id: 'g-flat', name: 'Flatmates', description: 'Monthly rent and electricity bills', created_by: 'user-rahul', created_at: new Date(2026, 0, 5).toISOString() },
  { id: 'g-office', name: 'Office Team', description: 'Friday lunches and celebrations', created_by: myId, created_at: new Date(2026, 0, 15).toISOString() },
];

// Seed group memberships
interface SeedMembership {
  id: string;
  group_id: string;
  user_id: string;
}
const seedMemberships = (myId: string): SeedMembership[] => [
  { id: 'gm-1', group_id: 'g-goa', user_id: myId },
  { id: 'gm-2', group_id: 'g-goa', user_id: 'user-rahul' },
  { id: 'gm-3', group_id: 'g-goa', user_id: 'user-priya' },
  { id: 'gm-4', group_id: 'g-flat', user_id: myId },
  { id: 'gm-5', group_id: 'g-flat', user_id: 'user-rahul' },
  { id: 'gm-6', group_id: 'g-office', user_id: myId },
  { id: 'gm-7', group_id: 'g-office', user_id: 'user-priya' },
];

// Seed expenses
const seedExpenses = (myId: string): Expense[] => [
  {
    id: 'e-1',
    title: 'Villa Booking',
    amount: 450,
    paid_by: myId,
    group_id: 'g-goa',
    split_method: 'equal',
    date: '2026-06-10',
    created_at: new Date(2026, 5, 10).toISOString(),
    splits: [
      { user_id: myId, share: 150 },
      { user_id: 'user-rahul', share: 150 },
      { user_id: 'user-priya', share: 150 },
    ],
  },
  {
    id: 'e-2',
    title: 'Dinner at Beach',
    amount: 150,
    paid_by: 'user-rahul',
    group_id: 'g-goa',
    split_method: 'equal',
    date: '2026-06-11',
    created_at: new Date(2026, 5, 11).toISOString(),
    splits: [
      { user_id: myId, share: 50 },
      { user_id: 'user-rahul', share: 50 },
      { user_id: 'user-priya', share: 50 },
    ],
  },
  {
    id: 'e-3',
    title: 'Electricity Bill',
    amount: 120,
    paid_by: 'user-rahul',
    group_id: 'g-flat',
    split_method: 'exact',
    date: '2026-06-08',
    created_at: new Date(2026, 5, 8).toISOString(),
    splits: [
      { user_id: myId, share: 60 },
      { user_id: 'user-rahul', share: 60 },
    ],
  },
];

// Seed settlements
const seedSettlements = (): Settlement[] => [
  {
    id: 's-1',
    group_id: 'g-goa',
    payer_id: 'user-priya',
    payee_id: 'mock-user-chinni-12345',
    amount: 50,
    payment_method: 'cash',
    notes: 'Paid my share for beach dinner',
    date: '2026-06-12',
    created_at: new Date(2026, 5, 12).toISOString(),
  },
];

// Seed activities
const seedActivities = (myId: string): Activity[] => [
  {
    id: 'a-1',
    user_id: myId,
    group_id: 'g-goa',
    type: 'group_joined',
    entity_id: 'g-goa',
    description: 'Chinni joined the group "Goa Trip"',
    created_at: new Date(2026, 5, 1).toISOString(),
  },
  {
    id: 'a-2',
    user_id: myId,
    group_id: 'g-goa',
    type: 'expense_added',
    entity_id: 'e-1',
    description: 'Chinni added the expense "Villa Booking" ($450) in group "Goa Trip"',
    created_at: new Date(2026, 5, 10).toISOString(),
  },
  {
    id: 'a-3',
    user_id: myId,
    group_id: 'g-goa',
    type: 'expense_added',
    entity_id: 'e-2',
    description: 'Rahul Sharma added the expense "Dinner at Beach" ($150) in group "Goa Trip"',
    created_at: new Date(2026, 5, 11).toISOString(),
  },
  {
    id: 'a-4',
    user_id: myId,
    group_id: 'g-goa',
    type: 'settlement_completed',
    entity_id: 's-1',
    description: 'Priya Patel paid Chinni $50.00 via Cash in group "Goa Trip"',
    created_at: new Date(2026, 5, 12).toISOString(),
  },
];

interface AppContextProps {
  user: User | null;
  loading: boolean;
  backendMode: 'mock' | 'supabase';
  isSupabaseConfigured: boolean;
  friends: Friendship[];
  groups: Group[];
  activities: Activity[];
  toggleBackendMode: (mode: 'mock' | 'supabase') => void;
  signUp: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>;
  logIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logOut: () => Promise<void>;
  searchUserByExpenseId: (expenseId: string) => Promise<User | null>;
  sendFriendRequest: (expenseId: string) => Promise<{ success: boolean; error?: string }>;
  acceptFriendRequest: (friendshipId: string) => Promise<{ success: boolean; error?: string }>;
  createGroup: (name: string, description: string, memberExpenseIds: string[]) => Promise<{ success: boolean; data?: Group; error?: string }>;
  updateGroup: (groupId: string, name: string, description: string) => Promise<{ success: boolean; error?: string }>;
  addMemberToGroup: (groupId: string, expenseId: string) => Promise<{ success: boolean; error?: string }>;
  getGroupDetails: (groupId: string) => Promise<{
    group: Group | null;
    members: User[];
    expenses: Expense[];
    settlements: Settlement[];
  }>;
  addExpense: (expense: Omit<Expense, 'id' | 'created_at' | 'splits'> & { splits: Omit<ExpenseSplit, 'id'>[] }) => Promise<{ success: boolean; data?: Expense; error?: string }>;
  uploadReceipt: (expenseId: string, file: File) => Promise<{ success: boolean; url?: string; error?: string }>;
  addSettlement: (settlement: Omit<Settlement, 'id' | 'created_at'>) => Promise<{ success: boolean; data?: Settlement; error?: string }>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextProps | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isConfigured = isSupabaseConfigured();
  const [backendMode, setBackendMode] = useState<'mock' | 'supabase'>(() => {
    const saved = localStorage.getItem(BACKEND_MODE_KEY);
    if (saved === 'supabase' && isConfigured) return 'supabase';
    return 'mock'; // Default to mock for easy demo, switches to supabase if configured and requested
  });
  
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Local Mock State
  const [mockFriends, setMockFriends] = useState<Friendship[]>([]);
  const [mockGroups, setMockGroups] = useState<Group[]>([]);
  const [mockGroupMembers, setMockGroupMembers] = useState<SeedMembership[]>([]);
  const [mockExpenses, setMockExpenses] = useState<Expense[]>([]);
  const [mockSettlements, setMockSettlements] = useState<Settlement[]>([]);
  const [mockActivities, setMockActivities] = useState<Activity[]>([]);
  const [mockUsers, setMockUsers] = useState<User[]>([]); // Database of all users in system for search

  // Live Supabase State (for simple syncs)
  const [liveFriends, setLiveFriends] = useState<Friendship[]>([]);
  const [liveGroups, setLiveGroups] = useState<Group[]>([]);
  const [liveActivities, setLiveActivities] = useState<Activity[]>([]);

  // Load backend mode and initialize
  useEffect(() => {
    initializeState();
  }, [backendMode]);

  // Setup Supabase auth listener
  useEffect(() => {
    if (backendMode !== 'supabase') return;

    // Get current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchSupabaseProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchSupabaseProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [backendMode]);

  const toggleBackendMode = (mode: 'mock' | 'supabase') => {
    if (mode === 'supabase' && !isConfigured) {
      alert('Supabase is not configured! Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your env configuration.');
      return;
    }
    localStorage.setItem(BACKEND_MODE_KEY, mode);
    setBackendMode(mode);
  };

  const initializeState = () => {
    setLoading(true);
    if (backendMode === 'mock') {
      // Load or create mock data
      let storedUser = localStorage.getItem(MOCK_USER_KEY);
      let localUser: User;
      
      if (!storedUser) {
        localUser = defaultMockUser;
        localStorage.setItem(MOCK_USER_KEY, JSON.stringify(localUser));
      } else {
        localUser = JSON.parse(storedUser);
      }
      
      setUser(localUser);

      // Friends
      let storedFriends = localStorage.getItem(MOCK_FRIENDS_KEY);
      let friendsList = storedFriends ? JSON.parse(storedFriends) : seedFriendships(localUser.id);
      if (!storedFriends) localStorage.setItem(MOCK_FRIENDS_KEY, JSON.stringify(friendsList));
      setMockFriends(friendsList);

      // Groups
      let storedGroups = localStorage.getItem(MOCK_GROUPS_KEY);
      let groupsList = storedGroups ? JSON.parse(storedGroups) : seedGroups(localUser.id);
      if (!storedGroups) localStorage.setItem(MOCK_GROUPS_KEY, JSON.stringify(groupsList));
      setMockGroups(groupsList);

      // Group Members
      let storedMembers = localStorage.getItem(MOCK_GROUP_MEMBERS_KEY);
      let membersList = storedMembers ? JSON.parse(storedMembers) : seedMemberships(localUser.id);
      if (!storedMembers) localStorage.setItem(MOCK_GROUP_MEMBERS_KEY, JSON.stringify(membersList));
      setMockGroupMembers(membersList);

      // Expenses
      let storedExpenses = localStorage.getItem(MOCK_EXPENSES_KEY);
      let expensesList = storedExpenses ? JSON.parse(storedExpenses) : seedExpenses(localUser.id);
      if (!storedExpenses) localStorage.setItem(MOCK_EXPENSES_KEY, JSON.stringify(expensesList));
      setMockExpenses(expensesList);

      // Settlements
      let storedSettlements = localStorage.getItem(MOCK_SETTLEMENTS_KEY);
      let settlementsList = storedSettlements ? JSON.parse(storedSettlements) : seedSettlements();
      if (!storedSettlements) localStorage.setItem(MOCK_SETTLEMENTS_KEY, JSON.stringify(settlementsList));
      setMockSettlements(settlementsList);

      // Activities
      let storedActivities = localStorage.getItem(MOCK_ACTIVITIES_KEY);
      let activitiesList = storedActivities ? JSON.parse(storedActivities) : seedActivities(localUser.id);
      if (!storedActivities) localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(activitiesList));
      setMockActivities(activitiesList);

      // Mock users list (for friend search simulations)
      const usersDb = [localUser, ...seedFriends, {
        id: 'user-chinni-duplicate', name: 'Chinni Dev', email: 'test@splitbetter.app', expense_id: 'EXP-12345',
      }];
      setMockUsers(usersDb);
      setLoading(false);
    } else {
      // Supabase is handled via the Auth listener and fetch calls
    }
  };

  const fetchSupabaseProfile = async (userId: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) throw error;
      
      setUser(data);
      await syncSupabaseData(userId);
    } catch (err) {
      console.error('Error fetching user profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const syncSupabaseData = async (userId: string) => {
    if (backendMode !== 'supabase') return;

    try {
      // 1. Fetch Friendships
      const { data: friendshipsData, error: fError } = await supabase
        .from('friendships')
        .select(`
          id, user_id, friend_id, status, created_at,
          friend:users!friendships_friend_id_fkey(id, name, email, expense_id, avatar_url),
          user:users!friendships_user_id_fkey(id, name, email, expense_id, avatar_url)
        `)
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);
      
      if (fError) throw fError;

      // Map friendship to hold the other user's info
      const formattedFriendships = friendshipsData.map((f: any) => {
        const otherUser = f.user_id === userId ? f.friend : f.user;
        return {
          id: f.id,
          user_id: f.user_id,
          friend_id: f.friend_id,
          status: f.status,
          created_at: f.created_at,
          friend: otherUser,
        };
      }) as Friendship[];
      setLiveFriends(formattedFriendships);

      // 2. Fetch Groups
      const { data: groupsData, error: gError } = await supabase
        .from('groups')
        .select('*');

      if (gError) throw gError;
      setLiveGroups(groupsData || []);

      // 3. Fetch Activities
      const { data: activitiesData, error: aError } = await supabase
        .from('activities')
        .select('*')
        .order('created_at', { ascending: false });

      if (aError) throw aError;
      setLiveActivities(activitiesData || []);

    } catch (err) {
      console.error('Error syncing Supabase data:', err);
    }
  };

  const refreshData = async () => {
    if (backendMode === 'supabase' && user) {
      await syncSupabaseData(user.id);
    } else {
      initializeState();
    }
  };

  // =========================================================================
  // Authentication Actions
  // =========================================================================

  const signUp = async (email: string, password: string, name: string) => {
    if (backendMode === 'mock') {
      // Create new mock user
      const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let uniqueId = 'EXP-';
      for (let i = 0; i < 5; i++) {
        uniqueId += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const newUser: User = {
        id: `mock-user-${Math.random().toString(36).substr(2, 9)}`,
        name,
        email,
        expense_id: uniqueId,
        avatar_url: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
        created_at: new Date().toISOString(),
      };

      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(newUser));
      setUser(newUser);
      
      // Update users db
      const currentUsers = [...mockUsers, newUser];
      setMockUsers(currentUsers);

      // Reset mock tables for this new mock account
      const emptyFriends = seedFriendships(newUser.id);
      localStorage.setItem(MOCK_FRIENDS_KEY, JSON.stringify(emptyFriends));
      setMockFriends(emptyFriends);

      const emptyGroups = seedGroups(newUser.id);
      localStorage.setItem(MOCK_GROUPS_KEY, JSON.stringify(emptyGroups));
      setMockGroups(emptyGroups);

      const emptyMemberships = seedMemberships(newUser.id);
      localStorage.setItem(MOCK_GROUP_MEMBERS_KEY, JSON.stringify(emptyMemberships));
      setMockGroupMembers(emptyMemberships);

      const emptyExpenses = seedExpenses(newUser.id);
      localStorage.setItem(MOCK_EXPENSES_KEY, JSON.stringify(emptyExpenses));
      setMockExpenses(emptyExpenses);

      const emptySettlements = seedSettlements();
      localStorage.setItem(MOCK_SETTLEMENTS_KEY, JSON.stringify(emptySettlements));
      setMockSettlements(emptySettlements);

      const emptyActivities = seedActivities(newUser.id);
      localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(emptyActivities));
      setMockActivities(emptyActivities);

      return { success: true };
    } else {
      try {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
          },
        });
        if (error) throw error;
        
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const logIn = async (email: string, password: string) => {
    if (backendMode === 'mock') {
      // Simulate login by using existing mock details, or generating a quick mock if matches seed email
      if (email === 'chinni@example.com') {
        const localUser = defaultMockUser;
        localStorage.setItem(MOCK_USER_KEY, JSON.stringify(localUser));
        setUser(localUser);
        initializeState();
        return { success: true };
      }
      
      // Find matching mock user from simulated database
      const found = mockUsers.find(u => u.email === email);
      if (found) {
        localStorage.setItem(MOCK_USER_KEY, JSON.stringify(found));
        setUser(found);
        initializeState();
        return { success: true };
      }

      // Generate a mock user for this email
      const name = email.split('@')[0];
      const nameCapitalized = name.charAt(0).toUpperCase() + name.slice(1);
      return signUp(email, password, nameCapitalized);
    } else {
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const logOut = async () => {
    if (backendMode === 'mock') {
      localStorage.removeItem(MOCK_USER_KEY);
      setUser(null);
    } else {
      await supabase.auth.signOut();
      setUser(null);
    }
  };

  // =========================================================================
  // Friends System Actions
  // =========================================================================

  const searchUserByExpenseId = async (expenseId: string): Promise<User | null> => {
    const cleanId = expenseId.trim().toUpperCase();
    if (backendMode === 'mock') {
      const found = mockUsers.find(u => u.expense_id === cleanId);
      return found || null;
    } else {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('expense_id', cleanId)
        .maybeSingle();
      if (error) return null;
      return data;
    }
  };

  const sendFriendRequest = async (expenseId: string) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    const friend = await searchUserByExpenseId(expenseId);
    if (!friend) {
      return { success: false, error: 'User with this Expense ID not found' };
    }
    if (friend.id === user.id) {
      return { success: false, error: 'You cannot add yourself as a friend' };
    }

    if (backendMode === 'mock') {
      // Check if friendship already exists
      const exists = mockFriends.some(f => f.friend_id === friend.id || f.user_id === friend.id);
      if (exists) {
        return { success: false, error: 'Friendship or request already exists' };
      }

      const newFriendship: Friendship = {
        id: `f-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        friend_id: friend.id,
        status: 'pending',
        created_at: new Date().toISOString(),
        friend,
      };

      const updated = [newFriendship, ...mockFriends];
      setMockFriends(updated);
      localStorage.setItem(MOCK_FRIENDS_KEY, JSON.stringify(updated));

      return { success: true };
    } else {
      try {
        const { error } = await supabase
          .from('friendships')
          .insert({
            user_id: user.id,
            friend_id: friend.id,
            status: 'pending',
          });
        if (error) throw error;
        await syncSupabaseData(user.id);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const acceptFriendRequest = async (friendshipId: string) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (backendMode === 'mock') {
      const updated = mockFriends.map(f => {
        if (f.id === friendshipId) {
          return { ...f, status: 'accepted' as const };
        }
        return f;
      });
      setMockFriends(updated);
      localStorage.setItem(MOCK_FRIENDS_KEY, JSON.stringify(updated));
      return { success: true };
    } else {
      try {
        const { error } = await supabase
          .from('friendships')
          .update({ status: 'accepted' })
          .eq('id', friendshipId);
        if (error) throw error;
        await syncSupabaseData(user.id);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  // =========================================================================
  // Group System Actions
  // =========================================================================

  const createGroup = async (name: string, description: string, memberExpenseIds: string[]) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (backendMode === 'mock') {
      const newGroupId = `g-${Math.random().toString(36).substr(2, 9)}`;
      const newGroup: Group = {
        id: newGroupId,
        name,
        description,
        created_by: user.id,
        created_at: new Date().toISOString(),
      };

      // Find members by Expense ID
      const membersToJoin: User[] = [user];
      for (const id of memberExpenseIds) {
        const m = mockUsers.find(u => u.expense_id === id.trim().toUpperCase());
        if (m && m.id !== user.id) {
          membersToJoin.push(m);
        }
      }

      // Add Group Members entries
      const newMemberships = membersToJoin.map(m => ({
        id: `gm-${Math.random().toString(36).substr(2, 9)}`,
        group_id: newGroupId,
        user_id: m.id,
      }));

      const updatedGroups = [newGroup, ...mockGroups];
      const updatedMemberships = [...mockGroupMembers, ...newMemberships];
      
      setMockGroups(updatedGroups);
      setMockGroupMembers(updatedMemberships);
      localStorage.setItem(MOCK_GROUPS_KEY, JSON.stringify(updatedGroups));
      localStorage.setItem(MOCK_GROUP_MEMBERS_KEY, JSON.stringify(updatedMemberships));

      // Add activities
      const joinActivities = membersToJoin.map(m => ({
        id: `a-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        group_id: newGroupId,
        type: 'group_joined' as const,
        entity_id: newGroupId,
        description: `${m.name} joined the group "${name}"`,
        created_at: new Date().toISOString(),
      }));

      const updatedActivities = [...joinActivities, ...mockActivities];
      setMockActivities(updatedActivities);
      localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(updatedActivities));

      return { success: true, data: newGroup };
    } else {
      try {
        // Create Group
        const { data: groupData, error: groupError } = await supabase
          .from('groups')
          .insert({ name, description, created_by: user.id })
          .select()
          .single();

        if (groupError) throw groupError;

        // Resolve member user IDs
        const resolvedUserIds: string[] = [user.id];
        for (const expId of memberExpenseIds) {
          const resUser = await searchUserByExpenseId(expId);
          if (resUser && resUser.id !== user.id) {
            resolvedUserIds.push(resUser.id);
          }
        }

        // Add Group Members
        const membersInsert = resolvedUserIds.map(uid => ({
          group_id: groupData.id,
          user_id: uid,
        }));

        const { error: membersError } = await supabase
          .from('group_members')
          .insert(membersInsert);

        if (membersError) throw membersError;

        await syncSupabaseData(user.id);
        return { success: true, data: groupData };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const updateGroup = async (groupId: string, name: string, description: string) => {
    if (backendMode === 'mock') {
      const updated = mockGroups.map(g => {
        if (g.id === groupId) {
          return { ...g, name, description };
        }
        return g;
      });
      setMockGroups(updated);
      localStorage.setItem(MOCK_GROUPS_KEY, JSON.stringify(updated));
      return { success: true };
    } else {
      try {
        const { error } = await supabase
          .from('groups')
          .update({ name, description })
          .eq('id', groupId);
        if (error) throw error;
        if (user) await syncSupabaseData(user.id);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const addMemberToGroup = async (groupId: string, expenseId: string) => {
    const friend = await searchUserByExpenseId(expenseId);
    if (!friend) return { success: false, error: 'User not found' };

    if (backendMode === 'mock') {
      // Check duplicate
      const exists = mockGroupMembers.some(m => m.group_id === groupId && m.user_id === friend.id);
      if (exists) return { success: false, error: 'User is already a member of this group' };

      const newMembership = {
        id: `gm-${Math.random().toString(36).substr(2, 9)}`,
        group_id: groupId,
        user_id: friend.id,
      };

      const groupObj = mockGroups.find(g => g.id === groupId);
      const groupName = groupObj ? groupObj.name : 'this group';

      const updatedMemberships = [...mockGroupMembers, newMembership];
      setMockGroupMembers(updatedMemberships);
      localStorage.setItem(MOCK_GROUP_MEMBERS_KEY, JSON.stringify(updatedMemberships));

      // Activity
      const newActivity: Activity = {
        id: `a-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user?.id || '',
        group_id: groupId,
        type: 'group_joined',
        entity_id: groupId,
        description: `${friend.name} joined the group "${groupName}"`,
        created_at: new Date().toISOString(),
      };

      const updatedAct = [newActivity, ...mockActivities];
      setMockActivities(updatedAct);
      localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(updatedAct));

      return { success: true };
    } else {
      try {
        const { error } = await supabase
          .from('group_members')
          .insert({ group_id: groupId, user_id: friend.id });
        if (error) throw error;
        if (user) await syncSupabaseData(user.id);
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const getGroupDetails = async (groupId: string) => {
    if (backendMode === 'mock') {
      const group = mockGroups.find(g => g.id === groupId) || null;
      if (!group) return { group: null, members: [], expenses: [], settlements: [] };

      // Filter members
      const memberIds = mockGroupMembers.filter(m => m.group_id === groupId).map(m => m.user_id);
      const members = mockUsers.filter(u => memberIds.includes(u.id));

      // Filter expenses
      const expenses = mockExpenses.filter(e => e.group_id === groupId);
      
      // Inject names for visual convenience
      expenses.forEach(exp => {
        const payer = mockUsers.find(u => u.id === exp.paid_by);
        exp.payer_name = payer ? payer.name : 'Unknown User';
        
        exp.splits.forEach(split => {
          const splitUser = mockUsers.find(u => u.id === split.user_id);
          split.user_name = splitUser ? splitUser.name : 'Unknown User';
        });
      });

      // Filter settlements
      const settlements = mockSettlements.filter(s => s.group_id === groupId);
      settlements.forEach(s => {
        const payer = mockUsers.find(u => u.id === s.payer_id);
        const payee = mockUsers.find(u => u.id === s.payee_id);
        s.payer_name = payer ? payer.name : 'Unknown User';
        s.payee_name = payee ? payee.name : 'Unknown User';
      });

      return { group, members, expenses, settlements };
    } else {
      try {
        // Fetch group
        const { data: groupData, error: gError } = await supabase
          .from('groups')
          .select('*')
          .eq('id', groupId)
          .single();

        if (gError) throw gError;

        // Fetch members
        const { data: membersData, error: mError } = await supabase
          .from('group_members')
          .select('user_id, users(*)')
          .eq('group_id', groupId);

        if (mError) throw mError;
        const members = membersData.map((m: any) => m.users) as User[];

        // Fetch expenses
        const { data: expensesData, error: eError } = await supabase
          .from('expenses')
          .select('*, expense_splits(*)')
          .eq('group_id', groupId)
          .order('date', { ascending: false });

        if (eError) throw eError;

        const expenses = expensesData.map((exp: any) => {
          const payer = members.find(m => m.id === exp.paid_by);
          const splits = exp.expense_splits.map((split: any) => {
            const splitUser = members.find(m => m.id === split.user_id);
            return {
              id: split.id,
              user_id: split.user_id,
              share: Number(split.share),
              user_name: splitUser ? splitUser.name : 'Unknown User',
            };
          });

          return {
            id: exp.id,
            title: exp.title,
            amount: Number(exp.amount),
            paid_by: exp.paid_by,
            group_id: exp.group_id,
            split_method: exp.split_method,
            receipt_url: exp.receipt_url,
            notes: exp.notes,
            date: exp.date,
            created_at: exp.created_at,
            splits,
            payer_name: payer ? payer.name : 'Unknown User',
          };
        }) as Expense[];

        // Fetch settlements
        const { data: settlementsData, error: sError } = await supabase
          .from('settlements')
          .select('*')
          .eq('group_id', groupId)
          .order('date', { ascending: false });

        if (sError) throw sError;

        const settlements = settlementsData.map((s: any) => {
          const payer = members.find(m => m.id === s.payer_id);
          const payee = members.find(m => m.id === s.payee_id);
          return {
            ...s,
            amount: Number(s.amount),
            payer_name: payer ? payer.name : 'Unknown User',
            payee_name: payee ? payee.name : 'Unknown User',
          };
        }) as Settlement[];

        return { group: groupData, members, expenses, settlements };
      } catch (err: any) {
        console.error('Error fetching group details:', err);
        return { group: null, members: [], expenses: [], settlements: [] };
      }
    }
  };

  // =========================================================================
  // Expense Actions
  // =========================================================================

  const addExpense = async (expense: Omit<Expense, 'id' | 'created_at' | 'splits'> & { splits: Omit<ExpenseSplit, 'id'>[] }) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (backendMode === 'mock') {
      const expId = `e-${Math.random().toString(36).substr(2, 9)}`;
      
      const newExpense: Expense = {
        id: expId,
        title: expense.title,
        amount: Number(expense.amount),
        paid_by: expense.paid_by,
        group_id: expense.group_id,
        split_method: expense.split_method,
        receipt_url: expense.receipt_url,
        notes: expense.notes,
        date: expense.date,
        created_at: new Date().toISOString(),
        splits: expense.splits.map(s => ({
          user_id: s.user_id,
          share: Number(s.share),
        })),
      };

      const updated = [newExpense, ...mockExpenses];
      setMockExpenses(updated);
      localStorage.setItem(MOCK_EXPENSES_KEY, JSON.stringify(updated));

      // Activity Feed entry
      const groupName = expense.group_id ? (mockGroups.find(g => g.id === expense.group_id)?.name || 'Group') : '';
      const payerName = mockUsers.find(u => u.id === expense.paid_by)?.name || 'Someone';
      const desc = expense.group_id 
        ? `${payerName} added the expense "${expense.title}" ($${Number(expense.amount).toFixed(2)}) in group "${groupName}"`
        : `${payerName} added the expense "${expense.title}" ($${Number(expense.amount).toFixed(2)})`;

      const newActivity: Activity = {
        id: `a-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        group_id: expense.group_id,
        type: 'expense_added',
        entity_id: expId,
        description: desc,
        created_at: new Date().toISOString(),
      };

      const updatedActivities = [newActivity, ...mockActivities];
      setMockActivities(updatedActivities);
      localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(updatedActivities));

      return { success: true, data: newExpense };
    } else {
      try {
        // Insert Expense
        const { data: expData, error: expError } = await supabase
          .from('expenses')
          .insert({
            title: expense.title,
            amount: expense.amount,
            paid_by: expense.paid_by,
            group_id: expense.group_id || null,
            split_method: expense.split_method,
            receipt_url: expense.receipt_url || null,
            notes: expense.notes || null,
            date: expense.date,
          })
          .select()
          .single();

        if (expError) throw expError;

        // Insert Splits
        const splitsToInsert = expense.splits.map(s => ({
          expense_id: expData.id,
          user_id: s.user_id,
          share: s.share,
        }));

        const { error: splitsError } = await supabase
          .from('expense_splits')
          .insert(splitsToInsert);

        if (splitsError) throw splitsError;

        await syncSupabaseData(user.id);
        return { success: true, data: { ...expData, splits: splitsToInsert } };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  const uploadReceipt = async (expenseId: string, file: File) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (backendMode === 'mock') {
      // Simulate file upload by converting to base64
      return new Promise<{ success: boolean; url?: string; error?: string }>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result as string;
          
          // Update expense receipt url
          const updated = mockExpenses.map(e => {
            if (e.id === expenseId) {
              return { ...e, receipt_url: base64data };
            }
            return e;
          });
          
          setMockExpenses(updated);
          localStorage.setItem(MOCK_EXPENSES_KEY, JSON.stringify(updated));

          // Log activity
          const expObj = mockExpenses.find(e => e.id === expenseId);
          const title = expObj ? expObj.title : 'Expense';
          const newAct: Activity = {
            id: `a-${Math.random().toString(36).substr(2, 9)}`,
            user_id: user.id,
            group_id: expObj?.group_id,
            type: 'receipt_uploaded',
            entity_id: expenseId,
            description: `${user.name} uploaded a receipt for "${title}"`,
            created_at: new Date().toISOString(),
          };

          const updatedActivities = [newAct, ...mockActivities];
          setMockActivities(updatedActivities);
          localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(updatedActivities));

          resolve({ success: true, url: base64data });
        };
        reader.onerror = () => {
          resolve({ success: false, error: 'Failed to read file' });
        };
        reader.readAsDataURL(file);
      });
    } else {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${expenseId}/${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `receipts/${fileName}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('receipts')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('receipts')
          .getPublicUrl(filePath);

        // Update expense entry
        const { error: updateError } = await supabase
          .from('expenses')
          .update({ receipt_url: publicUrl })
          .eq('id', expenseId);

        if (updateError) throw updateError;

        await syncSupabaseData(user.id);
        return { success: true, url: publicUrl };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  // =========================================================================
  // Settlement Actions
  // =========================================================================

  const addSettlement = async (settlement: Omit<Settlement, 'id' | 'created_at'>) => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (backendMode === 'mock') {
      const settleId = `s-${Math.random().toString(36).substr(2, 9)}`;
      const newSettlement: Settlement = {
        id: settleId,
        group_id: settlement.group_id,
        payer_id: settlement.payer_id,
        payee_id: settlement.payee_id,
        amount: Number(settlement.amount),
        payment_method: settlement.payment_method,
        notes: settlement.notes,
        date: settlement.date,
        created_at: new Date().toISOString(),
      };

      const updated = [newSettlement, ...mockSettlements];
      setMockSettlements(updated);
      localStorage.setItem(MOCK_SETTLEMENTS_KEY, JSON.stringify(updated));

      // Activity Feed logging
      const payerName = mockUsers.find(u => u.id === settlement.payer_id)?.name || 'Someone';
      const payeeName = mockUsers.find(u => u.id === settlement.payee_id)?.name || 'Someone';
      const groupName = settlement.group_id ? (mockGroups.find(g => g.id === settlement.group_id)?.name || 'Group') : '';
      const methodStr = settlement.payment_method === 'cash' ? 'Cash' : settlement.payment_method === 'upi' ? 'UPI' : 'Bank Transfer';
      const desc = settlement.group_id
        ? `${payerName} paid ${payeeName} $${Number(settlement.amount).toFixed(2)} via ${methodStr} in group "${groupName}"`
        : `${payerName} settled $${Number(settlement.amount).toFixed(2)} with ${payeeName} via ${methodStr}`;

      const newAct: Activity = {
        id: `a-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        group_id: settlement.group_id,
        type: 'settlement_completed',
        entity_id: settleId,
        description: desc,
        created_at: new Date().toISOString(),
      };

      const updatedActivities = [newAct, ...mockActivities];
      setMockActivities(updatedActivities);
      localStorage.setItem(MOCK_ACTIVITIES_KEY, JSON.stringify(updatedActivities));

      return { success: true, data: newSettlement };
    } else {
      try {
        const { data, error } = await supabase
          .from('settlements')
          .insert({
            group_id: settlement.group_id || null,
            payer_id: settlement.payer_id,
            payee_id: settlement.payee_id,
            amount: settlement.amount,
            payment_method: settlement.payment_method,
            notes: settlement.notes || null,
            date: settlement.date,
          })
          .select()
          .single();

        if (error) throw error;
        await syncSupabaseData(user.id);
        return { success: true, data };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }
  };

  // Compile calculations for groups lists (Net balance mapping etc.)
  const resolvedGroups = (backendMode === 'mock' ? mockGroups : liveGroups).map(g => {
    // Get member list
    const memberIds = (backendMode === 'mock' ? mockGroupMembers : [])
      .filter(m => m.group_id === g.id).map(m => m.user_id);
    const members = backendMode === 'mock' 
      ? mockUsers.filter(u => memberIds.includes(u.id))
      : []; // Dynamic loading handles member counts in view
    
    // In mock mode we can do instant math for listing card
    let netBalance = 0;
    let totalExpenses = 0;

    if (backendMode === 'mock' && user) {
      const expenses = mockExpenses.filter(e => e.group_id === g.id);
      const settlements = mockSettlements.filter(s => s.group_id === g.id);
      const balances = calculateBalances(members, expenses, settlements);
      netBalance = balances[user.id]?.net || 0;
      totalExpenses = expenses.reduce((acc, curr) => acc + Number(curr.amount), 0);
    }
    
    return {
      ...g,
      total_expenses: totalExpenses,
      net_balance: netBalance,
    };
  });

  const resolvedFriends = backendMode === 'mock' ? mockFriends : liveFriends;
  const resolvedActivities = backendMode === 'mock' ? mockActivities : liveActivities;

  return (
    <AppContext.Provider
      value={{
        user,
        loading,
        backendMode,
        isSupabaseConfigured: isConfigured,
        friends: resolvedFriends,
        groups: resolvedGroups,
        activities: resolvedActivities,
        toggleBackendMode,
        signUp,
        logIn,
        logOut,
        searchUserByExpenseId,
        sendFriendRequest,
        acceptFriendRequest,
        createGroup,
        updateGroup,
        addMemberToGroup,
        getGroupDetails,
        addExpense,
        uploadReceipt,
        addSettlement,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
