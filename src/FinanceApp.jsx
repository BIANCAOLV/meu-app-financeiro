import React, { useState, useMemo, useEffect, useRef } from 'react';
import { supabase } from './lib/supabase';
import {
  Home,
  Wallet,
  TrendingUp,
  CalendarDays,
  PlusCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  PieChart,
  Trash2,
  Landmark,
  Edit2,
  Info,
  Target,
  BarChart3,
  Building2,
  CreditCard,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';

// --- UTILITÁRIOS ---
const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

const generateId = () => Math.random().toString(36).substr(2, 9);

const getCalendarDaysCount = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  if (start > end) return 0;
  return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
};

// --- CONSTANTES ---
const EXPENSE_CATEGORIES = ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Outros'];
const INCOME_CATEGORIES = ['Salário', 'Freelance', 'Rendimentos', 'Vendas', 'Outros'];
const INVESTMENT_CATEGORIES = ['Renda Fixa', 'Tesouro Direto', 'Poupança', 'Ações', 'FIIs', 'Criptomoedas', 'Outros'];
const BANKS = ['Nubank', 'Itaú', 'Bradesco', 'Inter', 'Banco do Brasil', 'Caixa', 'Santander', 'Dinheiro Físico', 'Outros'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const MIN_YEAR = 2025;
const MAX_YEAR = 2035;
const currentYearNum = new Date().getFullYear();
const clampedCurrentYear = Math.min(MAX_YEAR, Math.max(MIN_YEAR, currentYearNum));
const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
const DATE_MIN = `${MIN_YEAR}-01-01`;
const DATE_MAX = `${MAX_YEAR}-12-31`;
const TRANSACTION_FILTER_OPTIONS = ['Todas', ...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, 'Despesa de Terceiros'];

const mapTransactionToDb = (item, userId) => ({
  id: item.id || generateId(),
  user_id: userId,
  type: item.type,
  description: item.description || '',
  amount: Number(item.amount || 0),
  category: item.category || '',
  bank: item.bank || '',
  paymentMethod: item.paymentMethod ?? item.payment_method ?? 'Débito/Dinheiro',
  isThirdParty: Boolean(item.isThirdParty ?? item.is_third_party ?? false),
  date: item.date,
  notes: item.notes || '',
  isFixed: Boolean(item.isFixed ?? item.is_fixed ?? false),
  isPaid: Boolean(item.isPaid ?? item.is_paid ?? false),
  seriesId: item.seriesId ?? item.series_id ?? null,
  repeatCount: Number(item.repeatCount ?? item.repeat_count ?? 1),
});

const mapTransactionFromDb = (item) => ({
  ...item,
  amount: Number(item.amount || 0),
  paymentMethod: item.paymentMethod ?? item.payment_method ?? 'Débito/Dinheiro',
  isThirdParty: Boolean(item.isThirdParty ?? item.is_third_party ?? false),
  isFixed: Boolean(item.isFixed ?? item.is_fixed ?? false),
  isPaid: Boolean(item.isPaid ?? item.is_paid ?? false),
  seriesId: item.seriesId ?? item.series_id ?? null,
  repeatCount: Number(item.repeatCount ?? item.repeat_count ?? 1),
});

const mapGoalToDb = (item, userId) => ({
  id: item.id || generateId(),
  user_id: userId,
  name: item.name || '',
  targetAmount: Number(item.targetAmount ?? item.target_amount ?? 0),
  targetDate: item.targetDate ?? item.target_date ?? null,
});

const mapGoalFromDb = (item) => ({
  ...item,
  targetAmount: Number(item.targetAmount ?? item.target_amount ?? 0),
  targetDate: item.targetDate ?? item.target_date ?? '',
});

const mapInvestmentToDb = (item, userId) => {
  const rawGoalId = item.goalId ?? item.goal_id ?? null;

  return {
    id: item.id || generateId(),
    user_id: userId,
    operation: item.operation,
    description: item.description || '',
    amount: Number(item.amount || 0),
    category: item.category || '',
    date: item.date,
    notes: item.notes || '',
    goalId: rawGoalId && String(rawGoalId).trim() !== '' ? rawGoalId : null,
  };
};

const mapInvestmentFromDb = (item) => ({
  ...item,
  amount: Number(item.amount || 0),
  goalId: item.goalId ?? null,
});

export default function FinanceApp({ session }) {
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const root = document.getElementById('root');
    const html = document.documentElement;
    const body = document.body;

    if (root) {
      root.style.setProperty('max-width', '100%', 'important');
      root.style.setProperty('width', '100%', 'important');
      root.style.setProperty('min-width', '100%', 'important');
      root.style.setProperty('margin', '0', 'important');
      root.style.setProperty('padding', '0', 'important');
      root.style.setProperty('display', 'block', 'important');
    }

    html.style.setProperty('width', '100%', 'important');
    html.style.setProperty('max-width', '100%', 'important');
    html.style.setProperty('overflow-x', 'hidden', 'important');

    body.style.setProperty('width', '100%', 'important');
    body.style.setProperty('max-width', '100%', 'important');
    body.style.setProperty('margin', '0', 'important');
    body.style.setProperty('padding', '0', 'important');
    body.style.setProperty('overflow-x', 'hidden', 'important');
    body.style.setProperty('background-color', '#f8fafc', 'important');
  }, []);

  const userId = session?.user?.id;

  const [transactions, setTransactions] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [goals, setGoals] = useState([]);

  const [cloudLoading, setCloudLoading] = useState(true);
  const [cloudError, setCloudError] = useState('');
  const [localDataDetected, setLocalDataDetected] = useState(false);
  const [migrationRunning, setMigrationRunning] = useState(false);

  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
  const [fixedFilterCategory, setFixedFilterCategory] = useState('Todas');
  const [variableFilterCategory, setVariableFilterCategory] = useState('Todas');
  const [forecastYear, setForecastYear] = useState(clampedCurrentYear);
  const [goalFilterYear, setGoalFilterYear] = useState('Todos');
  const [invFilterYear, setInvFilterYear] = useState('Todos');
  const [invFilterMonth, setInvFilterMonth] = useState('Todos');
  const [invFilterCategory, setInvFilterCategory] = useState('Todas');

  const [flowPeriod, setFlowPeriod] = useState('month');
  const [invPeriod, setInvPeriod] = useState('6m');
  const [flowHover, setFlowHover] = useState(null);
  const [invHover, setInvHover] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState({
    isOpen: false,
    id: null,
    type: '',
    seriesId: null,
    showSeriesOption: false,
    deleteSeries: false,
  });
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editingInvestment, setEditingInvestment] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);

  const importInputRef = useRef(null);

  const loadCloudData = async () => {
  if (!userId) return;
  setCloudLoading(true);
  setCloudError('');

  try {
    const [txRes, invRes, goalRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('user_id', userId).order('date', { ascending: true }),
      supabase.from('investments').select('*').eq('user_id', userId).order('date', { ascending: true }),
      supabase.from('goals').select('*').eq('user_id', userId).order('targetDate', { ascending: true }),
    ]);

    if (txRes.error) throw txRes.error;
    if (invRes.error) throw invRes.error;
    if (goalRes.error) throw goalRes.error;

    setTransactions((txRes.data || []).map(mapTransactionFromDb));
    setInvestments((invRes.data || []).map(mapInvestmentFromDb));
    setGoals((goalRes.data || []).map(mapGoalFromDb));
  } catch (error) {
    console.error(error);
    setCloudError(error.message || 'Erro ao carregar dados da nuvem.');
  } finally {
    setCloudLoading(false);
  }
};

  useEffect(() => {
    if (userId) loadCloudData();
  }, [userId]);

  useEffect(() => {
    const hasLocal = ['finApp_transactions', 'finApp_investments', 'finApp_goals'].some((key) => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(value) && value.length > 0;
      } catch {
        return false;
      }
    });
    setLocalDataDetected(hasLocal);
  }, []);

  const replaceCloudData = async ({ nextTransactions, nextInvestments, nextGoals }) => {
  const txPayload = (nextTransactions || []).map((item) => mapTransactionToDb(item, userId));
  const goalPayload = (nextGoals || []).map((item) => mapGoalToDb(item, userId));
  const invPayload = (nextInvestments || []).map((item) => mapInvestmentToDb(item, userId));

  const { error: deleteInvError } = await supabase.from('investments').delete().eq('user_id', userId);
  if (deleteInvError) throw deleteInvError;

  const { error: deleteGoalError } = await supabase.from('goals').delete().eq('user_id', userId);
  if (deleteGoalError) throw deleteGoalError;

  const { error: deleteTxError } = await supabase.from('transactions').delete().eq('user_id', userId);
  if (deleteTxError) throw deleteTxError;

  if (goalPayload.length) {
    const { error } = await supabase.from('goals').insert(goalPayload);
    if (error) throw error;
  }

  if (invPayload.length) {
    const { error } = await supabase.from('investments').insert(invPayload);
    if (error) throw error;
  }

  if (txPayload.length) {
    const { error } = await supabase.from('transactions').insert(txPayload);
    if (error) throw error;
  }
};

  const handleMigrateLocalData = async () => {
    if (!userId) return;

    try {
      const nextTransactions = JSON.parse(localStorage.getItem('finApp_transactions') || '[]');
      const nextInvestments = JSON.parse(localStorage.getItem('finApp_investments') || '[]');
      const nextGoals = JSON.parse(localStorage.getItem('finApp_goals') || '[]');

      if (![nextTransactions, nextInvestments, nextGoals].some((arr) => Array.isArray(arr) && arr.length > 0)) {
        window.alert('Não há dados locais para migrar.');
        return;
      }

      const confirmed = window.confirm('Migrar os dados do navegador para a nuvem? Isso substituirá os dados atuais da conta.');
      if (!confirmed) return;

      setMigrationRunning(true);
      await replaceCloudData({ nextTransactions, nextInvestments, nextGoals });
      await loadCloudData();
      localStorage.removeItem('finApp_transactions');
      localStorage.removeItem('finApp_investments');
      localStorage.removeItem('finApp_goals');
      setLocalDataDetected(false);
            window.alert('Dados locais migrados para a nuvem com sucesso.');
      setLocalDataDetected(false);
    } catch (error) {
      console.error(error);
      window.alert('Não foi possível migrar os dados locais.');
    } finally {
      setMigrationRunning(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      transactions,
      investments,
      goals,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

    link.href = url;
    link.download = `dinheiroapp-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleTriggerImport = () => {
    importInputRef.current?.click();
  };

  const handleImportBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const payload = JSON.parse(text);

      if (!payload || typeof payload !== 'object') {
        throw new Error('Arquivo inválido.');
      }

      const nextTransactions = Array.isArray(payload.transactions) ? payload.transactions : [];
      const nextInvestments = Array.isArray(payload.investments) ? payload.investments : [];
      const nextGoals = Array.isArray(payload.goals) ? payload.goals : [];

      const confirmed = window.confirm('Importar este backup substituirá os dados atuais da conta na nuvem. Deseja continuar?');
      if (!confirmed) {
        event.target.value = '';
        return;
      }

      await replaceCloudData({ nextTransactions, nextInvestments, nextGoals });
      await loadCloudData();
      window.alert('Backup importado com sucesso.');
    } catch (error) {
      console.error(error);
      window.alert(`Não foi possível importar o backup: ${error.message || error}`);
    } finally {
      event.target.value = '';
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(error);
      window.alert('Não foi possível sair da conta.');
    }
  };

  useEffect(() => {
    const root = document.getElementById('root');
    if (root) {
      root.style.maxWidth = '100%';
      root.style.margin = '0';
      root.style.padding = '0';
    }
  }, []);

  // --- LÓGICA DE DADOS ---
  const currentMonthStr = `${currentMonthDate.getFullYear()}-${String(currentMonthDate.getMonth() + 1).padStart(2, '0')}`;

  const monthlyTransactions = useMemo(() => {
    return transactions.filter(t => t.date.startsWith(currentMonthStr));
  }, [transactions, currentMonthStr]);

  const fixedTransactions = useMemo(() => {
    const base = monthlyTransactions.filter(t => t.isFixed);
    if (fixedFilterCategory === 'Todas') return base;
    if (fixedFilterCategory === 'Despesa de Terceiros') {
      return base.filter(t => t.type === 'expense' && t.isThirdParty);
    }
    return base.filter(t => t.category === fixedFilterCategory);
  }, [monthlyTransactions, fixedFilterCategory]);

  const variableTransactions = useMemo(() => {
    const base = monthlyTransactions.filter(t => !t.isFixed);
    if (variableFilterCategory === 'Todas') return base;
    if (variableFilterCategory === 'Despesa de Terceiros') {
      return base.filter(t => t.type === 'expense' && t.isThirdParty);
    }
    return base.filter(t => t.category === variableFilterCategory);
  }, [monthlyTransactions, variableFilterCategory]);

  const fixedExpenseTransactions = useMemo(() => fixedTransactions.filter(t => t.type === 'expense'), [fixedTransactions]);
  const fixedIncomeTransactions = useMemo(() => fixedTransactions.filter(t => t.type === 'income'), [fixedTransactions]);
  const variableExpenseTransactions = useMemo(() => variableTransactions.filter(t => t.type === 'expense'), [variableTransactions]);
  const variableIncomeTransactions = useMemo(() => variableTransactions.filter(t => t.type === 'income'), [variableTransactions]);

  const summary = useMemo(() => {
    const income = monthlyTransactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const expense = monthlyTransactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    const totalInvested = investments.reduce((acc, curr) => curr.operation === 'resgate' ? acc - curr.amount : acc + curr.amount, 0);
    return { income, expense, balance: income - expense, totalInvested };
  }, [monthlyTransactions, investments]);

  const suggestedDailyBudget = useMemo(() => {
    const selectedYear = currentMonthDate.getFullYear();
    const selectedMonth = currentMonthDate.getMonth();
    const today = new Date();

    let periodStart;
    if (today.getFullYear() === selectedYear && today.getMonth() === selectedMonth) {
      periodStart = today;
    } else {
      periodStart = new Date(selectedYear, selectedMonth, 1);
    }

    const periodEnd = new Date(selectedYear, selectedMonth + 1, 0);
    const calendarDaysLeft = getCalendarDaysCount(periodStart, periodEnd);
    const available = summary.balance;

    return {
      calendarDaysLeft,
      available,
      amount: calendarDaysLeft > 0 ? available / calendarDaysLeft : available,
    };
  }, [currentMonthDate, summary.balance]);

  const expensesByCategory = useMemo(() => {
    const expenses = monthlyTransactions.filter(t => t.type === 'expense');
    const categoryTotals = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});
    return Object.entries(categoryTotals).sort(([, a], [, b]) => b - a).map(([name, value]) => ({ 
      name, value, percentage: summary.expense ? (value / summary.expense) * 100 : 0 
    }));
  }, [monthlyTransactions, summary.expense]);

  const bankBalances = useMemo(() => {
    const balances = {};
    // Saldo real considerando APENAS o mês selecionado
    monthlyTransactions.forEach(t => {
      if (!t.bank) return;
      if (!balances[t.bank]) balances[t.bank] = 0;
      t.type === 'income' ? balances[t.bank] += t.amount : balances[t.bank] -= t.amount;
    });
    return Object.entries(balances).map(([bank, balance]) => ({ bank, balance })).sort((a, b) => b.balance - a.balance);
  }, [monthlyTransactions]);

  const investmentsByCategory = useMemo(() => {
    const totals = investments.reduce((acc, inv) => {
      const value = inv.operation === 'resgate' ? -inv.amount : inv.amount;
      acc[inv.category] = (acc[inv.category] || 0) + value;
      return acc;
    }, {});

    return Object.entries(totals)
      .filter(([, value]) => value > 0)
      .sort(([, a], [, b]) => b - a)
      .map(([name, value]) => ({
        name,
        value,
        percentage: summary.totalInvested > 0 ? (value / summary.totalInvested) * 100 : 0,
      }));
  }, [investments, summary.totalInvested]);

  const filteredInvestments = useMemo(() => {
    return investments.filter(i => {
      const matchesYear = invFilterYear === 'Todos' || i.date.startsWith(String(invFilterYear));
      const matchesMonth = invFilterMonth === 'Todos' || i.date.slice(5, 7) === String(invFilterMonth).padStart(2, '0');
      const matchesCategory = invFilterCategory === 'Todas' || i.category === invFilterCategory;
      return matchesYear && matchesMonth && matchesCategory;
    });
  }, [investments, invFilterYear, invFilterMonth, invFilterCategory]);

  const filteredInvestmentsTotal = useMemo(() => {
    return filteredInvestments.reduce((acc, curr) => curr.operation === 'resgate' ? acc - curr.amount : acc + curr.amount, 0);
  }, [filteredInvestments]);

  const goalsProgress = useMemo(() => {
    return goals.map(goal => {
      const saved = investments.filter(inv => inv.goalId === goal.id).reduce((acc, curr) => curr.operation === 'resgate' ? acc - curr.amount : acc + curr.amount, 0);
      const remaining = Math.max(0, goal.targetAmount - saved);
      const percentage = Math.min(100, (saved / goal.targetAmount) * 100);
      const diffDays = Math.ceil((new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24));
      return { 
        ...goal, saved, remaining, percentage, daysLeft: diffDays, 
        monthlyNeeded: (remaining > 0 && diffDays > 0) ? remaining / (diffDays / 30.44) : 0, 
        dailyNeeded: (remaining > 0 && diffDays > 0) ? remaining / diffDays : 0 
      };
    });
  }, [goals, investments]);

  // --- ACTIONS ---

  const handleAddTransaction = async (newTx, repeatMonths = 1) => {
    const seriesId = generateId();
    const payload = [];
    const count = repeatMonths <= 1 ? 1 : repeatMonths;
    const [year, month, day] = newTx.date.split('-').map(Number);
    for (let i = 0; i < count; i++) {
      const date = new Date(year, month - 1 + i, day);
      const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      payload.push({ ...newTx, id: generateId(), seriesId, date: dateStr, repeatCount: count, user_id: userId });
    }
    const { error } = await supabase.from('transactions').insert(payload);
    if (error) {
      console.error(error);
      window.alert('Não foi possível salvar o lançamento.');
      return;
    }
    await loadCloudData();
  };


  const handleUpdateTransaction = async (updatedTx, updateSeries) => {
    const repeatCount = Math.max(1, Number(updatedTx.repeatCount) || 1);
    const currentSeriesId = updatedTx.seriesId || editingTransaction.seriesId || generateId();

    const buildSeries = (baseTx, count, seriesId, existingIds = []) => {
      const [year, month, day] = baseTx.date.split('-').map(Number);
      return Array.from({ length: count }, (_, index) => {
        const date = new Date(year, month - 1 + index, day);
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return {
          ...baseTx,
          id: existingIds[index] || (index === 0 ? baseTx.id : generateId()),
          seriesId,
          date: dateStr,
          repeatCount: count,
          user_id: userId,
        };
      });
    };

    try {
      if (updateSeries && currentSeriesId) {
        const { error: deleteError } = await supabase
          .from('transactions')
          .delete()
          .eq('user_id', userId)
          .eq('seriesId', currentSeriesId)
          .gte('date', editingTransaction.date);
        if (deleteError) throw deleteError;
        const nextItems = updatedTx.isFixed
          ? buildSeries({ ...updatedTx, seriesId: currentSeriesId }, repeatCount, currentSeriesId)
          : [{ ...updatedTx, id: updatedTx.id, seriesId: currentSeriesId, repeatCount: 1, user_id: userId }];
        const { error: insertError } = await supabase.from('transactions').insert(nextItems);
        if (insertError) throw insertError;
      } else if (updatedTx.isFixed && repeatCount > 1) {
        const seriesIdToDelete = editingTransaction.seriesId || updatedTx.seriesId;
        if (seriesIdToDelete) {
          const { error: deleteError } = await supabase.from('transactions').delete().eq('user_id', userId).eq('seriesId', seriesIdToDelete);
          if (deleteError) throw deleteError;
        } else {
          const { error: deleteError } = await supabase.from('transactions').delete().eq('user_id', userId).eq('id', updatedTx.id);
          if (deleteError) throw deleteError;
        }
        const nextItems = buildSeries({ ...updatedTx, seriesId: currentSeriesId }, repeatCount, currentSeriesId);
        const { error: insertError } = await supabase.from('transactions').insert(nextItems);
        if (insertError) throw insertError;
      } else {
        const { error } = await supabase
          .from('transactions')
          .update({ ...updatedTx, repeatCount: updatedTx.isFixed ? repeatCount : 1 })
          .eq('user_id', userId)
          .eq('id', updatedTx.id);
        if (error) throw error;
      }
      await loadCloudData();
      setEditingTransaction(null);
    } catch (error) {
      console.error(error);
      window.alert('Não foi possível atualizar o lançamento.');
    }
  };
  const handleTogglePaid = async (tx) => {
    const { error } = await supabase.from('transactions').update({ isPaid: !tx.isPaid }).eq('user_id', userId).eq('id', tx.id);
    if (error) {
      console.error(error);
      window.alert('Não foi possível atualizar o pagamento.');
      return;
    }
    setTransactions(transactions.map(t => t.id === tx.id ? { ...t, isPaid: !t.isPaid } : t));
  };

  const handleSetPaidBulk = async (ids, isPaid) => {
    if (!ids?.length) return;
    const { error } = await supabase.from('transactions').update({ isPaid }).eq('user_id', userId).in('id', ids);
    if (error) {
      console.error(error);
      window.alert('Não foi possível atualizar os pagamentos selecionados.');
      return;
    }
    const idSet = new Set(ids);
    setTransactions(transactions.map(t => idSet.has(t.id) ? { ...t, isPaid } : t));
  };

  const openDeleteTransaction = (tx) => {
    const seriesCount = tx?.seriesId ? transactions.filter(t => t.seriesId === tx.seriesId).length : 0;
    setConfirmDelete({
      isOpen: true,
      id: tx.id,
      type: 'transaction',
      seriesId: tx.seriesId || null,
      showSeriesOption: Boolean(tx.isFixed && tx.seriesId && seriesCount > 1),
      deleteSeries: false,
    });
  };

  const resetDeleteDialog = () => setConfirmDelete({ isOpen: false, id: null, type: '', seriesId: null, showSeriesOption: false, deleteSeries: false });

  const executeDelete = async () => {
    try {
      if (confirmDelete.type === 'transaction') {
        if (confirmDelete.deleteSeries && confirmDelete.seriesId) {
          const { error } = await supabase.from('transactions').delete().eq('user_id', userId).eq('seriesId', confirmDelete.seriesId);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('transactions').delete().eq('user_id', userId).eq('id', confirmDelete.id);
          if (error) throw error;
        }
      } else if (confirmDelete.type === 'investment') {
        const { error } = await supabase.from('investments').delete().eq('user_id', userId).eq('id', confirmDelete.id);
        if (error) throw error;
      } else if (confirmDelete.type === 'goal') {
        const { error } = await supabase.from('goals').delete().eq('user_id', userId).eq('id', confirmDelete.id);
        if (error) throw error;
      }
      await loadCloudData();
      resetDeleteDialog();
    } catch (error) {
      console.error(error);
      window.alert('Não foi possível excluir o registro.');
    }
  };

  const getStatus = (t) => {
    if (t.isPaid) return { label: 'Pago', color: 'bg-green-100 text-green-700', icon: <CheckCircle2 size={12} /> };
    if (new Date(t.date) < new Date().setHours(0,0,0,0)) return { label: 'Atrasado', color: 'bg-red-100 text-red-700', icon: <Clock size={12} /> };
    return { label: 'Em dia', color: 'bg-orange-100 text-orange-700', icon: <Clock size={12} /> };
  };

  const flowChartData = useMemo(() => {
    const isMonth = flowPeriod === 'month';
    const count = isMonth ? new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 0).getDate() : (flowPeriod === '6m' ? 6 : 12);
    return Array.from({length: count}, (_, i) => {
      const d = isMonth ? new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth(), i + 1) : new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - count + 1 + i, 1);
      const match = d.toISOString().slice(0, isMonth ? 10 : 7);
      const txs = transactions.filter(t => t.date.startsWith(match));
      return { 
        label: d.toLocaleDateString('pt-BR', { day: isMonth ? '2-digit' : undefined, month: 'short', year: !isMonth ? '2-digit' : undefined }),
        shortLabel: isMonth ? String(i + 1).padStart(2, '0') : d.toLocaleDateString('pt-BR', { month: 'short' }),
        income: txs.filter(t => t.type === 'income').reduce((a, c) => a + c.amount, 0),
        expense: txs.filter(t => t.type === 'expense').reduce((a, c) => a + c.amount, 0)
      };
    });
  }, [flowPeriod, transactions, currentMonthDate]);

  const invChartData = useMemo(() => {
    const count = invPeriod === '6m' ? 6 : 12;
    return Array.from({length: count}, (_, i) => {
      const d = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - count + 1 + i, 1);
      const mStr = d.toISOString().slice(0, 7);
      const net = investments.filter(t => t.date.startsWith(mStr)).reduce((acc, curr) => curr.operation === 'resgate' ? acc - curr.amount : acc + curr.amount, 0);
      return { label: d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), shortLabel: d.toLocaleDateString('pt-BR', { month: 'short' }), amount: net };
    });
  }, [invPeriod, investments, currentMonthDate]);

  const prevMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + 1, 1));
  };

  const forecastDataArr = useMemo(() => {
    return MONTHS.map((name, i) => {
      const mStr = `${forecastYear}-${String(i + 1).padStart(2, '0')}`;
      const fixed = transactions.filter(t => t.isFixed && t.date.startsWith(mStr));
      const inc = fixed.filter(t => t.type === 'income').reduce((a, c) => a + c.amount, 0);
      const exp = fixed.filter(t => t.type === 'expense').reduce((a, c) => a + c.amount, 0);
      return { monthName: name, fixedIncome: inc, fixedExpense: exp, balance: inc - exp };
    });
  }, [transactions, forecastYear]);

  // --- UI COMPONENTS ---
  return (
    <>
      <style>{`
        :root, #root, html, body {
          width: 100% !important;
          max-width: 100% !important;
          min-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
        }

        body {
          overflow-x: hidden !important;
          background: #f8fafc !important;
        }
      `}</style>

      <div className="min-h-screen w-full bg-gray-50 font-sans text-gray-800">
      
      {/* Sidebar desktop */}
      <nav className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-800 bg-slate-950 text-slate-300 shadow-2xl md:flex">
        <div className="flex items-center gap-3 border-b border-slate-800 bg-slate-950 px-6 py-7 text-xl font-semibold text-white">
          <PieChart className="text-blue-400" /> DinheiroApp
        </div>
        <div className="flex flex-1 flex-col gap-2 px-4 py-4">
          <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Home size={20} />} label="Dashboard" />
          <NavItem active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={<Wallet size={20} />} label="Lançamentos" />
          <NavItem active={activeTab === 'investments'} onClick={() => setActiveTab('investments')} icon={<Landmark size={20} />} label="Investimentos" />
          <NavItem active={activeTab === 'goals'} onClick={() => setActiveTab('goals')} icon={<Target size={20} />} label="Metas" />
          <NavItem active={activeTab === 'forecast'} onClick={() => setActiveTab('forecast')} icon={<CalendarDays size={20} />} label="Previsão" />
        </div>
      </nav>

      {/* Bottom nav mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex w-full border-t border-slate-800 bg-slate-900 text-slate-300 shadow-2xl md:hidden">
        <div className="flex w-full gap-1 px-2 py-2">
          <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Home size={20} />} label="Dashboard" />
          <NavItem active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={<Wallet size={20} />} label="Lançamentos" />
          <NavItem active={activeTab === 'investments'} onClick={() => setActiveTab('investments')} icon={<Landmark size={20} />} label="Investimentos" />
          <NavItem active={activeTab === 'goals'} onClick={() => setActiveTab('goals')} icon={<Target size={20} />} label="Metas" />
          <NavItem active={activeTab === 'forecast'} onClick={() => setActiveTab('forecast')} icon={<CalendarDays size={20} />} label="Previsão" />
        </div>
      </nav>

      {/* Main Content */}
      <main className="min-h-screen w-full overflow-x-hidden bg-gray-50 p-4 pb-24 md:ml-60 md:w-[calc(100%-15rem)] md:p-6 md:pb-8 lg:p-8">
        
        <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-6">
          <h2 className="text-xl font-semibold text-gray-800 sm:text-2xl">
            {activeTab === 'dashboard' ? 'Visão Geral' : activeTab === 'transactions' ? 'Lançamentos De Caixa' : activeTab === 'investments' ? 'Meus Investimentos' : activeTab === 'goals' ? 'Minhas Metas' : 'Previsão Futura'}
          </h2>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
            <div className={`flex w-full flex-col gap-2 ${activeTab === 'dashboard' || activeTab === 'transactions' ? 'lg:w-auto lg:flex-row lg:items-center lg:justify-end' : 'sm:w-auto sm:flex-row'}`}>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  Exportar backup
                </button>
                <button
                  type="button"
                  onClick={handleTriggerImport}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  Importar backup
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Sair
                </button>
              </div>

              {(activeTab === 'dashboard' || activeTab === 'transactions') && (
                <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 shadow-inner sm:w-auto sm:min-w-[300px] sm:justify-start">
                  <button onClick={prevMonth} className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-200 hover:text-blue-600">&larr;</button>
                  <div className="flex min-w-0 flex-1 items-center justify-center gap-1 font-semibold text-gray-700 sm:min-w-[140px] sm:flex-none">
                    <select value={currentMonthDate.getMonth()} onChange={(e) => setCurrentMonthDate(new Date(currentMonthDate.getFullYear(), Number(e.target.value), 1))} className="min-w-0 bg-transparent text-right outline-none">
                      {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                    </select>
                    <span>/</span>
                    <select value={currentMonthDate.getFullYear()} onChange={(e) => setCurrentMonthDate(new Date(Number(e.target.value), currentMonthDate.getMonth(), 1))} className="min-w-0 bg-transparent text-left outline-none">
                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <button onClick={nextMonth} className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-200 hover:text-blue-600">&rarr;</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {cloudLoading && <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">Carregando dados da nuvem...</div>}
        {!cloudLoading && cloudError && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{cloudError}</div>}
        {!cloudLoading && localDataDetected && <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800 md:flex-row md:items-center md:justify-between"><span>Encontramos dados locais neste navegador. Você pode migrá-los para a nuvem.</span><button type="button" onClick={handleMigrateLocalData} disabled={migrationRunning} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60">{migrationRunning ? 'Migrando...' : 'Migrar dados locais'}</button></div>}

        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              <SummaryCard title="Saldo do Mês" amount={summary.balance} type={summary.balance >= 0 ? 'positive' : 'negative'} icon={<Wallet className="text-green-500" />} />
              <SummaryCard title="Receitas" amount={summary.income} type="positive" icon={<ArrowUpCircle className="text-green-500" />} />
              <SummaryCard title="Despesas" amount={summary.expense} type="negative" icon={<ArrowDownCircle className="text-red-500" />} />
              <SummaryCard title="Total Investido" amount={summary.totalInvested} type="neutral" icon={<TrendingUp className="text-blue-500" />} />
              <SummaryCard title={`Gasto Máx./Dia${suggestedDailyBudget.calendarDaysLeft > 0 ? ` (${suggestedDailyBudget.calendarDaysLeft} dias)` : ''}}`} amount={suggestedDailyBudget.amount} type={suggestedDailyBudget.amount >= 0 ? 'neutral' : 'negative'} icon={<CalendarDays className="text-violet-500" />} helper={suggestedDailyBudget.calendarDaysLeft > 0 ? 'Com base no saldo restante e nos dias corridos do mês.' : 'Sem dias restantes neste mês.'} />
            </div>

            {/* GRÁFICOS ORIGINAIS */}
            <div className="relative rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex justify-between items-center mb-8">
                <h3 className="font-bold flex items-center gap-2"><BarChart3 size={18} className="text-blue-500" /> Fluxo de Caixa</h3>
                <div className="flex bg-gray-100 p-1 rounded-lg border text-xs font-bold">
                  {['month', '6m', '1y'].map(p => <button key={p} onClick={() => setFlowPeriod(p)} className={`px-4 py-1 rounded-md transition-all ${flowPeriod === p ? 'bg-white shadow text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>{p === 'month' ? 'Mês' : p === '6m' ? '6 Meses' : '1 Ano'}</button>)}
                </div>
              </div>
              <div className="flex h-56 items-end justify-between gap-1 overflow-x-auto border-b border-gray-100 pb-6 no-scrollbar">
                {flowChartData.map((d, i) => {
                  const max = Math.max(...flowChartData.map(v => Math.max(v.income, v.expense)), 1);
                  return (
                    <div key={i} className="flex-1 min-w-[20px] flex items-end justify-center gap-px h-full group relative cursor-pointer" onMouseEnter={() => setFlowHover(d)} onMouseLeave={() => setFlowHover(null)}>
                      <div className="bg-green-400 w-1/2 rounded-t-sm transition-all group-hover:bg-green-500" style={{ height: `${Math.sqrt(d.income / max) * 100}%` }}></div>
                      <div className="bg-red-400 w-1/2 rounded-t-sm transition-all group-hover:bg-red-500" style={{ height: `${Math.sqrt(d.expense / max) * 100}%` }}></div>
                      <span className="absolute -bottom-6 text-[10px] text-gray-400 font-medium">{d.shortLabel}</span>
                    </div>
                  );
                })}
              </div>
              {flowHover && <ChartTooltip label={flowHover.label} v1={flowHover.income} v2={flowHover.expense} l1="Receitas" l2="Despesas" />}
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
              <div className="relative rounded-2xl border border-gray-100 bg-white p-5 shadow-sm xl:col-span-7">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="font-bold flex items-center gap-2"><TrendingUp size={18} className="text-blue-500" /> Histórico de Aportes</h3>
                  <div className="flex bg-gray-100 p-1 rounded-lg border text-xs font-bold">
                    {['6m', '1y'].map(p => <button key={p} onClick={() => setInvPeriod(p)} className={`px-4 py-1 rounded-md transition-all ${invPeriod === p ? 'bg-white shadow text-blue-600' : 'text-gray-400'}`}>{p === '6m' ? '6 Meses' : '1 Ano'}</button>)}
                  </div>
                </div>
                <div className="flex h-56 items-end justify-between gap-3 overflow-x-auto border-b border-gray-100 pb-6 no-scrollbar">
                  {invChartData.map((d, i) => {
                    const max = Math.max(...invChartData.map(v => Math.abs(v.amount)), 1);
                    return (
                      <div key={i} className="flex-1 min-w-[40px] flex flex-col justify-end items-center h-full group cursor-pointer" onMouseEnter={() => setInvHover(d)} onMouseLeave={() => setInvHover(null)}>
                        <div className="bg-blue-500 w-full rounded-t-md transition-all group-hover:bg-blue-600" style={{ height: `${Math.sqrt(Math.abs(d.amount) / max) * 100}%` }}></div>
                        <span className="text-[10px] font-medium text-gray-400 mt-4">{d.shortLabel}</span>
                      </div>
                    );
                  })}
                </div>
                {invHover && <ChartTooltip label={invHover.label} v1={invHover.amount} l1="Líquido Investido" />}
              </div>

              <div className="xl:col-span-5">
                <DashboardBox title="Saldo por Contas/Bancos" icon={<Building2 className="text-teal-500" />}>
                {bankBalances.map(b => (
                  <div key={b.bank} className="flex justify-between items-center p-3 border-b border-gray-50 last:border-0">
                    <span className="font-medium text-gray-600">{b.bank}</span>
                    <span className={`font-bold ${b.balance >= 0 ? 'text-green-600' : 'text-red-500'}`}>{formatCurrency(b.balance)}</span>
                  </div>
                ))}
                </DashboardBox>
              </div>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-3">
              <DashboardBox title="Despesas por Categoria" icon={<PieChart className="text-red-400" />}>
                {expensesByCategory.length > 0 ? expensesByCategory.map(c => (
                  <div key={c.name} className="mb-4">
                    <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">{c.name}</span><span className="font-bold">{formatCurrency(c.value)}</span></div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden"><div className="bg-red-400 h-full" style={{ width: `${c.percentage}%` }}></div></div>
                  </div>
                )) : <p className="text-sm text-gray-400">Nenhuma despesa neste mês.</p>}
              </DashboardBox>

              <DashboardBox title="Investimentos por Categoria" icon={<Landmark className="text-indigo-500" />}>
                {investmentsByCategory.length > 0 ? investmentsByCategory.map(c => (
                  <div key={c.name} className="mb-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{c.name}</span>
                      <span className="font-bold">{formatCurrency(c.value)}</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-indigo-500 h-full" style={{ width: `${c.percentage}%` }}></div>
                    </div>
                  </div>
                )) : <p className="text-sm text-gray-400">Nenhum investimento registrado.</p>}
              </DashboardBox>

              <DashboardBox title="Resumo das Metas" icon={<Target className="text-green-500" />}>
                {goalsProgress.slice(0, 3).length > 0 ? goalsProgress.slice(0, 3).map(g => (
                  <div key={g.id} className="mb-5">
                    <div className="flex justify-between text-xs font-bold mb-1"><span>{g.name}</span><span>{g.percentage.toFixed(0)}%</span></div>
                    <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden shadow-inner"><div className="bg-blue-600 h-full" style={{ width: `${g.percentage}%` }}></div></div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1 uppercase font-bold"><span>Guardado: {formatCurrency(g.saved)}</span><span>Falta: {formatCurrency(g.remaining)}</span></div>
                  </div>
                )) : <p className="text-sm text-gray-400">Nenhuma meta criada.</p>}
              </DashboardBox>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <TransactionForm onSave={handleAddTransaction} />

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-blue-100 bg-blue-50 p-4 md:flex-row md:items-center md:justify-between">
                <span className="font-bold text-blue-900">Contas Fixas e Parcelas</span>
                <select value={fixedFilterCategory} onChange={e => setFixedFilterCategory(e.target.value)} className="w-full rounded-lg border bg-white p-2 text-xs font-bold md:w-auto">{TRANSACTION_FILTER_OPTIONS.map(c => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="space-y-4 p-4">
                <div className="overflow-hidden rounded-2xl border border-red-100 bg-red-50/40">
                  <div className="border-b border-red-100 bg-red-50 px-4 py-3 font-semibold text-red-700">Despesas Fixas e Parcelas</div>
                  <TransactionTable data={fixedExpenseTransactions} onEdit={setEditingTransaction} onDelete={openDeleteTransaction} onTogglePaid={handleTogglePaid} onTogglePaidBulk={handleSetPaidBulk} getStatus={getStatus} isFixed />
                </div>
                <div className="overflow-hidden rounded-2xl border border-green-100 bg-green-50/40">
                  <div className="border-b border-green-100 bg-green-50 px-4 py-3 font-semibold text-green-700">Receitas Fixas e Parcelas</div>
                  <TransactionTable data={fixedIncomeTransactions} onEdit={setEditingTransaction} onDelete={openDeleteTransaction} onTogglePaid={handleTogglePaid} onTogglePaidBulk={handleSetPaidBulk} getStatus={getStatus} isFixed />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b bg-gray-50 p-4 md:flex-row md:items-center md:justify-between">
                <span className="font-bold text-gray-700">Lançamentos Avulsos e Diários</span>
                <select value={variableFilterCategory} onChange={e => setVariableFilterCategory(e.target.value)} className="w-full rounded-lg border bg-white p-2 text-xs font-bold md:w-auto">{TRANSACTION_FILTER_OPTIONS.map(c => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="space-y-4 p-4">
                <div className="overflow-hidden rounded-2xl border border-red-100 bg-red-50/40">
                  <div className="border-b border-red-100 bg-red-50 px-4 py-3 font-semibold text-red-700">Despesas Avulsas e Diárias</div>
                  <TransactionTable data={variableExpenseTransactions} onEdit={setEditingTransaction} onDelete={openDeleteTransaction} />
                </div>
                <div className="overflow-hidden rounded-2xl border border-green-100 bg-green-50/40">
                  <div className="border-b border-green-100 bg-green-50 px-4 py-3 font-semibold text-green-700">Receitas Avulsas e Diárias</div>
                  <TransactionTable data={variableIncomeTransactions} onEdit={setEditingTransaction} onDelete={openDeleteTransaction} />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'investments' && (
          <div className="space-y-6 animate-in fade-in">
            <InvestmentForm goals={goals} onSave={async (inv) => { const payload = { ...inv, id: generateId(), user_id: userId }; const { error } = await supabase.from('investments').insert(payload); if (error) { console.error(error); window.alert('Não foi possível salvar o investimento.'); return; } await loadCloudData(); }} />
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
               <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                 <div>
                   <h3 className="font-bold text-xl">Carteira de Ativos</h3>
                   <p className="mt-1 text-sm font-medium text-gray-500">Total filtrado: <span className={`font-bold ${filteredInvestmentsTotal >= 0 ? 'text-blue-600' : 'text-red-500'}`}>{formatCurrency(filteredInvestmentsTotal)}</span></p>
                 </div>
                 <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-gray-50 p-2 px-3">
                    <span className="text-xs font-bold text-gray-400 uppercase">Ano:</span>
                    <select value={invFilterYear} onChange={e => setInvFilterYear(e.target.value)} className="bg-transparent font-bold text-sm outline-none cursor-pointer">
                      <option>Todos</option>{YEARS.map(y => <option key={y}>{y}</option>)}
                    </select>
                    <span className="ml-2 text-xs font-bold text-gray-400 uppercase">Mês:</span>
                    <select value={invFilterMonth} onChange={e => setInvFilterMonth(e.target.value)} className="bg-transparent font-bold text-sm outline-none cursor-pointer">
                      <option value="Todos">Todos</option>{MONTHS.map((m, idx) => <option key={m} value={String(idx + 1).padStart(2, '0')}>{m}</option>)}
                    </select>
                    <span className="ml-2 text-xs font-bold text-gray-400 uppercase">Categoria:</span>
                    <select value={invFilterCategory} onChange={e => setInvFilterCategory(e.target.value)} className="bg-transparent font-bold text-sm outline-none cursor-pointer">
                      <option value="Todas">Todas</option>{INVESTMENT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                 </div>
               </div>
               <div className="space-y-3">
                 {filteredInvestments.length === 0 && (
                   <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm font-medium text-gray-400">
                     Nenhum investimento encontrado para o filtro selecionado.
                   </div>
                 )}
                 {filteredInvestments.map(i => (
                   <div key={i.id} className="group flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 transition-all hover:border-blue-400 md:flex-row md:items-center md:justify-between">
                     <div className="flex items-center gap-4">
                       <div className={`p-3 rounded-xl ${i.operation === 'resgate' ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-600'}`}>{i.operation === 'resgate' ? <ArrowDownCircle /> : <ArrowUpCircle />}</div>
                       <div>
                         <div className="flex items-center gap-2">
                           <p className="font-bold text-gray-800">{i.description}</p>
                           {i.notes && <InfoIcon tooltip={i.notes} />}
                         </div>
                         <p className="text-[10px] font-bold text-gray-400 uppercase">{i.category} • {formatDate(i.date)}</p>
                       </div>
                     </div>
                     <div className="flex items-center gap-6">
                       <div className="text-right">
                         <p className={`font-bold ${i.operation === 'resgate' ? 'text-red-500' : 'text-blue-600'}`}>{i.operation === 'resgate' ? '-' : '+'}{formatCurrency(i.amount)}</p>
                         {i.goalId && <span className="text-[9px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase">Meta: {goals.find(g => g.id === i.goalId)?.name}</span>}
                       </div>
                       <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button onClick={() => setEditingInvestment(i)} className="p-2 hover:bg-gray-100 rounded-lg text-blue-500"><Edit2 size={16} /></button>
                         <button onClick={() => setConfirmDelete({ isOpen: true, id: i.id, type: 'investment', seriesId: null, showSeriesOption: false, deleteSeries: false })} className="p-2 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={16} /></button>
                       </div>
                     </div>
                   </div>
                 ))}
               </div>
            </div>
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-6 animate-in fade-in">
             <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-indigo-900 p-6 text-white shadow-xl md:flex-row md:items-center md:justify-between">
                <div className="z-10">
                  <h3 className="text-2xl font-semibold mb-1">Minhas Metas</h3>
                  <p className="text-sm text-indigo-200/80">Acompanhe seu progresso real</p>
                </div>
                <div className="z-10 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-2 px-4 backdrop-blur-md">
                  <span className="text-xs font-bold uppercase text-indigo-300">Ano:</span>
                  <select value={goalFilterYear} onChange={e => setGoalFilterYear(e.target.value)} className="bg-transparent font-bold outline-none cursor-pointer text-white">
                    <option className="text-gray-800">Todos</option>{YEARS.map(y => <option key={y} className="text-gray-800">{y}</option>)}
                  </select>
                </div>
             </div>
             
             <GoalForm onSave={async (g) => { const payload = { ...g, id: generateId(), user_id: userId }; const { error } = await supabase.from('goals').insert(payload); if (error) { console.error(error); window.alert('Não foi possível salvar a meta.'); return; } await loadCloudData(); }} />
             
             <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 2xl:grid-cols-3">
               {goalsProgress.filter(g => goalFilterYear === 'Todos' || g.targetDate.startsWith(goalFilterYear)).map(g => (
                 <div key={g.id} className="group relative rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md">
                    <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditingGoal(g)} className="p-3 bg-gray-50 border rounded-2xl hover:text-blue-600 transition-all"><Edit2 size={16} /></button>
                      <button onClick={() => setConfirmDelete({ isOpen: true, id: g.id, type: 'goal', seriesId: null, showSeriesOption: false, deleteSeries: false })} className="p-3 bg-gray-50 border rounded-2xl hover:text-red-500 transition-all"><Trash2 size={16} /></button>
                    </div>
                    <h4 className="mb-5 pr-12 text-lg font-semibold text-slate-800">{g.name}</h4>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-[11px] font-bold mb-2 uppercase text-gray-400">
                          <span className="text-indigo-600">GUARDADO: {formatCurrency(g.saved)}</span>
                          <span>ALVO: {formatCurrency(g.targetAmount)}</span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100 shadow-inner"><div className="bg-blue-600 h-full transition-all duration-1000 rounded-full" style={{ width: `${g.percentage}%` }}></div></div>
                      </div>
                      <div className="grid grid-cols-1 gap-2 rounded-2xl border border-gray-100 bg-gray-50 p-3 text-center shadow-inner sm:grid-cols-2">
                        <div><p className="text-[10px] font-bold text-gray-400 uppercase mb-1">MENSAL</p><p className="font-bold text-lg text-slate-800">{formatCurrency(g.monthlyNeeded)}</p></div>
                        <div className="border-l"><p className="text-[10px] font-bold text-gray-400 uppercase mb-1">DIÁRIO</p><p className="font-bold text-lg text-slate-800">{formatCurrency(g.dailyNeeded)}</p></div>
                      </div>
                      <p className="text-center text-[10px] font-bold text-gray-400 uppercase pt-4 border-t border-gray-50">Vence em: {formatDate(g.targetDate)} ({g.daysLeft} dias)</p>
                    </div>
                 </div>
               ))}
             </div>
          </div>
        )}

        {activeTab === 'forecast' && (
          <div className="space-y-10 animate-in fade-in">
            <div className="relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-purple-900 p-6 text-white shadow-2xl md:flex-row md:items-center md:justify-between">
               <div className="z-10">
                 <h3 className="mb-1 text-3xl font-semibold">Previsão {forecastYear}</h3>
                 <p className="text-sm text-purple-200/80">Baseado em lançamentos fixos recorrentes</p>
               </div>
               <select value={forecastYear} onChange={e => setForecastYear(Number(e.target.value))} className="z-10 rounded-2xl bg-white/20 px-5 py-3 text-lg font-semibold text-white outline-none transition-all hover:bg-white/30">
                  {YEARS.map(y => <option key={y} value={y} className="text-gray-900">{y}</option>)}
               </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {forecastDataArr.map(m => (
                <div key={m.monthName} className="flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-5 transition-all hover:shadow-md">
                  <h4 className="mb-4 border-b border-gray-100 pb-3 text-base font-semibold text-gray-800">{m.monthName}</h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span>Receitas Fixas</span><span className="text-green-500">+{formatCurrency(m.fixedIncome)}</span></div>
                    <div className="flex justify-between"><span>Despesas Fixas</span><span className="text-red-400">-{formatCurrency(m.fixedExpense)}</span></div>
                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 text-base font-semibold">
                      <span className="text-xs text-gray-500">Saldo</span>
                      <span className={m.balance >= 0 ? 'text-green-600' : 'text-red-600'}>{formatCurrency(m.balance)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* --- MODAIS --- */}
      {editingTransaction && <EditModal data={editingTransaction} onSave={handleUpdateTransaction} onClose={() => setEditingTransaction(null)} type="transaction" />}
      {editingInvestment && <EditModal data={editingInvestment} onSave={async (updated) => { const { error } = await supabase.from('investments').update(updated).eq('user_id', userId).eq('id', updated.id); if (error) { console.error(error); window.alert('Não foi possível atualizar o investimento.'); return; } await loadCloudData(); setEditingInvestment(null); }} onClose={() => setEditingInvestment(null)} type="investment" goals={goals} />}
      {editingGoal && <EditModal data={editingGoal} onSave={async (updated) => { const { error } = await supabase.from('goals').update(updated).eq('user_id', userId).eq('id', updated.id); if (error) { console.error(error); window.alert('Não foi possível atualizar a meta.'); return; } await loadCloudData(); setEditingGoal(null); }} onClose={() => setEditingGoal(null)} type="goal" />}

      {confirmDelete.isOpen && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 backdrop-blur-md text-center">
          <div className="bg-white rounded-[40px] p-10 max-w-sm w-full shadow-2xl animate-in zoom-in duration-300">
            <Trash2 size={48} className="mx-auto text-red-500 mb-6" />
            <h3 className="text-2xl font-bold mb-2">Remover?</h3>
            <p className="text-gray-400 mb-10 text-sm font-bold uppercase tracking-widest">Esta ação é irreversível.</p>
            {confirmDelete.type === 'transaction' && confirmDelete.showSeriesOption && (
              <label className="mb-6 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-left text-sm text-blue-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmDelete.deleteSeries}
                  onChange={(e) => setConfirmDelete(prev => ({ ...prev, deleteSeries: e.target.checked }))}
                  className="h-4 w-4 rounded border-blue-300 text-blue-600"
                />
                <span>Excluir a série inteira deste lançamento fixo</span>
              </label>
            )}
            <div className="flex gap-4">
              <button onClick={resetDeleteDialog} className="flex-1 py-4 bg-gray-100 text-gray-500 font-bold rounded-2xl hover:bg-gray-200 transition-all uppercase text-xs">Sair</button>
              <button onClick={executeDelete} className="flex-1 py-4 bg-red-500 text-white font-bold rounded-2xl hover:bg-red-600 transition-all shadow-xl uppercase text-xs">Apagar</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}

// --- SUB-COMPONENTES ---

function NavItem({ active, icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-3 text-center transition-all duration-200 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-4 md:py-3.5 ${active ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="truncate text-[10px] font-medium md:text-sm">{label}</span>
    </button>
  );
}

function SummaryCard({ title, amount, type, icon, helper }) {
  const colors = {
    positive: 'border-green-100 bg-green-50/70 text-green-700',
    negative: 'border-red-100 bg-red-50/70 text-red-700',
    neutral: 'border-blue-100 bg-blue-50/70 text-blue-700'
  };

  return (
    <div className={`rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${colors[type]}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span className="block text-xs font-medium text-gray-500">{title}</span>
          {helper && <span className="mt-1 block text-[10px] leading-4 text-gray-400">{helper}</span>}
        </div>
        <span className="opacity-90">{icon}</span>
      </div>
      <div className="text-xl font-semibold tracking-tight md:text-[28px]">{formatCurrency(amount)}</div>
    </div>
  );
}

function DashboardBox({ title, icon, children }) {
  return (
    <div className="flex h-full min-h-[260px] flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:shadow-md">
      <h3 className="mb-4 flex items-center gap-3 text-base font-semibold text-gray-800">{icon} {title}</h3>
      <div className="flex-1 overflow-y-auto pr-1">{children}</div>
    </div>
  );
}

function ChartSection({ title, period, setPeriod, options, icon, children }) {
  return (
    <div className="bg-white p-8 rounded-[40px] shadow-sm border border-gray-100 relative hover:shadow-xl transition-all duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-10 gap-4">
        <h3 className="font-bold text-lg uppercase tracking-widest flex items-center gap-3 text-slate-800">{icon} {title}</h3>
        <div className="flex bg-gray-50 p-1.5 rounded-xl border border-gray-100 text-[10px] font-bold shadow-inner">
          {options.map(p => <button key={p} onClick={() => setPeriod(p)} className={`px-5 py-2 rounded-xl uppercase transition-all tracking-widest ${period === p ? 'bg-white shadow-md text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}>{p}</button>)}
        </div>
      </div>
      <div className="px-2">{children}</div>
    </div>
  );
}

function ChartTooltip({ label, v1, v2, l1, l2 }) {
  return (
    <div className="absolute left-1/2 top-20 z-20 min-w-[220px] max-w-[90%] -translate-x-1/2 rounded-2xl border border-white/10 bg-slate-900/95 p-4 text-xs text-white shadow-2xl backdrop-blur-md">
      <p className="mb-3 border-b border-white/10 pb-2 text-center font-semibold text-blue-300">{label}</p>
      <div className="space-y-2">
        <div className="flex justify-between"><span>{l1}:</span><strong className="text-green-400">{formatCurrency(v1)}</strong></div>
        {l2 && <div className="flex justify-between"><span>{l2}:</span><strong className="text-red-400">{formatCurrency(v2)}</strong></div>}
      </div>
    </div>
  );
}

function InfoIcon({ tooltip }) {
  return (
    <div className="group relative inline-block">
      <Info size={16} className="cursor-help text-gray-400 transition-colors hover:text-blue-500" />
      <div className="absolute bottom-full left-1/2 z-50 mb-3 hidden w-56 -translate-x-1/2 rounded-xl border border-white/10 bg-slate-800 p-3 text-[11px] font-medium leading-relaxed text-white shadow-2xl group-hover:block">
        {tooltip}
        <div className="absolute left-1/2 top-full -translate-x-1/2 border-8 border-transparent border-t-slate-800"></div>
      </div>
    </div>
  );
}


function TransactionTable({ data, onEdit, onDelete, onTogglePaid, onTogglePaidBulk, getStatus, isFixed }) {
  const [dateFilter, setDateFilter] = useState('Todas');
  const [descriptionFilter, setDescriptionFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [sortConfig, setSortConfig] = useState({ key: '', direction: '' });

  const dateOptions = useMemo(() => ['Todas', ...Array.from(new Set(data.map(item => item.date))).sort()], [data]);
  const descriptionOptions = useMemo(() => ['Todos', ...Array.from(new Set(data.map(item => item.description))).sort((a, b) => a.localeCompare(b, 'pt-BR'))], [data]);

  const filteredData = useMemo(() => {
    return data.filter(item => {
      if (dateFilter !== 'Todas' && item.date !== dateFilter) return false;
      if (descriptionFilter !== 'Todos' && item.description !== descriptionFilter) return false;
      if (isFixed && statusFilter !== 'Todos') {
        const status = getStatus ? getStatus(item)?.label : '';
        if (status !== statusFilter) return false;
      }
      return true;
    });
  }, [data, dateFilter, descriptionFilter, isFixed, statusFilter, getStatus]);

  const sortedData = useMemo(() => {
    const list = [...filteredData];
    if (!sortConfig.key || !sortConfig.direction) return list;

    const direction = sortConfig.direction === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (sortConfig.key === 'date') {
        return a.date.localeCompare(b.date) * direction;
      }

      if (sortConfig.key === 'description') {
        return a.description.localeCompare(b.description, 'pt-BR') * direction;
      }

      if (sortConfig.key === 'amount') {
        return (a.amount - b.amount) * direction;
      }

      if (sortConfig.key === 'status') {
        const aStatus = getStatus ? (getStatus(a)?.label || '') : '';
        const bStatus = getStatus ? (getStatus(b)?.label || '') : '';
        return aStatus.localeCompare(bStatus, 'pt-BR') * direction;
      }

      return 0;
    });

    return list;
  }, [filteredData, sortConfig, getStatus]);

  const total = sortedData.reduce((acc, item) => acc + item.amount, 0);
  const baseType = sortedData[0]?.type || data[0]?.type;
  const totalClass = baseType === 'income' ? 'text-green-600' : baseType === 'expense' ? 'text-red-500' : 'text-slate-700';
  const allFilteredPaid = isFixed && sortedData.length > 0 && sortedData.every(item => item.isPaid);
  const someFilteredPaid = isFixed && sortedData.some(item => item.isPaid) && !allFilteredPaid;

  const FilterSelect = ({ value, onChange, options, allLabel='Todos' }) => (
    <select
      value={value}
      onChange={onChange}
      className="ml-2 max-w-[130px] rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium normal-case text-gray-500 outline-none"
      title={`Filtrar ${allLabel.toLowerCase()}`}
    >
      {options.map(option => (
        <option key={option} value={option}>{option === 'Todas' ? 'Todas' : option === 'Todos' ? allLabel : option}</option>
      ))}
    </select>
  );

  const toggleSort = (key, direction) => {
    setSortConfig(current => {
      if (current.key === key && current.direction === direction) {
        return { key: '', direction: '' };
      }
      return { key, direction };
    });
  };

  const SortButtons = ({ columnKey }) => {
    const isAsc = sortConfig.key === columnKey && sortConfig.direction === 'asc';
    const isDesc = sortConfig.key === columnKey && sortConfig.direction === 'desc';

    return (
      <div className="ml-2 flex items-center gap-1 normal-case">
        <button
          type="button"
          onClick={() => toggleSort(columnKey, 'asc')}
          className={`rounded px-1 py-0.5 text-[11px] transition-colors ${isAsc ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'}`}
          title="Ordem crescente"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => toggleSort(columnKey, 'desc')}
          className={`rounded px-1 py-0.5 text-[11px] transition-colors ${isDesc ? 'bg-blue-100 text-blue-700' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'}`}
          title="Ordem decrescente"
        >
          ↓
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col">
      <div className="hidden max-h-[340px] overflow-y-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-medium uppercase text-gray-500">
            <tr>
              <th className="px-6 py-4">
                <div className="flex items-center">
                  <span>Data</span>
                  <FilterSelect value={dateFilter} onChange={e => setDateFilter(e.target.value)} options={dateOptions} allLabel="Todas" />
                  <SortButtons columnKey="date" />
                </div>
              </th>
              <th className="px-6 py-4">
                <div className="flex items-center">
                  <span>Lançamento e detalhes</span>
                  <FilterSelect value={descriptionFilter} onChange={e => setDescriptionFilter(e.target.value)} options={descriptionOptions} allLabel="Todos" />
                  <SortButtons columnKey="description" />
                </div>
              </th>
              <th className="px-6 py-4">
                <div className="flex items-center">
                  <span>Valor</span>
                  <SortButtons columnKey="amount" />
                </div>
              </th>
              {isFixed && (
                <th className="px-6 py-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span>Pagamento</span>
                    <FilterSelect value={statusFilter} onChange={e => setStatusFilter(e.target.value)} options={['Todos', 'Pago', 'Atrasado', 'Em dia']} allLabel="Todos" />
                    <SortButtons columnKey="status" />
                    <input
                      ref={el => { if (el) el.indeterminate = someFilteredPaid; }}
                      type="checkbox"
                      checked={allFilteredPaid}
                      onChange={(e) => onTogglePaidBulk && onTogglePaidBulk(sortedData.map(item => item.id), e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-gray-300 text-blue-600"
                      title={allFilteredPaid ? 'Desmarcar todos' : 'Marcar todos'}
                    />
                  </div>
                </th>
              )}
              <th className="px-6 py-4 text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white/70">
            {sortedData.length === 0 && (
              <tr><td colSpan={isFixed ? 5 : 4} className="px-6 py-12 text-center text-sm text-gray-400">Nenhum dado encontrado.</td></tr>
            )}
            {sortedData.map(t => {
              const status = isFixed ? getStatus(t) : null;
              return (
                <tr key={t.id} className="transition-colors hover:bg-blue-50/40">
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{formatDate(t.date)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="font-medium text-gray-800">{t.description}</div>
                      {t.notes && <InfoIcon tooltip={t.notes} />}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5">{t.category}</span>
                      {t.bank && <span>{t.bank}</span>}
                      {t.paymentMethod && <span className="flex items-center gap-1"><CreditCard size={12} /> {t.paymentMethod}</span>}
                      {t.isThirdParty && <span className="rounded-md bg-red-50 px-2 py-0.5 text-red-500">Terceiro</span>}
                    </div>
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                  </td>
                  {isFixed && status && (
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <input type="checkbox" checked={t.isPaid} onChange={() => onTogglePaid(t)} className="h-5 w-5 cursor-pointer rounded border-gray-300 text-blue-600" />
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.color}`}>{status.label}</span>
                      </div>
                    </td>
                  )}
                  <td className="px-6 py-4">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => onEdit(t)} className="rounded-lg p-2 text-blue-500 transition-colors hover:bg-blue-50" aria-label="Editar"><Edit2 size={16} /></button>
                      <button onClick={() => onDelete(t)} className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50" aria-label="Excluir"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="max-h-[340px] space-y-3 overflow-y-auto p-4 md:hidden">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
            {dateOptions.map(option => <option key={option} value={option}>{option === 'Todas' ? 'Todas as datas' : formatDate(option)}</option>)}
          </select>
          <select value={descriptionFilter} onChange={e => setDescriptionFilter(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
            {descriptionOptions.map(option => <option key={option} value={option}>{option === 'Todos' ? 'Todos os lançamentos' : option}</option>)}
          </select>
          {isFixed && <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 sm:col-span-2">
            {['Todos', 'Pago', 'Atrasado', 'Em dia'].map(option => <option key={option} value={option}>{option === 'Todos' ? 'Todos os status' : option}</option>)}
          </select>}
          <select
            value={sortConfig.key ? `${sortConfig.key}:${sortConfig.direction}` : ''}
            onChange={e => {
              const value = e.target.value;
              if (!value) return setSortConfig({ key: '', direction: '' });
              const [key, direction] = value.split(':');
              setSortConfig({ key, direction });
            }}
            className={`rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 ${isFixed ? 'sm:col-span-2' : ''}`}
          >
            <option value="">Sem ordenação</option>
            <option value="date:asc">Data crescente</option>
            <option value="date:desc">Data decrescente</option>
            <option value="description:asc">Descrição A-Z</option>
            <option value="description:desc">Descrição Z-A</option>
            <option value="amount:asc">Valor crescente</option>
            <option value="amount:desc">Valor decrescente</option>
            {isFixed && <option value="status:asc">Status crescente</option>}
            {isFixed && <option value="status:desc">Status decrescente</option>}
          </select>
          {isFixed && (
            <label className="flex items-center gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2 text-sm text-gray-600 sm:col-span-2">
              <input
                type="checkbox"
                checked={allFilteredPaid}
                ref={el => { if (el) el.indeterminate = someFilteredPaid; }}
                onChange={(e) => onTogglePaidBulk && onTogglePaidBulk(sortedData.map(item => item.id), e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <span>{allFilteredPaid ? 'Desmarcar todos os checks' : 'Marcar todos os checks'}</span>
            </label>
          )}
        </div>
        {sortedData.length === 0 && <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-400">Nenhum dado encontrado.</div>}
        {sortedData.map(t => {
          const status = isFixed ? getStatus(t) : null;
          return (
            <div key={t.id} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-gray-900">{t.description}</div>
                  <div className="mt-1 text-xs text-gray-500">{formatDate(t.date)}</div>
                </div>
                <div className={`font-semibold ${t.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                  {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                </div>
              </div>
              <div className="mb-3 flex flex-wrap gap-2 text-xs text-gray-500">
                <span className="rounded-md bg-gray-100 px-2 py-0.5">{t.category}</span>
                {t.bank && <span>{t.bank}</span>}
                {t.paymentMethod && <span>{t.paymentMethod}</span>}
                {t.isThirdParty && <span className="rounded-md bg-red-50 px-2 py-0.5 text-red-500">Terceiro</span>}
              </div>
              {status && (
                <div className="mb-3 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    <input type="checkbox" checked={t.isPaid} onChange={() => onTogglePaid(t)} className="h-4 w-4 rounded border-gray-300 text-blue-600" />
                    <span>Pago</span>
                  </label>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.color}`}>{status.label}</span>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button onClick={() => onEdit(t)} className="rounded-lg p-2 text-blue-500 transition-colors hover:bg-blue-50"><Edit2 size={16} /></button>
                <button onClick={() => onDelete(t)} className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50"><Trash2 size={16} /></button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 bg-white px-4 py-3 text-sm">
        <span className="font-semibold text-gray-600">Total</span>
        <span className={`font-bold ${totalClass}`}>{formatCurrency(total)}</span>
      </div>
    </div>
  );
}


function TransactionForm({ onSave }) {
  const [type, setType] = useState('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [bank, setBank] = useState(BANKS[0]);
  const [method, setMethod] = useState('Débito');
  const [third, setThird] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isFixed, setIsFixed] = useState(false);
  const [repeat, setRepeat] = useState(1);

  useEffect(() => { setCategory(type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]); }, [type]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description || !amount) return;
    onSave({ type, description, amount: parseFloat(amount), category, bank, paymentMethod: method, isThirdParty: third, date, notes, isFixed, isPaid: type === 'income' || !isFixed }, isFixed ? Number(repeat) : 1);
    setDescription(''); setAmount(''); setThird(false); setNotes(''); setIsFixed(false); setRepeat(1);
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
      <h3 className="mb-4 flex items-center gap-3 text-lg font-semibold text-slate-800 md:text-xl"><PlusCircle className="text-blue-500" size={22} /> Novo Lançamento</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex w-full flex-wrap rounded-xl border border-gray-200 bg-gray-100 p-1 sm:w-max sm:flex-nowrap">
          <button type="button" onClick={() => setType('expense')} className={`min-w-[96px] rounded-lg px-4 py-2 text-sm font-medium transition-all ${type === 'expense' ? 'bg-white text-red-500 shadow-sm' : 'text-gray-500'}`}>Despesa</button>
          <button type="button" onClick={() => setType('income')} className={`min-w-[96px] rounded-lg px-4 py-2 text-sm font-medium transition-all ${type === 'income' ? 'bg-white text-green-500 shadow-sm' : 'text-gray-500'}`}>Receita</button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
          <div className="xl:col-span-4"><label className="mb-1.5 block text-xs font-medium text-gray-500">Descrição</label><input type="text" value={description} onChange={e => setDescription(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" placeholder="Ex: Conta de Luz" /></div>
          <div className="xl:col-span-2"><label className="mb-1.5 block text-xs font-medium text-gray-500">Valor (R$)</label><input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" placeholder="0,00" /></div>
          <div className="xl:col-span-2"><label className="mb-1.5 block text-xs font-medium text-gray-500">Categoria</label><select value={category} onChange={e => setCategory(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{(type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(c => <option key={c}>{c}</option>)}</select></div>
          <div className="xl:col-span-2"><label className="mb-1.5 block text-xs font-medium text-gray-500">Banco / Conta</label><select value={bank} onChange={e => setBank(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{BANKS.map(b => <option key={b}>{b}</option>)}</select></div>
          <div className="xl:col-span-2"><label className="mb-1.5 block text-xs font-medium text-gray-500">Data</label><input type="date" min={DATE_MIN} max={DATE_MAX} value={date} onChange={e => setDate(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>

          <div className="xl:col-span-6"><label className="mb-1.5 block text-xs font-medium text-gray-500">Observações (opcional)</label><input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" placeholder="Detalhes adicionais visíveis ao passar o mouse..." /></div>
          <div className="xl:col-span-3"><label className="mb-1.5 block text-xs font-medium text-gray-500">Método</label><select value={method} onChange={e => setMethod(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white"><option>Débito/Dinheiro</option><option>Crédito</option></select></div>
          {type === 'expense' && method === 'Crédito' ? (
            <div className="xl:col-span-3">
              <label className="mb-1.5 block text-xs font-medium text-transparent select-none">Ajuste</label>
              <label className="flex h-10 items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 text-sm font-medium text-red-600 cursor-pointer whitespace-nowrap">
                <input type="checkbox" checked={third} onChange={e => setThird(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-red-500" />
                <span>Despesa de terceiro?</span>
              </label>
            </div>
          ) : <div className="hidden xl:block xl:col-span-3" />}
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 pt-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700"><input type="checkbox" checked={isFixed} onChange={e => setIsFixed(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-blue-600" />Lançamento Fixo / Repetitivo</label>
            {isFixed && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500">Repetir</span>
                <select value={repeat} onChange={e => setRepeat(e.target.value)} className="h-9 rounded-lg border border-blue-100 bg-blue-50 px-2.5 text-sm font-medium text-blue-700 outline-none">{Array.from({length:24},(_,i)=>i+1).map(n => <option key={n} value={n}>{n}x</option>)}</select>
              </div>
            )}
          </div>
          <button type="submit" className="h-10 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto">Salvar Lançamento</button>
        </div>
      </form>
    </div>
  );
}

function InvestmentForm({ onSave, goals }) {
  const [operation, setOperation] = useState('aporte');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(INVESTMENT_CATEGORIES[0]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [goalId, setGoalId] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description || !amount) return;
    onSave({ operation, description, amount: parseFloat(amount), category, date, goalId, notes });
    setDescription(''); setAmount(''); setGoalId(''); setNotes('');
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
      <h3 className="mb-4 flex items-center gap-3 text-lg font-semibold text-indigo-900 md:text-xl"><Landmark className="text-indigo-600" size={24} /> Gestão de Ativos</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex w-full flex-wrap rounded-xl border bg-gray-100 p-1 shadow-inner sm:w-max sm:flex-nowrap">
          <button type="button" onClick={() => setOperation('aporte')} className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all sm:px-6 ${operation === 'aporte' ? 'bg-white text-blue-600 shadow' : 'text-gray-500'}`}>(+) ADICIONAR APORTE</button>
          <button type="button" onClick={() => setOperation('resgate')} className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all sm:px-6 ${operation === 'resgate' ? 'bg-white text-red-600 shadow' : 'text-gray-500'}`}>(-) RETIRAR RESGATE</button>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
          <div className="xl:col-span-4"><label className="mb-2 block text-xs font-medium text-gray-500">Nome do Ativo</label><input type="text" value={description} onChange={e => setDescription(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" placeholder="Ação, Fundo, Tesouro..." /></div>
          <div className="xl:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Valor R$</label><input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>
          <div className="xl:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Tipo</label><select value={category} onChange={e => setCategory(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{INVESTMENT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div className="xl:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Data</label><input type="date" min={DATE_MIN} max={DATE_MAX} value={date} onChange={e => setDate(e.target.value)} required className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>
          <div className="xl:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Meta Vinculada</label><select value={goalId} onChange={e => setGoalId(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white"><option value="">Livre / Sem Meta</option>{goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
          <div className="md:col-span-2 xl:col-span-12"><label className="mb-2 block text-xs font-medium text-gray-500">Observações (Opcional)</label><input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" placeholder="Detalhes do ativo..." /></div>
        </div>
        <div className="flex justify-end border-t border-gray-100 pt-3"><button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">Registrar aporte</button></div>
      </form>
    </div>
  );
}

function GoalForm({ onSave }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !amount || !date) return;
    onSave({ name, targetAmount: parseFloat(amount), targetDate: date });
    setName(''); setAmount(''); setDate('');
  };
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 shadow-inner lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-6"><label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-indigo-400">Novo Objetivo</label><input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400" placeholder="Viagem, Carro, Reserva..." /></div>
      <div className="lg:col-span-3"><label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-indigo-400">Quanto Precisa?</label><input type="number" value={amount} onChange={e => setAmount(e.target.value)} required className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400" /></div>
      <div className="lg:col-span-2"><label className="mb-1.5 block text-[10px] font-bold uppercase tracking-widest text-indigo-400">Prazo</label><input type="date" min={DATE_MIN} max={DATE_MAX} value={date} onChange={e => setDate(e.target.value)} required className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400" /></div>
      <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 lg:col-span-1">Criar Meta</button>
    </form>
  );
}

function EditModal({ data, onSave, onClose, type, goals }) {
  const [formData, setFormData] = useState({
    ...data,
    paymentMethod: data.paymentMethod || 'Débito/Dinheiro',
    isFixed: Boolean(data.isFixed),
    repeatCount: data.repeatCount || 1,
  });
  const [updateSeries, setUpdateSeries] = useState(false);
  const categories = type === 'investment'
    ? INVESTMENT_CATEGORIES
    : (formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-5 shadow-2xl md:p-6">
        <div className="mb-6 flex items-center justify-between"><h3 className="text-xl font-semibold text-slate-800">Ajustar registro</h3><button onClick={onClose} className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100"><X size={22} /></button></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Descrição</label><input type="text" value={formData.description || formData.name} onChange={e => setFormData({...formData, description: e.target.value, name: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>
          <div><label className="mb-2 block text-xs font-medium text-gray-500">Valor R$</label><input type="number" value={formData.amount || formData.targetAmount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value || 0), targetAmount: parseFloat(e.target.value || 0)})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>
          <div><label className="mb-2 block text-xs font-medium text-gray-500">Data</label><input type="date" min={DATE_MIN} max={DATE_MAX} value={formData.date || formData.targetDate} onChange={e => setFormData({...formData, date: e.target.value, targetDate: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" /></div>
          {type === 'transaction' && (
            <>
              <div><label className="mb-2 block text-xs font-medium text-gray-500">Banco</label><select value={formData.bank} onChange={e => setFormData({...formData, bank: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{BANKS.map(b => <option key={b}>{b}</option>)}</select></div>
              <div><label className="mb-2 block text-xs font-medium text-gray-500">Categoria</label><select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{categories.map(c => <option key={c}>{c}</option>)}</select></div>
              <div><label className="mb-2 block text-xs font-medium text-gray-500">Método</label><select value={formData.paymentMethod || 'Débito/Dinheiro'} onChange={e => setFormData({...formData, paymentMethod: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white"><option>Débito/Dinheiro</option><option>Crédito</option></select></div>
              <label className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-medium text-gray-700">
                <input type="checkbox" checked={Boolean(formData.isFixed)} onChange={e => setFormData({...formData, isFixed: e.target.checked, isPaid: formData.type === 'income' ? true : (e.target.checked ? Boolean(formData.isPaid) : true), repeatCount: e.target.checked ? (formData.repeatCount || 1) : 1})} className="h-4 w-4 rounded border-gray-300 text-blue-600" />
                Transação fixa / repetitiva
              </label>
              {formData.isFixed && (
                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-500">Número de repetições</label>
                  <input type="number" min="1" max="120" value={formData.repeatCount || 1} onChange={e => setFormData({...formData, repeatCount: Math.max(1, Number(e.target.value) || 1)})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white" />
                </div>
              )}
            </>
          )}
          {type === 'investment' && (
            <>
              <div><label className="mb-2 block text-xs font-medium text-gray-500">Tipo</label><select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white">{INVESTMENT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
              <div><label className="mb-2 block text-xs font-medium text-gray-500">Meta Vinculada</label><select value={formData.goalId || ''} onChange={e => setFormData({...formData, goalId: e.target.value})} className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white"><option value="">Livre / Sem Meta</option>{goals?.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div>
            </>
          )}
          <div className="sm:col-span-2"><label className="mb-2 block text-xs font-medium text-gray-500">Observações</label><textarea value={formData.notes || ''} onChange={e => setFormData({...formData, notes: e.target.value})} className="h-24 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-blue-400 focus:bg-white"></textarea></div>
        </div>
        {type === 'transaction' && formData.isFixed && (
          <div className="mt-6 flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4"><input type="checkbox" checked={updateSeries} onChange={e => setUpdateSeries(e.target.checked)} className="h-5 w-5 rounded border-blue-300 text-blue-600" /><span className="text-sm text-blue-900">Atualizar automaticamente as próximas parcelas?</span></div>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row"><button onClick={onClose} className="flex-1 rounded-xl bg-gray-100 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-200">Cancelar</button><button onClick={() => onSave(formData, updateSeries)} className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700">Salvar alterações</button></div>
      </div>
    </div>
  );
}
