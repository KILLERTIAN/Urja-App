# PostgreSQL Backend Migration Guide

## Overview
The INDRA app backend has been migrated from in-memory storage to PostgreSQL with JWT authentication.

## 🎯 New Features
- ✅ PostgreSQL database for persistent storage
- ✅ JWT-based authentication with bcrypt password hashing
- ✅ Role-based access control (admin, manager, worker)
- ✅ User registration and login system
- ✅ All 12 asset management endpoints with database integration
- ✅ Enhanced AI prediction using real database data
- ✅ Worker assignment with authentication
- ✅ QR code scanning still works (local SQLite first, PostgreSQL API fallback)

## 📋 Prerequisites

### 1. Install PostgreSQL
**Windows:**
- Download from: https://www.postgresql.org/download/windows/
- Run installer and remember your postgres password
- Default port: 5432

**macOS:**
```bash
brew install postgresql@15
brew services start postgresql@15
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### 2. Create Database
```bash
# Access PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE indra_app;

# Exit
\q
```

## 🔧 Setup Instructions

### Step 1: Update Environment Variables
Edit `.env` file with your PostgreSQL credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=indra_app
DB_USER=postgres
DB_PASSWORD=your_actual_password

# JWT Configuration (CHANGE THIS IN PRODUCTION!)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
```

### Step 2: Install New Dependencies (Already Done)
Dependencies already installed:
- `pg` - PostgreSQL client
- `bcrypt` - Password hashing
- `jsonwebtoken` - JWT authentication
- `dotenv` - Environment variables
- `cors` - Cross-origin requests
- `express-validator` - Input validation

### Step 3: Initialize Database Schema
The database schema will be created automatically when you start the server, but you can also initialize manually:

```powershell
node -e "require('./database').initDatabase().then(() => console.log('Schema created')).catch(console.error)"
```

### Step 4: Seed Sample Data
```powershell
node seedPostgreSQL.js
```

This creates:
- 4 users (1 admin, 1 manager, 2 workers)
- 2 workers with skills and certifications
- 5 assets with QR codes
- 50 performance data points (10 per asset)
- 3 maintenance logs
- 3 fault history records

**Sample Login Credentials:**
- Admin: `admin@indra.com` / `password123`
- Manager: `manager@indra.com` / `password123`
- Worker 1: `worker1@indra.com` / `password123`
- Worker 2: `worker2@indra.com` / `password123`

### Step 5: Start Server
```powershell
node server.js
```

Expected output:
```
🚀 INDRA Backend Server running on http://0.0.0.0:3000
📱 Update your .env file with: API_BASE_URL=http://YOUR_IP:3000/api
🔌 WebSocket URL: ws://YOUR_IP:3000
```

## 📡 API Endpoints

### Authentication Endpoints
```
POST /api/auth/register         - Register new user
POST /api/auth/login            - Login (returns JWT token)
GET  /api/auth/me               - Get current user info (protected)
POST /api/auth/change-password  - Change password (protected)
```

### Asset Endpoints
```
GET  /api/assets                - Get all assets (optional auth)
GET  /api/assets/:id            - Get single asset (optional auth)
POST /api/assets/create         - Create asset (admin/manager only)
```

### Maintenance Endpoints
```
GET  /api/assets/:id/maintenance - Get maintenance logs
POST /api/maintenance/add        - Add maintenance log (protected)
```

### Performance Endpoints
```
GET  /api/assets/:id/performance - Get performance data
POST /api/performance/add        - Add performance data (protected)
```

### Fault Endpoints
```
GET  /api/assets/:id/faults     - Get fault history
POST /api/faults/add            - Add fault record (protected)
```

### Worker Endpoints
```
GET  /api/workers               - Get all workers (protected)
POST /api/assign-worker         - Assign worker to asset (admin/manager)
```

### AI Prediction
```
GET  /api/assets/:id/ai-prediction - Get AI-powered failure prediction (protected)
```

## 🔐 Authentication Flow

### 1. Register/Login
```javascript
// Register
const response = await fetch('http://your-ip:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123',
    name: 'User Name',
    role: 'worker', // optional: worker (default), manager, admin
    phone: '+91-1234567890',
    employee_id: 'EMP005',
    department: 'Maintenance'
  })
});

const { token, user } = await response.json();

// Login
const loginResponse = await fetch('http://your-ip:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { token, user } = await loginResponse.json();
```

