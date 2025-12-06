# Urja Sarthi - EHV Substation Management System

A comprehensive mobile and web application for managing Extra High Voltage (EHV) substations, field worker tasks, and equipment maintenance.

---

## 🔑 Quick Login Credentials

### Mobile App (Worker)
```
Email: om@urjasarthi.com
Password: om123456
```

### Website (Admin Dashboard)
```
Email: admin@urjasarthi.com
Password: admin123
```

**Website URLs:**
- Login: http://localhost:3000/login
- Sign In: http://localhost:3000/signin
- Sign Up: http://localhost:3000/signup

### Additional Test Account
```
Email: rohit@urjasarthi.com
Password: rohit123456
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 18
- Expo CLI
- iOS Simulator (Mac) or Android Emulator
- Docker & Docker Compose (for sensor data backend)
- Python 3.9+ (for sensor data generator)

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

3. **Setup Sensor Data Backend (Python + InfluxDB)**

The sensor data backend provides real-time monitoring data for transformers, circuit breakers, and other equipment.

```bash
# Navigate to backend directory
cd "../Urja Sarthi/backend"

# Install Python dependencies
pip3 install -r requirements.txt

# Start Docker containers (InfluxDB + FastAPI)
docker-compose up -d

# Verify containers are running
docker ps
# You should see: influxdb3-core, influxdb3-ui, fastapi-backend

# Start the data generator
python3 generator.py
```

**Services:**
- InfluxDB: http://localhost:8086 (time-series database)
- InfluxDB UI: http://localhost:8888 (web interface)
- FastAPI Backend: http://localhost:8000 (sensor data API)
- Generator: Writes real-time sensor data to InfluxDB

**To stop services:**
```bash
# Stop generator (Ctrl+C)
# Stop Docker containers
docker-compose down
```

4. **Configure Environment**

Update `.env` file with your computer's IP address:
```bash
# Find your IP address
ifconfig | grep "inet " | grep -v 127.0.0.1

# Update .env
API_BASE_URL=http://YOUR_IP:4000/api
WEBSOCKET_URL=ws://YOUR_IP:4000
```

5. **Start All Services**
```bash
# Start mobile app backend + expo
npm run dev:all
```

This starts:
- Backend server on port 4000 (mobile/website API)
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

## 🌐 Website (Admin Dashboard)

### Setup & Run

```bash
# Navigate to website directory
cd "../Urja Sarthi/frontend"

# Install dependencies
npm install

# Start development server
npm run dev
```

Website will be available at: http://localhost:3000

### Features

- **Admin Dashboard:** Monitor all field workers and tasks
- **Task Assignment:** Assign tasks to workers
- **Analytics:** View performance metrics and reports
- **User Management:** Manage worker accounts
- **Digital Twin:** 3D visualization of substations

### Authentication Pages

- **Login:** `/login` - Simple admin login (pre-filled credentials)
- **Sign In:** `/signin` - Full-featured sign in page
- **Sign Up:** `/signup` - Register new admin accounts

All pages connect to the unified backend on port 4000 and validate admin role access.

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
Urja-App/                           # Mobile App & Backend
├── src/
│   ├── screens/                    # App screens
│   ├── components/                 # Reusable components
│   ├── navigation/                 # Navigation setup
│   ├── api/                        # API calls
│   ├── hooks/                      # Custom React hooks
│   ├── store/                      # State management
│   └── libs/                       # Utilities
├── server.ts                       # Backend server (port 4000)
├── database.ts                     # Database setup
├── routes/                         # API routes
│   └── auth.ts                     # Authentication endpoints
├── middleware/                     # Express middleware
└── .env                            # Environment variables

Urja Sarthi/frontend/               # Admin Website (Next.js)
├── app/
│   ├── login/                      # Simple login page
│   ├── signin/                     # Full sign in page
│   ├── signup/                     # Registration page
│   ├── dashboard/                  # Admin dashboard
│   └── digital-twin/               # 3D visualization
└── package.json                    # Website dependencies
```

