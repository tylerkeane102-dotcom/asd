# Triad Ledger

A sleek, client-centric bookkeeping SaaS application built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Client Management**: Add, edit, and manage multiple clients with ease
- **Transaction Tracking**: Manual entry, bulk CSV upload, and categorization
- **Receipt Management**: Upload and OCR extraction (mock implementation)
- **Reports & Analytics**: Financial summaries with visual charts
- **Dashboard**: Overview of balances, income, expenses, and recent activity
- **AI Assistant**: Floating chat interface for querying financial data (placeholder ready for full NLP integration)
- **Dark Mode UI**: Cyber-minimalist design with purple accents and glassmorphism effects

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS with custom theme
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Authentication**: Supabase Auth (Email/Password)
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **CSV Parsing**: PapaParse
- **PDF Generation**: jsPDF (ready for implementation)
- **Routing**: React Router v6

## Prerequisites

- Node.js 18+ and npm
- A Supabase account and project

## Setup Instructions

### 1. Clone and Install

```bash
npm install
```

### 2. Environment Configuration

The `.env` file should already contain your Supabase credentials. Verify it has:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup

The database schema has already been applied via Supabase migrations. The following tables are created:

- `users` - User profiles
- `clients` - Client information
- `transactions` - Financial transactions
- `receipts` - Receipt uploads with OCR data

All tables have Row Level Security (RLS) enabled with proper policies.

### 4. Run Development Server

```bash
npm run dev
```

The application will open at `http://localhost:5173`

### 5. Build for Production

```bash
npm run build
```

## Usage Guide

### First Time Setup

1. **Sign Up**: Create an account on the authentication page
2. **Add a Client**: Navigate to the Clients page and add your first client
3. **Select Client**: Use the dropdown in the top navigation to select the active client
4. **Add Transactions**:
   - Manual entry via the Transactions page
   - Bulk upload CSV files
   - Mock bank sync (placeholder for Plaid integration)

### Key Features

#### Client Management
- Create, edit, and delete clients
- Track client balances and last sync dates
- Mock Plaid integration for bank connections

#### Transactions
- **All Transactions**: View and manage all transactions for selected client
- **Upload CSV**: Bulk import transactions from CSV files
  - Required columns: date, amount, description
  - Optional: category, tags
- **Manual Entry**: Add transactions one at a time
- Categorize and tag transactions
- Mark as Pending or Reconciled

#### Receipts
- Upload receipt images or PDFs
- Mock OCR extraction shows vendor and amount
- Link receipts to transactions (ready for implementation)

#### Reports
- Filter by date range
- View income, expenses, and net profit/loss
- Monthly trend charts
- Export to PDF, CSV, or TXT (mock implementation)

#### Dashboard
- Balance overview
- YTD income and expenses
- Uncategorized transaction alerts
- Recent transactions list
- Visual charts (cash flow and income vs expenses)

#### AI Assistant (Placeholder)
- Click the floating logo in the bottom-right
- Chat interface ready for NLP integration
- Currently returns mock responses
- Full implementation planned for Phase 3

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── Modal.tsx
│   ├── Input.tsx
│   ├── Select.tsx
│   ├── Logo.tsx
│   ├── Layout.tsx
│   └── ChatButton.tsx
├── pages/              # Main application pages
│   ├── Auth.tsx
│   ├── Dashboard.tsx
│   ├── Clients.tsx
│   ├── Transactions.tsx
│   ├── Receipts.tsx
│   ├── Reports.tsx
│   └── Settings.tsx
├── context/            # React Context for state management
│   └── AppContext.tsx
├── lib/                # Utilities and configurations
│   └── supabase.ts
├── types/              # TypeScript type definitions
│   └── index.ts
├── App.tsx             # Main app component with routing
├── main.tsx            # Application entry point
└── index.css           # Global styles and Tailwind imports
```

## Database Schema

### Users
- Linked to Supabase Auth
- Stores profile information (name, phone)

### Clients
- Belongs to user
- Contains business information and balance
- Tracks bank connection status

### Transactions
- Belongs to client
- Financial transaction records
- Categorized and tagged
- Status: Pending or Reconciled

### Receipts
- Belongs to client
- Optional link to transaction
- Stores file path and OCR extracted data

## Security

- All database tables use Row Level Security (RLS)
- Users can only access their own data
- Authenticated access required for all operations
- Client-scoped data isolation

## Future Enhancements (Phase 2 & 3)

### Phase 2: Backend Enhancement
- Real Plaid integration for bank syncing
- Automated transaction imports
- Advanced filtering and search
- Receipt OCR with real extraction
- Export generation (PDF, CSV, TXT)

### Phase 3: AI Assistant
- Natural language processing with compromise.js
- Query financial data conversationally
- Generate reports on demand
- Export via chat commands
- Smart categorization suggestions

## Troubleshooting

### Build Warnings
The large chunk size warning is expected due to Recharts and Framer Motion. Consider code splitting for production optimization.

### Authentication Issues
Ensure your Supabase project has email authentication enabled and the correct redirect URLs configured.

### Database Connection
Verify your `.env` file has the correct Supabase credentials and the migrations have been applied.

## Support

For issues or questions, please refer to the [Supabase documentation](https://supabase.com/docs) or the component library docs.

## License

This project is part of a demonstration for Triad Ledger bookkeeping SaaS.
