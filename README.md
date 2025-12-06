# Urja Sarthi - EHV Substation Management System

A comprehensive mobile and web application for managing Extra High Voltage (EHV) substations, field worker tasks, and equipment maintenance.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 18
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Installation

1. **Clone and Install Dependencies**
```bash
cd Urja-App
npm install --legacy-peer-deps
```

2. **Setup PostgreSQL Database**
```bash
# Start PostgreSQL (if not running)
brew services start postgresql@18

# Create database and seed data
npm run db:init
npm run db:seed
```

3. **Configure Environment**

Update `.env` file with your computer's IP address:
```bash
# Find your IP address
ifconfig | grep "inet " | grep -v 127.0.0.1

# Update .env
API_BASE_URL=http://YOUR_IP:4000/api
WEBSOCKET_URL=ws://YOUR_IP:4000
```

4. **Start All Services**
```bash
npm run dev:all
```

This starts:
- Backend server on port 4000
- Expo development server on port 8081

## 🔐 Login Credentials

### Mobile App (Worker Login)
- **Email:** `om@urjasarthi.com`
- **Password:** `om123456`
- **Role:** Field Worker

### Website (Admin Login)
- **Email:** `admin@urjasarthi.com`
- **Password:** `admin123`
- **Role:** Administrator

### Additional Test Account
- **Email:** `rohit@urjasarthi.com`
- **Password:** `rohit123456`
- **Role:** Field Worker

## 📱 Mobile App Features

- **Task Management:** View and complete assigned substation tasks
- **QR Code Scanner:** Scan equipment QR codes for instant details
- **Offline Support:** Work without internet, sync when connected
- **Real-time Updates:** WebSocket connection for live task updates
- **Photo/Video Reports:** Capture and submit maintenance reports
- **Map View:** Navigate to substations with integrated maps

## 🌐 Website Features

- **Admin Dashboard:** Monitor all field workers and tasks
- **Task Assignment:** Assign tasks to workers
- **Analytics:** View performance metrics and reports
- **User Management:** Manage worker accounts

## 🛠️ Development Commands

```bash
# Start backend only
npm run server:dev

# Start mobile app only
npm start

# Start both (recommended)
npm run dev:all

# Clear cache and restart
npm run reset

# Run tests
npm test

# Build for production
npm run build:prod:android
```

## 📂 Project Structure

```
Urja-App/
├── src/
│   ├── screens/          # App screens
│   ├── components/       # Reusable components
│   ├── navigation/       # Navigation setup
│   ├── api/             # API calls
│   ├── hooks/           # Custom React hooks
│   ├── store/           # State management
│   └── libs/            # Utilities
├── server.ts            # Backend server
├── database.ts          # Database setup
├── routes/              # API routes
├── middleware/          # Express middleware
└── .env                 # Environment variables
```

## 🔧 Configuration

### Backend (server.ts)
- Port: 4000
- Database: PostgreSQL
- Authentication: Simple email/password (no JWT)

### Mobile App
- Framework: Expo SDK 54
- Navigation: React Navigation
- State: Zustand
- Database: SQLite (offline storage)

### Database Schema
- users
- workers
- assets
- equipment
- maintenance_logs
- performance_data
- fault_history

## 📊 Mock Data

The app includes 4 mock tasks for testing:
1. Powai 220kV Substation - High priority
2. Andheri 132kV Substation - Urgent (in progress)
3. Bandra 400kV Substation - Medium priority
4. Vikhroli 132kV Substation - Completed

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if port 4000 is in use
lsof -ti:4000 | xargs kill -9

# Restart PostgreSQL
brew services restart postgresql@18
```

### Mobile app can't connect
1. Check your IP address in `.env`
2. Ensure backend is running on port 4000
3. Check firewall settings
4. Try using `http://localhost:4000/api` for iOS simulator

### Database errors
```bash
# Reset database
dropdb urja_sarthi_db
createdb urja_sarthi_db
npm run db:init
npm run db:seed
```

## � AoPI Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register new user
- `GET /api/auth/users` - Get all users

### Tasks
- `GET /api/worker/tasks` - Get worker tasks
- `POST /api/worker/reports` - Submit task report

### Assets
- `GET /api/assets` - Get all assets
- `GET /api/assets/:id` - Get asset by ID

### Equipment
- `GET /api/equipment/scan/:qrCode` - Scan QR code

## 🚀 Deployment

### Mobile App
```bash
# Build development version
npm run build:dev:android

# Build production version
npm run build:prod:android
```

### Backend
```bash
# Build TypeScript
npm run backend:build

# Start production server
npm run backend:start
```

## 📄 License

MIT License - See LICENSE file for details

## 👥 Team

Developed for Smart India Hackathon 2024

## 🆘 Support

For issues and questions, please check the troubleshooting section or contact the development team.
