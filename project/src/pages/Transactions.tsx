import React, { useState, useEffect } from 'react';
import { Plus, Upload, Filter, Edit, Trash2, Paperclip } from 'lucide-react';
import { motion } from 'framer-motion';
import Papa from 'papaparse';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Transaction } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';
import { Select } from '../components/Select';

export const Transactions: React.FC = () => {
  const { selectedClient } = useApp();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'upload' | 'manual'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    amount: '',
    description: '',
    category: 'Uncategorized',
    tags: '',
    status: 'Pending' as 'Pending' | 'Reconciled',
  });
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<any[]>([]);

  useEffect(() => {
    loadTransactions();
  }, [selectedClient]);

  const loadTransactions = async () => {
    if (!selectedClient) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('client_id', selectedClient.id)
        .order('date', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTransaction = async () => {
    if (!selectedClient) {
      alert('Please select a client first');
      return;
    }

    try {
      const transactionData = {
        client_id: selectedClient.id,
        date: formData.date,
        amount: parseFloat(formData.amount),
        description: formData.description,
        category: formData.category,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
        status: formData.status,
      };

      if (editingTransaction) {
        const { error } = await supabase
          .from('transactions')
          .update(transactionData)
          .eq('id', editingTransaction.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('transactions')
          .insert([transactionData]);

        if (error) throw error;
      }

      setShowAddModal(false);
      setEditingTransaction(null);
      resetForm();
      loadTransactions();
    } catch (error) {
      console.error('Error saving transaction:', error);
      alert('Error saving transaction. Please try again.');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;

    try {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadTransactions();
    } catch (error) {
      console.error('Error deleting transaction:', error);
      alert('Error deleting transaction. Please try again.');
    }
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    Papa.parse(file, {
      header: true,
      complete: (results) => {
        setCsvPreview(results.data.slice(0, 10));
      },
    });
  };

  const handleImportCsv = async () => {
    if (!csvFile || !selectedClient) return;

    Papa.parse(csvFile, {
      header: true,
      complete: async (results) => {
        try {
          const transactions = results.data
            .filter((row: any) => row.date && row.amount && row.description)
            .map((row: any) => ({
              client_id: selectedClient.id,
              date: row.date,
              amount: parseFloat(row.amount),
              description: row.description,
              category: row.category || 'Uncategorized',
              tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
              status: 'Pending',
            }));

          const { error } = await supabase
            .from('transactions')
            .insert(transactions);

          if (error) throw error;

          alert(`Successfully imported ${transactions.length} transactions`);
          setCsvFile(null);
          setCsvPreview([]);
          loadTransactions();
          setActiveTab('all');
        } catch (error) {
          console.error('Error importing CSV:', error);
          alert('Error importing CSV. Please check the format and try again.');
        }
      },
    });
  };

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      amount: '',
      description: '',
      category: 'Uncategorized',
      tags: '',
      status: 'Pending',
    });
  };

  const openAddModal = () => {
    setEditingTransaction(null);
    resetForm();
    setShowAddModal(true);
  };

  const openEditModal = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      date: transaction.date,
      amount: transaction.amount.toString(),
      description: transaction.description,
      category: transaction.category,
      tags: transaction.tags.join(', '),
      status: transaction.status,
    });
    setShowAddModal(true);
  };

  const categories = [
    { value: 'Uncategorized', label: 'Uncategorized' },
    { value: 'Income', label: 'Income' },
    { value: 'Expense', label: 'Expense' },
    { value: 'Travel', label: 'Travel' },
    { value: 'Office', label: 'Office' },
    { value: 'Utilities', label: 'Utilities' },
    { value: 'Marketing', label: 'Marketing' },
    { value: 'Payroll', label: 'Payroll' },
  ];

  const statuses = [
    { value: 'Pending', label: 'Pending' },
    { value: 'Reconciled', label: 'Reconciled' },
  ];

  if (!selectedClient) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="text-center py-12">
          <h3 className="text-xl font-semibold mb-2">No client selected</h3>
          <p className="text-gray-400">Please select a client to view transactions</p>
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
        <h1 className="text-3xl font-bold">Transactions - {selectedClient.name}</h1>
        <Button onClick={openAddModal} variant="primary">
          <Plus size={20} className="mr-2" />
          Add Transaction
        </Button>
      </div>

      <div className="flex space-x-4 mb-6 border-b border-white/10">
        {(['all', 'upload', 'manual'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 px-4 font-medium transition-colors capitalize ${
              activeTab === tab
                ? 'text-accent-purple border-b-2 border-accent-purple'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'all' ? 'All Transactions' : tab === 'upload' ? 'Upload CSV' : 'Manual Entry'}
          </button>
        ))}
      </div>

      {activeTab === 'all' && (
        <Card>
          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 mb-4">No transactions yet</p>
              <div className="flex justify-center space-x-4">
                <Button onClick={() => setActiveTab('upload')} variant="secondary">
                  <Upload size={20} className="mr-2" />
                  Upload CSV
                </Button>
                <Button onClick={() => setActiveTab('manual')} variant="primary">
                  <Plus size={20} className="mr-2" />
                  Add Manually
                </Button>
              </div>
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
                    <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction, index) => (
                    <motion.tr
                      key={transaction.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.02 }}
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
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => openEditModal(transaction)}
                            className="p-1 hover:bg-white/5 rounded transition-colors"
                            aria-label="Edit transaction"
                          >
                            <Edit size={16} className="text-gray-400 hover:text-accent-purple" />
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(transaction.id)}
                            className="p-1 hover:bg-white/5 rounded transition-colors"
                            aria-label="Delete transaction"
                          >
                            <Trash2 size={16} className="text-gray-400 hover:text-error" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'upload' && (
        <Card>
          <h3 className="text-xl font-semibold mb-4">Upload CSV File</h3>
          <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-accent-purple transition-colors">
            <Upload size={48} className="mx-auto mb-4 text-gray-500" />
            <p className="text-gray-400 mb-4">
              Drag and drop your CSV file here, or click to browse
            </p>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
              id="csv-upload"
            />
            <label htmlFor="csv-upload">
              <Button as="span" variant="secondary">
                Select CSV File
              </Button>
            </label>
          </div>

          {csvPreview.length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold mb-3">Preview (First 10 rows)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10">
                      {Object.keys(csvPreview[0]).map((key) => (
                        <th key={key} className="text-left py-2 px-3 text-gray-400">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvPreview.map((row, i) => (
                      <tr key={i} className="border-b border-white/5">
                        {Object.values(row).map((val: any, j) => (
                          <td key={j} className="py-2 px-3">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={handleImportCsv} variant="primary">
                  Import Transactions
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'manual' && (
        <Card>
          <h3 className="text-xl font-semibold mb-6">Add Transaction Manually</h3>
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                type="date"
                label="Date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
              <Input
                type="number"
                step="0.01"
                label="Amount"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>

            <Input
              type="text"
              label="Description"
              placeholder="Transaction description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Select
                label="Category"
                options={categories}
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />
              <Select
                label="Status"
                options={statuses}
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'Pending' | 'Reconciled' })}
              />
            </div>

            <Input
              type="text"
              label="Tags (comma-separated)"
              placeholder="tag1, tag2, tag3"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            />

            <Button
              onClick={handleSaveTransaction}
              variant="primary"
              disabled={!formData.date || !formData.amount || !formData.description}
            >
              Add Transaction
            </Button>
          </div>
        </Card>
      )}

      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingTransaction(null);
        }}
        title={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              type="date"
              label="Date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              label="Amount"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
            />
          </div>

          <Input
            type="text"
            label="Description"
            placeholder="Transaction description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
          />

          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Category"
              options={categories}
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            />
            <Select
              label="Status"
              options={statuses}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'Pending' | 'Reconciled' })}
            />
          </div>

          <Input
            type="text"
            label="Tags (comma-separated)"
            placeholder="tag1, tag2, tag3"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          />

          <div className="flex space-x-3">
            <Button
              onClick={() => {
                setShowAddModal(false);
                setEditingTransaction(null);
              }}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveTransaction}
              variant="primary"
              className="flex-1"
              disabled={!formData.date || !formData.amount || !formData.description}
            >
              {editingTransaction ? 'Update' : 'Add'} Transaction
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
