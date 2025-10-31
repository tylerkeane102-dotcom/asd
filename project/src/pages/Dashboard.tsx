import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, AlertTriangle, DollarSign } from 'lucide-react';
import { LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Transaction } from '../types';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { selectedClient } = useApp();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    balance: 0,
    income: 0,
    expenses: 0,
    uncategorized: 0,
  });

  useEffect(() => {
    loadDashboardData();
  }, [selectedClient]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      let query = supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false })
        .limit(5);

      if (selectedClient) {
        query = query.eq('client_id', selectedClient.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      setTransactions(data || []);

      const income = (data || []).filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
      const expenses = Math.abs((data || []).filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0));
      const uncategorized = (data || []).filter(t => t.category === 'Uncategorized').length;

      setStats({
        balance: income - expenses,
        income,
        expenses,
        uncategorized,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const cashFlowData = [
    { name: 'Week 1', amount: 2400 },
    { name: 'Week 2', amount: 1398 },
    { name: 'Week 3', amount: 9800 },
    { name: 'Week 4', amount: 3908 },
  ];

  const categoryData = [
    { name: 'Income', value: stats.income, color: '#10B981' },
    { name: 'Expenses', value: stats.expenses, color: '#EF4444' },
  ];

  if (!selectedClient && transactions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="text-center py-12">
          <DollarSign size={64} className="mx-auto mb-4 text-accent-purple" />
          <h2 className="text-2xl font-bold mb-2">Welcome to Triad Ledger</h2>
          <p className="text-gray-400 mb-6">
            Please add a client to continue
          </p>
          <Button onClick={() => navigate('/clients')} variant="primary">
            Add Your First Client
          </Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-accent-purple/30 border-t-accent-purple rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {selectedClient ? selectedClient.name : 'Overview'}
        </h1>
        <p className="text-gray-400">
          Here's what's happening with your books
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">Total Balance</p>
              <p className={`text-2xl font-bold font-mono ${stats.balance >= 0 ? 'text-success' : 'text-error'}`}>
                ${stats.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            {stats.balance >= 0 ? (
              <TrendingUp size={32} className="text-success" />
            ) : (
              <TrendingDown size={32} className="text-error" />
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">YTD Income</p>
              <p className="text-2xl font-bold font-mono text-success">
                ${stats.income.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <TrendingUp size={32} className="text-success" />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">YTD Expenses</p>
              <p className="text-2xl font-bold font-mono text-error">
                ${stats.expenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <TrendingDown size={32} className="text-error" />
          </div>
        </Card>

        <Card className={stats.uncategorized > 0 ? 'border-amber-500/30' : ''}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 mb-1">Uncategorized</p>
              <p className="text-2xl font-bold">{stats.uncategorized}</p>
            </div>
            <AlertTriangle size={32} className={stats.uncategorized > 0 ? 'text-amber-500' : 'text-gray-600'} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="text-xl font-semibold mb-4">Cash Flow (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={cashFlowData}>
              <XAxis dataKey="name" stroke="#A0A0A0" />
              <YAxis stroke="#A0A0A0" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid #8B5CF6' }}
              />
              <Line type="monotone" dataKey="amount" stroke="#8B5CF6" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 className="text-xl font-semibold mb-4">Income vs Expenses</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid #8B5CF6' }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">Recent Transactions</h3>
          <Button onClick={() => navigate('/transactions')} variant="ghost" size="sm">
            View All
          </Button>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>No transactions yet</p>
            <Button onClick={() => navigate('/transactions')} variant="primary" size="sm" className="mt-4">
              Add Transaction
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Description</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Category</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-400">Amount</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction, index) => (
                  <motion.tr
                    key={transaction.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 px-4 text-sm">{new Date(transaction.date).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-sm">{transaction.description}</td>
                    <td className="py-3 px-4 text-sm">
                      <span className="px-2 py-1 bg-accent-purple/20 text-accent-purple rounded text-xs">
                        {transaction.category}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-sm text-right font-mono ${transaction.amount >= 0 ? 'text-success' : 'text-error'}`}>
                      {transaction.amount >= 0 ? '+' : ''}${Math.abs(transaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded text-xs ${transaction.status === 'Reconciled' ? 'bg-success/20 text-success' : 'bg-amber-500/20 text-amber-500'}`}>
                        {transaction.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