### 2. Use Token in Requests
```javascript
const response = await fetch('http://your-ip:3000/api/assets', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

## 📱 Mobile App Integration

### Update API Client (src/api/index.ts)
Add JWT token to all requests:

```typescript
import * as SecureStore from 'expo-secure-store';

const API_BASE = process.env.API_BASE_URL || 'http://localhost:3000/api';

// Save token after login
await SecureStore.setItemAsync('jwt_token', token);

// Add to all requests
const token = await SecureStore.getItemAsync('jwt_token');
const response = await fetch(`${API_BASE}/assets`, {
  headers: {
    'Authorization': token ? `Bearer ${token}` : '',
    'Content-Type': 'application/json'
  }
});
```

## 🗄️ Database Schema

### Tables
1. **users** - User accounts with authentication
2. **workers** - Worker profiles (extends users)
3. **assets** - Industrial assets/equipment
4. **maintenance_logs** - Maintenance history
5. **performance_data** - Real-time sensor data
6. **fault_history** - Fault and downtime records

### Relationships
- `workers.user_id` → `users.user_id`
- `assets.assigned_worker_id` → `workers.worker_id`
- `maintenance_logs.asset_id` → `assets.asset_id`
- `maintenance_logs.performed_by` → `users.user_id`
- `performance_data.asset_id` → `assets.asset_id`
- `fault_history.asset_id` → `assets.asset_id`
- `fault_history.reported_by` → `users.user_id`

## 🔍 Testing the API

### Using cURL
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"worker1@indra.com","password":"password123"}'

# Get assets (with token)
curl http://localhost:3000/api/assets \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Get AI prediction
curl http://localhost:3000/api/assets/TRF-001/ai-prediction \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Using Postman
1. Import endpoints from this document
2. Set Authorization type to "Bearer Token"
3. Add token from login response

## 🚨 Troubleshooting

### Database Connection Error
```
Error: password authentication failed for user "postgres"
```
**Solution:** Update `DB_PASSWORD` in `.env` file with correct password

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::3000
```
**Solution:** Change `PORT` in `.env` or stop other process on port 3000

### Schema Initialization Failed
```
ERROR: relation "users" does not exist
```
**Solution:** Run schema initialization:
```powershell
node -e "require('./database').initDatabase()"
```

### JWT Token Invalid
```
401 Unauthorized: Invalid token
```
**Solution:** 
- Check if token is being sent in `Authorization: Bearer <token>` header
- Token may have expired (default: 7 days) - login again
- Ensure `JWT_SECRET` in `.env` hasn't changed

## 📊 Performance Optimization

The database includes these indices for optimal query performance:
- `idx_assets_type` - Fast asset filtering by type
- `idx_assets_status` - Fast status queries
- `idx_assets_criticality` - Priority-based queries
- `idx_maintenance_asset_date` - Maintenance history lookups
- `idx_performance_asset_time` - Time-series data queries
- `idx_fault_asset_date` - Fault history analysis
- `idx_workers_availability` - Available worker searches

## 🔒 Security Best Practices

1. **Change JWT_SECRET** in production (use long random string)
2. **Use HTTPS** for production API
3. **Rotate passwords** regularly
4. **Limit token expiry** for sensitive operations
5. **Use environment-specific** `.env` files
6. **Don't commit** `.env` file to Git (already in .gitignore)

## 📝 Next Steps

1. ✅ PostgreSQL backend running with authentication
2. 🔄 Update mobile app to use JWT tokens
3. 🔄 Implement token refresh mechanism
4. 🔄 Add user profile management screens
5. 🔄 Implement offline sync with conflict resolution
6. 🔄 Add push notifications for real-time updates
7. 🔄 Create admin dashboard for user management

## 📚 Additional Resources

- PostgreSQL Docs: https://www.postgresql.org/docs/
- JWT.io: https://jwt.io/
- Express Security: https://expressjs.com/en/advanced/best-practice-security.html
- Bcrypt: https://www.npmjs.com/package/bcrypt

---

**Need Help?** Check the error logs in the server console or review the API response messages for detailed error information.
