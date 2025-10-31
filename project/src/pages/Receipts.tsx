import React, { useState, useEffect } from 'react';
import { Upload, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import { Receipt } from '../types';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export const Receipts: React.FC = () => {
  const { selectedClient } = useApp();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReceipts();
  }, [selectedClient]);

  const loadReceipts = async () => {
    if (!selectedClient) {
      setReceipts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('receipts')
        .select('*')
        .eq('client_id', selectedClient.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReceipts(data || []);
    } catch (error) {
      console.error('Error loading receipts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedClient) return;

    alert('Mock receipt upload complete! In production, this would upload to storage and run OCR extraction.');

    const mockReceipts = Array.from(files).map(file => ({
      client_id: selectedClient.id,
      file_path: URL.createObjectURL(file),
      file_name: file.name,
      ocr_text: `Mock OCR: Vendor: Sample Store, Amount: $${(Math.random() * 100).toFixed(2)}`,
      vendor: 'Sample Store',
      amount: parseFloat((Math.random() * 100).toFixed(2)),
    }));

    try {
      const { error } = await supabase
        .from('receipts')
        .insert(mockReceipts);

      if (error) throw error;
      loadReceipts();
    } catch (error) {
      console.error('Error saving receipts:', error);
    }
  };

  if (!selectedClient) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="text-center py-12">
          <h3 className="text-xl font-semibold mb-2">No client selected</h3>
          <p className="text-gray-400">Please select a client to view receipts</p>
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
        <h1 className="text-3xl font-bold">Receipts - {selectedClient.name}</h1>
      </div>

      <Card className="mb-6">
        <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-accent-purple transition-colors">
          <Upload size={48} className="mx-auto mb-4 text-gray-500" />
          <p className="text-gray-400 mb-4">
            Upload receipt images or PDFs for automatic extraction
          </p>
          <input
            type="file"
            accept="image/*,.pdf"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            id="receipt-upload"
          />
          <label htmlFor="receipt-upload">
            <Button as="span" variant="primary">
              <Upload size={20} className="mr-2" />
              Upload Receipts
            </Button>
          </label>
        </div>
      </Card>

      {receipts.length === 0 ? (
        <Card className="text-center py-12">
          <FileText size={48} className="mx-auto mb-4 text-gray-500" />
          <h3 className="text-xl font-semibold mb-2">No receipts yet</h3>
          <p className="text-gray-400">Upload your first receipt to get started</p>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {receipts.map((receipt, index) => (
            <motion.div
              key={receipt.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card hover>
                <div className="aspect-video bg-primary rounded-lg mb-4 flex items-center justify-center">
                  <FileText size={48} className="text-gray-600" />
                </div>
                <h3 className="font-semibold mb-2">{receipt.file_name}</h3>
                {receipt.vendor && (
                  <p className="text-sm text-gray-400 mb-1">Vendor: {receipt.vendor}</p>
                )}
                {receipt.amount && (
                  <p className="text-sm text-success font-mono mb-2">${receipt.amount.toFixed(2)}</p>
                )}
                {receipt.ocr_text && (
                  <p className="text-xs text-gray-500 line-clamp-2">{receipt.ocr_text}</p>
                )}
                <p className="text-xs text-gray-600 mt-2">
                  {new Date(receipt.created_at).toLocaleDateString()}
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
