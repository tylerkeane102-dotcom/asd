export interface User {
  id: string;
  email: string;
  phone?: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  business_type: string;
  description?: string;
  balance: number;
  bank_token?: string;
  last_synced_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  client_id: string;
  date: string;
  amount: number;
  description: string;
  category: string;
  tags: string[];
  status: 'Pending' | 'Reconciled';
  receipt_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Receipt {
  id: string;
  client_id: string;
  transaction_id?: string;
  file_path: string;
  file_name: string;
  ocr_text?: string;
  vendor?: string;
  amount?: number;
  created_at: string;
}

export interface ReportSummary {
  income: number;
  expenses: number;
  net: number;
  categories: { [key: string]: number };
}
