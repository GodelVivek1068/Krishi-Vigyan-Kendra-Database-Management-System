# 🌾 KVK Database Management System

A full-stack web application for **Krishi Vigyan Kendra (KVK)** to manage farmer records, agricultural activities, training programmes, and extension activities.

---

## 📁 Project Structure

```
kvk-system/
├── backend/                   # Node.js + Express API
│   ├── routes/
│   │   ├── auth.js            # Login, register, JWT refresh, user management
│   │   ├── records.js         # CRUD for all 7 modules
│   │   ├── reports.js         # Cross-module reporting + export
│   │   ├── departments.js     # Department master data
│   │   └── backup.js          # DB backup & restore + activity logs
│   ├── middleware/
│   │   └── auth.js            # JWT verification + role guards
│   ├── database.js            # SQLite init + seeding
│   ├── server.js              # Express app entry point
│   ├── .env.example           # Environment config template
│   └── package.json
│
└── frontend/                  # React 18 SPA
    ├── public/
    │   └── index.html
    └── src/
        ├── context/
        │   └── AuthContext.js # Global auth state (login/logout/user)
        ├── utils/
        │   └── api.js         # Axios instance with auto token refresh
        ├── components/
        │   └── Sidebar.js     # Navigation sidebar
        ├── pages/
        │   ├── Login.js
        │   ├── ModulePage.js  # Reusable CRUD page (all 7 modules use this)
        │   ├── Reports.js
        │   ├── BackupRestore.js
        │   └── UserManagement.js
        ├── App.js             # Routes + layout
        └── index.js
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- npm v9+

---

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment config
cp .env.example .env

# Edit .env (update JWT_SECRET!)
# JWT_SECRET=your_super_secret_key_here
# PORT=5000

# Start server
npm start
# OR with auto-reload:
npm run dev
```

Backend runs at: **http://localhost:5000**

**Default login credentials:**
| Username | Password | Role |
|----------|----------|------|
| `admin`  | `Admin@123` | Admin (full access) |
| `viewer` | `Viewer@123` | Viewer (read-only) |

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start React dev server
npm start
```

Frontend runs at: **http://localhost:3000**

---

## 🔐 Authentication System

### Flow
```
User → Login Page → POST /api/auth/login
     ← Access Token (8h) + Refresh Token (7d)
     → Store in localStorage
     → All API calls use: Authorization: Bearer <token>

On 401 (expired) → POST /api/auth/refresh → New tokens
On refresh fail  → Redirect to /login
```

### Roles & Permissions
| Role | Permissions |
|------|------------|
| **admin** | Full CRUD + User Management + Backup/Restore |
| **operator** | Full CRUD on all modules + Reports |
| **viewer** | Read-only access to all data |

### API Endpoints

#### Auth
```
POST   /api/auth/login              Login
POST   /api/auth/refresh            Refresh access token
POST   /api/auth/logout             Logout (clears refresh token)
GET    /api/auth/me                 Get current user
POST   /api/auth/change-password    Change own password
GET    /api/auth/users              List users (admin)
POST   /api/auth/users              Create user (admin)
PUT    /api/auth/users/:id          Update user (admin)
DELETE /api/auth/users/:id          Delete user (admin)
```

#### Records (all 7 modules)
```
GET    /api/records/:module         List + filter + paginate
GET    /api/records/:module/:id     Single record
POST   /api/records/:module         Create record
PUT    /api/records/:module/:id     Update record
DELETE /api/records/:module/:id     Delete record
```

**Module names:**
- `visitor_farmers`
- `on_farm_testing`
- `front_line_demonstrations`
- `training_programmes`
- `vocational_training`
- `extension_activities`
- `other_extension`

#### Reports
```
GET    /api/reports                 All records with filters
GET    /api/reports/summary         Stats per module
```

#### Departments
```
GET    /api/departments             List departments
POST   /api/departments             Add department (admin)
DELETE /api/departments/:id         Remove department (admin)
```

#### Backup
```
POST   /api/backup/backup           Download DB backup file
POST   /api/backup/restore          Restore from file
GET    /api/backup/logs             Activity logs
```

---

## 🗄️ Database Schema (SQLite)

### `users`
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto |
| username | TEXT UNIQUE | Login name |
| password | TEXT | bcrypt hashed |
| full_name | TEXT | Display name |
| role | TEXT | admin/operator/viewer |
| department | TEXT | Optional |
| is_active | INTEGER | 0=disabled |
| last_login | TEXT | ISO datetime |
| refresh_token | TEXT | Current refresh token |

### `farmer_records`
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto |
| module | TEXT | One of 7 modules |
| farmer_name | TEXT | Required |
| village | TEXT | Required |
| contact_number | TEXT | Required |
| date | TEXT | YYYY-MM-DD |
| department | TEXT | Required |
| season | TEXT | Kharif/Rabi/Zaid/N/A |
| activity_type | TEXT | Module-specific |
| description | TEXT | Optional |
| remarks | TEXT | Optional |
| created_by | INTEGER | FK users.id |
| updated_by | INTEGER | FK users.id |

### `activity_log`
Tracks every login, logout, create, update, delete, backup action.

---

## 🏗️ Architecture

```
React SPA (port 3000)
    │
    │ HTTP (proxied in dev)
    ▼
Express API (port 5000)
    │
    ├── Rate limiting (express-rate-limit)
    ├── Security headers (helmet)
    ├── CORS
    ├── JWT Auth middleware
    │
    ▼
SQLite Database (kvk_database.db)
```

---

## 🌐 Production Deployment

### Build React
```bash
cd frontend
npm run build
```

### Serve with Express
Add to `backend/server.js`:
```js
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend/build')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/build/index.html')));
```

### Environment Variables for Production
```env
PORT=5000
JWT_SECRET=very_long_random_string_minimum_32_chars
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d
NODE_ENV=production
DB_PATH=/var/data/kvk_database.db
FRONTEND_URL=https://your-domain.com
```

---

## 🔒 Security Features

- **bcrypt** password hashing (cost factor 12)
- **JWT** with short-lived access tokens (8h) + rotating refresh tokens (7d)
- **Rate limiting** on login (10 req/15min) and API (300 req/min)
- **Helmet** security headers
- **Role-based access control** (RBAC)
- **Input validation** with express-validator
- **Activity logging** for all mutations
- Refresh tokens stored in DB and invalidated on logout

---

## 📝 Notes

- The database (`kvk_database.db`) is created automatically on first run in the `backend/` directory.
- All dates are stored as `YYYY-MM-DD` in the database; the UI displays `DD-MM-YYYY`.
- Reports can be exported as CSV (client-side) or printed as PDF (browser print).
- The `backups/` folder is created automatically when a backup is triggered.
