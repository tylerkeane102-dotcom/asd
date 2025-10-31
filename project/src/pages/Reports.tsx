import React, { useState, useEffect } from 'react';
import { Download, FileText } from 'lucide-react';
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

export const Reports: React.FC = () => {
  const { selectedClient } = useApp();
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('2025-01-01');
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState({
    income: 0,
    expenses: 0,
    net: 0,
  });
  const [monthlyData, setMonthlyData] = useState<any[]>([]);

  useEffect(() => {
    loadReportData();
  }, [selectedClient, dateFrom, dateTo]);

  const loadReportData = async () => {
    if (!selectedClient) {
      setSummary({ income: 0, expenses: 0, net: 0 });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('client_id', selectedClient.id)
        .gte('date', dateFrom)
        .lte('date', dateTo);

      if (error) throw error;

      const transactions = data || [];
      const income = transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
      const expenses = Math.abs(transactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0));

      setSummary({
        income,
        expenses,
        net: income - expenses,
      });

      const monthlyMap = new Map();
      transactions.forEach(t => {
        const month = new Date(t.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        if (!monthlyMap.has(month)) {
          monthlyMap.set(month, { month, income: 0, expenses: 0 });
        }
        const entry = monthlyMap.get(month);
        if (t.amount > 0) {
          entry.income += t.amount;
        } else {
          entry.expenses += Math.abs(t.amount);
        }
      });

      setMonthlyData(Array.from(monthlyMap.values()));
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (format: string) => {
    alert(`Mock export as ${format.toUpperCase()}. In production, this would generate and download the file.`);
  };

  if (!selectedClient) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="text-center py-12">
          <h3 className="text-xl font-semibold mb-2">No client selected</h3>
          <p className="text-gray-400">Please select a client to view reports</p>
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
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Reports - {selectedClient.name}</h1>
      </div>

      <Card className="mb-6">
        <h3 className="text-lg font-semibold mb-4">Date Range</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            type="date"
            label="From"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <Input
            type="date"
            label="To"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-3 mb-6">
        <Card>
          <p className="text-sm text-gray-400 mb-1">Total Income</p>
          <p className="text-3xl font-bold font-mono text-success">
            ${summary.income.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400 mb-1">Total Expenses</p>
          <p className="text-3xl font-bold font-mono text-error">
            ${summary.expenses.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400 mb-1">Net Profit/Loss</p>
          <p className={`text-3xl font-bold font-mono ${summary.net >= 0 ? 'text-success' : 'text-error'}`}>
            ${Math.abs(summary.net).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </Card>
      </div>

      <Card className="mb-6">
        <h3 className="text-xl font-semibold mb-4">Monthly Trends</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <XAxis dataKey="month" stroke="#A0A0A0" />
            <YAxis stroke="#A0A0A0" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1A1A2E', border: '1px solid #8B5CF6' }}
            />
            <Legend />
            <Bar dataKey="income" fill="#10B981" name="Income" />
            <Bar dataKey="expenses" fill="#EF4444" name="Expenses" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h3 className="text-xl font-semibold mb-4">Export Reports</h3>
        <p className="text-gray-400 mb-4">Download your financial data in various formats</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => handleExport('pdf')} variant="primary">
            <Download size={20} className="mr-2" />
            Download PDF
          </Button>
          <Button onClick={() => handleExport('csv')} variant="secondary">
            <Download size={20} className="mr-2" />
            Download CSV
          </Button>
          <Button onClick={() => handleExport('txt')} variant="secondary">
            <Download size={20} className="mr-2" />
            Download TXT
          </Button>
        </div>
      </Card>
    </div>
  );
};
