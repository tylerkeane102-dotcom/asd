import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

export const Settings: React.FC = () => {
  const { user, userProfile } = useApp();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFormData({
        full_name: userProfile.full_name || '',
        email: userProfile.email || '',
        phone: userProfile.phone || '',
      });
    }
  }, [userProfile]);

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('users')
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
        })
        .eq('id', user.id);

      if (error) throw error;

      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage('Error saving settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportData = () => {
    alert('Mock data export. In production, this would generate a complete data export.');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${message.includes('Error') ? 'bg-error/10 text-error' : 'bg-success/10 text-success'}`}>
          {message}
        </div>
      )}

      <Card className="mb-6">
        <h2 className="text-xl font-semibold mb-6">Profile Information</h2>
        <div className="space-y-4">
          <Input
            type="text"
            label="Full Name"
            value={formData.full_name}
            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
          />
          <Input
            type="email"
            label="Email"
            value={formData.email}
            disabled
            className="opacity-60 cursor-not-allowed"
          />
          <Input
            type="tel"
            label="Phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <Button onClick={handleSave} variant="primary" isLoading={loading}>
            <Save size={20} className="mr-2" />
            Save Changes
          </Button>
        </div>
      </Card>

      <Card className="mb-6">
        <h2 className="text-xl font-semibold mb-6">API Connections</h2>
        <div className="space-y-4">
          <div className="p-4 bg-primary rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold mb-1">Plaid Integration</h3>
                <p className="text-sm text-gray-400">Connect bank accounts for automatic transaction imports</p>
              </div>
              <Button variant="secondary" size="sm">
                Configure
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-xl font-semibold mb-6">Data Management</h2>
        <div className="space-y-4">
          <div className="p-4 bg-primary rounded-lg">
            <h3 className="font-semibold mb-2">Export All Data</h3>
            <p className="text-sm text-gray-400 mb-4">
              Download a complete backup of all your clients and transactions
            </p>
            <Button onClick={handleExportData} variant="secondary">
              Export Data
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