## 🔧 Configuration

### Port Configuration

- **Mobile/Website Backend (TypeScript):** Port 4000
- **Sensor Data Backend (Python/FastAPI):** Port 8000
- **Website (Next.js):** Port 3000/3001
- **PostgreSQL:** Port 5432
- **InfluxDB:** Port 8086
- **InfluxDB UI:** Port 8888
- **Expo Dev Server:** Port 8081

### Backend (server.ts)
- Port: 4000
- Database: PostgreSQL
- Authentication: Simple email/password (no JWT)
- Purpose: Mobile app & website API (tasks, auth, reports)

### Sensor Data Backend (server.py)
- Port: 8000
- Database: InfluxDB 3 Core
- Purpose: Real-time sensor data from substation equipment
- ML Models: Anomaly detection, fault classification, load forecasting, predictive maintenance

### Mobile App
- Framework: Expo SDK 54
- Navigation: React Navigation
- State: Zustand
- Database: SQLite (offline storage)

### Database Schema (PostgreSQL)
- users
- workers
- assets
- equipment
- maintenance_logs
- performance_data
- fault_history
- tasks
- task_reports
- ml_alerts

### Time-Series Data (InfluxDB)
- transformer
- circuit_breaker
- bus
- weather
- battery
- isolator
- current_transformer
- voltage_transformer
- lightning_arrester

## 📊 Real-Time Sensor Data

The system generates comprehensive real-time sensor data for a complete 400/220kV substation:

### Equipment Monitored

**Power Transformers (2 units: PT-1, PT-2)**
- Oil temperatures (top/bottom), winding temperatures, hotspot temperature
- Load (MVA), active/reactive power (MW/MVAR)
- HV/LV voltages and currents
- Power factor, efficiency, tap position
- Dissolved Gas Analysis (H2, CH4, C2H4, C2H6, C2H2, CO, CO2)
- Bushing temperatures, cooling system status
- Alarms (OLT, WTI)

**Circuit Breakers (10 units: 400kV & 220kV)**
- SF6 pressure, oil temperature
- Contact wear percentage, operation counter
- Spring charged status, coil health
- Trip/close coil resistance

**Bus Sections (BUS-400, BUS-220)**
- Voltage, frequency, power factor
- Current imbalance, energized status

**Weather Station**
- Ambient temperature, humidity
- Wind speed/direction, atmospheric pressure
- Solar radiation, rainfall

**Battery Banks (2 units)**
- DC voltage, state of charge
- Temperature, discharge current
- Earth fault alarms

**Additional Equipment**
- Isolators (12 units)
- Current Transformers (10 units)
- Voltage Transformers (4 units)
- Lightning Arresters (5 units)
- Protection Relays (5 units)
- Charger/Rectifiers (2 units)
- UPS Systems (1 unit)
- RTU Units (3 units)
- Merging Units (2 units)
- Fire Detection Zones (3 zones)
- CCTV Cameras (4 units)
- Earthing Grid Monitoring

### ML Integration

The system includes 4 ML models for predictive analytics:

1. **Anomaly Detection** - Detects abnormal electrical parameters
2. **Fault Classification** - Classifies electrical faults (LG, LL, LLG, LLLG)
3. **Load Forecasting** - Predicts future load for grid planning
4. **Predictive Maintenance** - DGA analysis for transformer health

ML alerts are automatically generated and displayed in the dashboard.

### Mock Task Data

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

### Sensor data not showing
```bash
# Check if Docker containers are running
cd "../Urja Sarthi/backend"
docker ps

# Restart Docker containers
docker-compose down
docker-compose up -d

# Check if generator is running
ps aux | grep generator.py

# Start generator if not running
python3 generator.py

# Test API endpoints
curl http://localhost:8000/health
curl http://localhost:8000/api/transformer/latest?limit=1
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

### Docker issues
```bash
# Remove all containers and volumes
docker-compose down -v

# Rebuild and restart
docker-compose up -d --build

# View logs
docker-compose logs -f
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
