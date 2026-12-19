# ProTech ET — Smart Expense Tracker

A full-stack MERN expense tracker with JWT authentication, budget management, analytics charts, PDF/Excel exports, dark mode, and a fully responsive dashboard.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18 + Vite, Tailwind CSS v3, Bootstrap 5, Recharts |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB + Mongoose |
| **Auth** | JWT (jsonwebtoken) + bcryptjs |
| **Export** | jsPDF + jspdf-autotable, SheetJS (xlsx) |

---

## Features

- User registration, login, and logout with real MongoDB persistence
- JWT-protected routes — each user sees only their own data
- Dashboard with summary cards (Balance, Income, Expenses, Savings)
- Income/expense tracking with CRUD operations
- Expense categories: Food, Shopping, Travel, Rent, Health, Education, Entertainment
- Income categories: Salary, Freelance, Business, Investment, Gift
- Monthly + per-category budget management with threshold alerts
- Budget progress bars with green/yellow/red color coding
- Analytics: Line chart (12-month trend), Bar chart (categories), Pie chart (distribution)
- Monthly report grouped by week with subtotals
- Search, filter, sort, and paginate transactions
- Export transactions to PDF and Excel
- Download monthly reports as PDF and Excel (3-sheet workbook)
- User profile with avatar upload, name/currency settings, password change
- Dark mode and light mode (persists in localStorage)
- Fully responsive: mobile, tablet, desktop

---

## Prerequisites

- **Node.js** v18 or higher
- **MongoDB** — local (`mongod`) or [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier)
- **npm** v9 or higher

---

## Folder Structure

```
ProTech-ET/
├── client/              # React + Vite frontend (port 5173)
│   ├── src/
│   │   ├── assets/      # logo.svg, logo-icon.svg
│   │   ├── components/  # Reusable UI components
│   │   ├── context/     # AuthContext, ThemeContext
│   │   ├── pages/       # auth, dashboard, transactions, budgets, reports, profile
│   │   ├── routes/      # AppRoutes, ProtectedRoute
│   │   ├── services/    # Axios service functions
│   │   └── utils/       # formatCurrency, exportPDF, exportExcel
│   └── package.json
├── server/              # Express backend (port 5000)
│   ├── config/          # db.js (Mongoose connection)
│   ├── controllers/     # authController, transactionController, budgetController, userController
│   ├── middleware/      # authMiddleware, errorMiddleware, uploadMiddleware
│   ├── models/          # User, Transaction, Budget
│   ├── routes/          # authRoutes, transactionRoutes, budgetRoutes, userRoutes
│   ├── utils/           # generateToken.js
│   └── package.json
└── package.json         # Root — runs both with concurrently
```

---

## Environment Variables

### `server/.env`

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/protech_et
# For MongoDB Atlas:
# MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/protech_et?retryWrites=true&w=majority
JWT_SECRET=protech_et_super_secret_jwt_key_2024_minimum_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### `client/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running

### Option 1: Run both together (recommended)

```bash
# From the ProTech-ET root folder:
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
npm run dev
```

Both servers start simultaneously:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api

### Option 2: Run separately

**Terminal 1 — Backend:**
```bash
cd server
npm install
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd client
npm install
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | /api/auth/register | Register new user | Public |
| POST | /api/auth/login | Login | Public |
| GET | /api/auth/me | Get current user | Protected |
| GET | /api/transactions | Get transactions (paginated + filtered) | Protected |
| POST | /api/transactions | Create transaction | Protected |
| PUT | /api/transactions/:id | Update transaction | Protected |
| DELETE | /api/transactions/:id | Delete transaction | Protected |
| GET | /api/transactions/summary | Get summary + category breakdown + trend | Protected |
| GET | /api/budgets | Get budgets for month/year | Protected |
| POST | /api/budgets | Create budget | Protected |
| PUT | /api/budgets/:id | Update budget | Protected |
| DELETE | /api/budgets/:id | Delete budget | Protected |
| GET | /api/budgets/alerts | Get over-threshold budgets | Protected |
| GET | /api/users/profile | Get profile | Protected |
| PUT | /api/users/profile | Update name/currency | Protected |
| PUT | /api/users/password | Change password | Protected |
| PUT | /api/users/avatar | Upload avatar | Protected |
| DELETE | /api/users/account | Delete account + all data | Protected |

---

## Health Check

```
GET http://localhost:5000/api/health
→ { "status": "ok", "message": "ProTech ET API is running" }
```

---

## MongoDB Atlas Setup (Optional)

1. Create a free account at https://www.mongodb.com/atlas
2. Create a free M0 cluster
3. Create a database user and get the connection string
4. Replace `MONGO_URI` in `server/.env` with your Atlas URI
5. Whitelist your IP address in Atlas Network Access

---

## Quick Start Guide

1. Register a new account at http://localhost:5173/register
2. Login and explore the dashboard
3. Add income transactions (e.g., Salary)
4. Add expense transactions (e.g., Food, Rent, Shopping)
5. Set monthly budgets for each category in the Budgets page
6. View analytics in the Reports page
7. Export your data as PDF or Excel
8. Toggle dark mode using the sun/moon icon in the top navbar

---

*Built with ❤️ using the MERN stack*
