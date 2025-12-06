# 🔐 Login Credentials

## Mobile App (Field Workers)

### Primary Worker Account
- **Email:** `om@urjasarthi.com`
- **Password:** `om123456`
- **Role:** Field Worker
- **Department:** Field Operations
- **Employee ID:** EMP-WORK-001

### Secondary Worker Account
- **Email:** `rohit@urjasarthi.com`
- **Password:** `rohit123456`
- **Role:** Field Worker
- **Department:** Field Operations
- **Employee ID:** EMP-WORK-002

---

## Website (Admin Dashboard)

### Admin Account
- **Email:** `admin@urjasarthi.com`
- **Password:** `admin123`
- **Role:** Administrator
- **Department:** Administration
- **Employee ID:** EMP-ADMIN-001

---

## Database Access

### PostgreSQL
- **Database:** `urja_sarthi_db`
- **User:** `om` (your macOS username)
- **Password:** (empty)
- **Host:** `localhost`
- **Port:** `5432`

---

## API Endpoints

### Backend Server
- **URL:** `http://localhost:4000` (or `http://YOUR_IP:4000`)
- **Health Check:** `http://localhost:4000/health`

### Mobile App API
- **Base URL:** `http://192.168.1.35:4000/api` (update IP in `.env`)

---

## Quick Test

### Test Backend Login
```bash
# Test worker login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"om@urjasarthi.com","password":"om123456"}'

# Test admin login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@urjasarthi.com","password":"admin123"}'
```

### Test Tasks Endpoint
```bash
curl http://localhost:4000/api/worker/tasks
```

---

## Notes

- All passwords are hashed using bcrypt in the database
- Mobile app credentials are pre-filled for quick testing
- Website admin credentials are pre-filled for quick testing
- Change these credentials in production!

---

## Need Help?

If you can't login:
1. Make sure PostgreSQL is running: `brew services list`
2. Check if database exists: `psql -l | grep urja`
3. Re-seed the database: `npm run db:seed`
4. Check backend is running: `curl http://localhost:4000/health`
