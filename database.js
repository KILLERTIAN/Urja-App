require('dotenv').config();
const { Pool } = require('pg');

// PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'indra_app',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

// Initialize database schema
const initDatabase = async () => {
  const client = await pool.connect();
  try {
    console.log('🔄 Initializing database schema...');

    await client.query(`
      -- Users table (for authentication)
      CREATE TABLE IF NOT EXISTS users (
        user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'worker',
        phone_number VARCHAR(50),
        employee_id VARCHAR(100),
        department VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Workers table (extended user info)
      CREATE TABLE IF NOT EXISTS workers (
        worker_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        assigned_assets JSONB DEFAULT '[]',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Assets table
      CREATE TABLE IF NOT EXISTS assets (
        asset_id VARCHAR(100) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(100) NOT NULL,
        voltage_level VARCHAR(50) NOT NULL,
        serial_number VARCHAR(100) NOT NULL,
        manufacturer VARCHAR(255),
        installation_date TIMESTAMP,
        qr_code_url TEXT,
        latitude DOUBLE PRECISION,
        longitude DOUBLE PRECISION,
        last_maintenance_date TIMESTAMP,
        next_maintenance_due TIMESTAMP,
        current_status VARCHAR(50) DEFAULT 'Operational',
        assigned_worker_id UUID REFERENCES users(user_id),
        assigned_worker_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Maintenance logs table
      CREATE TABLE IF NOT EXISTS maintenance_logs (
        log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        asset_id VARCHAR(100) REFERENCES assets(asset_id) ON DELETE CASCADE,
        performed_by UUID REFERENCES users(user_id),
        performed_by_name VARCHAR(255) NOT NULL,
        date TIMESTAMP NOT NULL,
        work_details TEXT,
        faults_found JSONB DEFAULT '[]',
        parts_replaced JSONB DEFAULT '[]',
        expected_next_service TIMESTAMP,
        images JSONB DEFAULT '[]',
        status VARCHAR(50) DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Performance data table
      CREATE TABLE IF NOT EXISTS performance_data (
        record_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        asset_id VARCHAR(100) REFERENCES assets(asset_id) ON DELETE CASCADE,
        timestamp TIMESTAMP NOT NULL,
        load_value DOUBLE PRECISION,
        temperature DOUBLE PRECISION,
        oil_level DOUBLE PRECISION,
        vibration_data DOUBLE PRECISION,
        alarms_generated JSONB DEFAULT '[]',
        voltage DOUBLE PRECISION,
        current DOUBLE PRECISION,
        frequency DOUBLE PRECISION,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Fault history table
      CREATE TABLE IF NOT EXISTS fault_history (
        fault_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        asset_id VARCHAR(100) REFERENCES assets(asset_id) ON DELETE CASCADE,
        timestamp TIMESTAMP NOT NULL,
        fault_type VARCHAR(100) NOT NULL,
        description TEXT,
        severity VARCHAR(50) NOT NULL,
        cleared_by UUID REFERENCES users(user_id),
        cleared_by_name VARCHAR(255),
        actions_taken TEXT,
        resolved_at TIMESTAMP,
        downtime INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Indices for performance
      CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);
      CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(current_status);
      CREATE INDEX IF NOT EXISTS idx_assets_worker ON assets(assigned_worker_id);
      CREATE INDEX IF NOT EXISTS idx_maintenance_asset ON maintenance_logs(asset_id);
      CREATE INDEX IF NOT EXISTS idx_maintenance_date ON maintenance_logs(date);
      CREATE INDEX IF NOT EXISTS idx_performance_asset ON performance_data(asset_id);
      CREATE INDEX IF NOT EXISTS idx_performance_timestamp ON performance_data(timestamp);
      CREATE INDEX IF NOT EXISTS idx_fault_asset ON fault_history(asset_id);
      CREATE INDEX IF NOT EXISTS idx_fault_severity ON fault_history(severity);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);

    console.log('✅ Database schema initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  pool,
  initDatabase,
  query: (text, params) => pool.query(text, params),
};
