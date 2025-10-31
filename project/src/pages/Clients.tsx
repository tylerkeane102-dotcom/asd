import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Building2, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Client } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Modal } from '../components/Modal';
import { Input } from '../components/Input';
import { Select } from '../components/Select';

export const Clients: React.FC = () => {
  const { setSelectedClient } = useApp();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    business_type: 'Other',
    description: '',
  });

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .order('name');

      if (error) throw error;
      setClients(data || []);
    } catch (error) {
      console.error('Error loading clients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveClient = async () => {
    try {
      if (editingClient) {
        const { error } = await supabase
          .from('clients')
          .update(formData)
          .eq('id', editingClient.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('clients')
          .insert([formData]);

        if (error) throw error;
      }

      setShowAddModal(false);
      setEditingClient(null);
      setFormData({ name: '', business_type: 'Other', description: '' });
      loadClients();
    } catch (error) {
      console.error('Error saving client:', error);
      alert('Error saving client. Please try again.');
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!confirm('Are you sure you want to delete this client? All associated data will be removed.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('clients')
        .delete()
        .eq('id', clientId);

      if (error) throw error;
      loadClients();
    } catch (error) {
      console.error('Error deleting client:', error);
      alert('Error deleting client. Please try again.');
    }
  };

  const handleMockSync = async (clientId: string) => {
    alert('Mock bank sync complete! In production, this would connect to Plaid and import transactions.');
    const { error } = await supabase
      .from('clients')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('id', clientId);

    if (!error) loadClients();
  };

  const openAddModal = () => {
    setEditingClient(null);
    setFormData({ name: '', business_type: 'Other', description: '' });
    setShowAddModal(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      business_type: client.business_type,
      description: client.description || '',
    });
    setShowAddModal(true);
  };

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.business_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const businessTypes = [
    { value: 'Retail', label: 'Retail' },
    { value: 'Service', label: 'Service' },
    { value: 'Restaurant', label: 'Restaurant' },
    { value: 'Consulting', label: 'Consulting' },
    { value: 'Freelance', label: 'Freelance' },
    { value: 'Other', label: 'Other' },
  ];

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
        <h1 className="text-3xl font-bold">Clients</h1>
        <Button onClick={openAddModal} variant="primary">
          <Plus size={20} className="mr-2" />
          Add Client
        </Button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <Input
            type="text"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {filteredClients.length === 0 ? (
        <Card className="text-center py-12">
          <Building2 size={48} className="mx-auto mb-4 text-gray-500" />
          <h3 className="text-xl font-semibold mb-2">No clients yet</h3>
          <p className="text-gray-400 mb-6">
            Add your first client to start managing their books
          </p>
          <Button onClick={openAddModal} variant="primary">
            Add Your First Client
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredClients.map((client) => (
            <Card key={client.id} hover>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-xl font-semibold mb-1">{client.name}</h3>
                  <p className="text-sm text-gray-400">{client.business_type}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => openEditModal(client)}
                    className="p-2 hover:bg-white/5 rounded transition-colors"
                    aria-label="Edit client"
                  >
                    <Edit size={18} className="text-gray-400 hover:text-accent-purple" />
                  </button>
                  <button
                    onClick={() => handleDeleteClient(client.id)}
                    className="p-2 hover:bg-white/5 rounded transition-colors"
                    aria-label="Delete client"
                  >
                    <Trash2 size={18} className="text-gray-400 hover:text-error" />
                  </button>
                </div>
              </div>

              {client.description && (
                <p className="text-sm text-gray-400 mb-4">{client.description}</p>
              )}

              <div className="flex items-center justify-between mb-4 p-3 bg-primary rounded-lg">
                <span className="text-sm text-gray-400">Balance</span>
                <span className={`font-mono font-bold ${client.balance >= 0 ? 'text-success' : 'text-error'}`}>
                  ${Math.abs(client.balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              {client.last_synced_at && (
                <p className="text-xs text-gray-500 mb-4">
                  Last synced: {new Date(client.last_synced_at).toLocaleDateString()}
                </p>
              )}

              <div className="flex space-x-2">
                <Button
                  onClick={() => setSelectedClient(client)}
                  variant="primary"
                  size="sm"
                  className="flex-1"
                >
                  View Books
                </Button>
                <Button
                  onClick={() => handleMockSync(client.id)}
                  variant="secondary"
                  size="sm"
                  className="flex items-center"
                >
                  <RefreshCw size={16} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingClient(null);
        }}
        title={editingClient ? 'Edit Client' : 'Add New Client'}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <Input
            label="Client Name"
            placeholder="Acme Corporation"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />

          <Select
            label="Business Type"
            options={businessTypes}
            value={formData.business_type}
            onChange={(e) => setFormData({ ...formData, business_type: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Description (Optional)
            </label>
            <textarea
              className="w-full px-4 py-2 bg-primary border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-purple focus:border-transparent transition-all"
              rows={3}
              placeholder="Brief description of the client..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {!editingClient && (
            <div className="p-4 bg-accent-purple/10 rounded-lg border border-accent-purple/20">
              <h4 className="font-semibold mb-2">Automate with Connections</h4>
              <p className="text-sm text-gray-400 mb-3">
                Connect bank accounts for automatic transaction imports
              </p>
              <Button variant="secondary" size="sm" className="w-full">
                Connect Bank Account (Plaid - Coming Soon)
              </Button>
            </div>
          )}

          <div className="flex space-x-3">
            <Button
              onClick={() => {
                setShowAddModal(false);
                setEditingClient(null);
              }}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveClient}
              variant="primary"
              className="flex-1"
              disabled={!formData.name}
            >
              {editingClient ? 'Update' : 'Create'} Client
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
