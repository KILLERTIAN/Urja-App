import 'dotenv/config';
import { Pool, PoolClient, QueryResult } from 'pg';

// PostgreSQL connection pool
export const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'urja_sarthi_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err: Error) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

// Initialize database schema
export const initDatabase = async (): Promise<void> => {
  const client: PoolClient = await pool.connect();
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

      -- Equipment table for QR code scanning
      CREATE TABLE IF NOT EXISTS equipment (
        equipment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        qr_code VARCHAR(255) UNIQUE NOT NULL,
        equipment_type VARCHAR(100) NOT NULL,
        equipment_name VARCHAR(255) NOT NULL,
        manufacturer VARCHAR(255),
        model_number VARCHAR(100),
        serial_number VARCHAR(100) UNIQUE,
        installation_date DATE,
        location VARCHAR(255),
        latitude DOUBLE PRECISION,
        longitude DOUBLE PRECISION,
        voltage_rating VARCHAR(50),
        power_rating VARCHAR(50),
        transformer_type VARCHAR(100),
        cooling_type VARCHAR(100),
        oil_type VARCHAR(100),
        oil_level NUMERIC(5, 2),
        temperature NUMERIC(5, 2),
        load_percentage NUMERIC(5, 2),
        insulation_resistance NUMERIC(10, 2),
        operational_status VARCHAR(50) DEFAULT 'operational',
        health_score NUMERIC(3, 0) DEFAULT 100,
        last_inspection_date TIMESTAMP,
        next_inspection_date TIMESTAMP,
        warranty_expiry DATE,
        commissioned_date DATE,
        specifications JSONB,
        photos TEXT[],
        documents TEXT[],
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Equipment readings table
      CREATE TABLE IF NOT EXISTS equipment_readings (
        reading_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        equipment_id UUID REFERENCES equipment(equipment_id) ON DELETE CASCADE,
        reading_type VARCHAR(100) NOT NULL,
        reading_value NUMERIC(10, 2) NOT NULL,
        unit VARCHAR(50),
        status VARCHAR(50),
        recorded_by UUID REFERENCES users(user_id),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        alert_triggered BOOLEAN DEFAULT false
      );

      -- Equipment repairs table
      CREATE TABLE IF NOT EXISTS equipment_repairs (
        repair_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        equipment_id UUID REFERENCES equipment(equipment_id) ON DELETE CASCADE,
        issue_description TEXT NOT NULL,
        issue_type VARCHAR(100),
        severity VARCHAR(50) DEFAULT 'medium',
        repair_action TEXT,
        parts_replaced JSONB,
        cost NUMERIC(10, 2),
        downtime_hours NUMERIC(8, 2),
        reported_by UUID REFERENCES users(user_id),
        reported_by_name VARCHAR(255),
        repaired_by UUID REFERENCES users(user_id),
        repaired_by_name VARCHAR(255),
        reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        repair_started_at TIMESTAMP,
        repaired_at TIMESTAMP,
        status VARCHAR(50) DEFAULT 'pending',
        photos TEXT[],
        notes TEXT
      );

      -- Equipment inspections table
      CREATE TABLE IF NOT EXISTS equipment_inspections (
        inspection_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        equipment_id UUID REFERENCES equipment(equipment_id) ON DELETE CASCADE,
        inspector_id UUID REFERENCES users(user_id),
        inspector_name VARCHAR(255),
        inspection_type VARCHAR(100),
        inspection_result VARCHAR(50),
        findings TEXT,
        recommendations TEXT,
        checklist_data JSONB,
        photos TEXT[],
        signature TEXT,
        inspection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        next_inspection_date TIMESTAMP,
        duration_minutes INTEGER
      );

      -- Tasks table (for worker task management)
      CREATE TABLE IF NOT EXISTS tasks (
        task_id VARCHAR(100) PRIMARY KEY DEFAULT 'task-' || substr(md5(random()::text), 1, 8),
        substation_name VARCHAR(255) NOT NULL,
        substation_id VARCHAR(100),
        lat DOUBLE PRECISION,
        lng DOUBLE PRECISION,
        description TEXT NOT NULL,
        priority VARCHAR(50) DEFAULT 'medium',
        status VARCHAR(50) DEFAULT 'assigned',
        assigned_worker_id UUID REFERENCES users(user_id),
        checklist JSONB DEFAULT '[]',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Task reports table (submitted by workers)
      CREATE TABLE IF NOT EXISTS task_reports (
        report_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        task_id VARCHAR(100) REFERENCES tasks(task_id) ON DELETE CASCADE,
        worker_id UUID REFERENCES users(user_id),
        notes TEXT,
        severity VARCHAR(50) DEFAULT 'normal',
        checklist_data JSONB DEFAULT '[]',
        photos JSONB DEFAULT '[]',
        videos JSONB DEFAULT '[]',
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- ML Alerts table (system-generated alerts)
      CREATE TABLE IF NOT EXISTS ml_alerts (
        alert_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        alert_type VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        severity VARCHAR(50) DEFAULT 'medium',
        recommendation TEXT,
        substation_name VARCHAR(255),
        substation_id VARCHAR(100),
        lat DOUBLE PRECISION,
        lng DOUBLE PRECISION,
        confidence NUMERIC(3, 2),
        model_name VARCHAR(100),
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        resolved_at TIMESTAMP,
        task_id VARCHAR(100) REFERENCES tasks(task_id)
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
      CREATE INDEX IF NOT EXISTS idx_equipment_qr ON equipment(qr_code);
      CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(equipment_type);
      CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(operational_status);
      CREATE INDEX IF NOT EXISTS idx_readings_equipment ON equipment_readings(equipment_id);
      CREATE INDEX IF NOT EXISTS idx_readings_date ON equipment_readings(recorded_at);
      CREATE INDEX IF NOT EXISTS idx_repairs_equipment ON equipment_repairs(equipment_id);
      CREATE INDEX IF NOT EXISTS idx_repairs_status ON equipment_repairs(status);
      CREATE INDEX IF NOT EXISTS idx_inspections_equipment ON equipment_inspections(equipment_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_worker ON tasks(assigned_worker_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
      CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
      CREATE INDEX IF NOT EXISTS idx_reports_task ON task_reports(task_id);
      CREATE INDEX IF NOT EXISTS idx_reports_worker ON task_reports(worker_id);
      CREATE INDEX IF NOT EXISTS idx_alerts_status ON ml_alerts(status);
      CREATE INDEX IF NOT EXISTS idx_alerts_severity ON ml_alerts(severity);
      CREATE INDEX IF NOT EXISTS idx_alerts_created ON ml_alerts(created_at);
    `);

    // Insert sample transformer data
    await client.query(`
      INSERT INTO equipment (
        qr_code, equipment_type, equipment_name, manufacturer, model_number, 
        serial_number, installation_date, location, latitude, longitude,
        voltage_rating, power_rating, transformer_type, cooling_type, oil_type, 
        oil_level, temperature, load_percentage, insulation_resistance,
        operational_status, health_score, last_inspection_date, next_inspection_date,
        commissioned_date, specifications
      ) VALUES (
        'TRF-001-2024', 
        'Power Transformer', 
        'Main Power Transformer #1', 
        'ABB', 
        'DTR-500-66/11', 
        'ABB-2024-TRF-001', 
        '2024-01-15', 
        'Substation Alpha - 400kV', 
        20.5937, 
        78.9629,
        '66/11 kV', 
        '500 MVA', 
        'Power Transformer', 
        'ONAN (Oil Natural Air Natural)', 
        'Mineral Oil', 
        95.5, 
        45.2, 
        78.5,
        2500.0,
        'operational', 
        92, 
        NOW() - INTERVAL '15 days', 
        NOW() + INTERVAL '75 days',
        '2024-01-20',
        '{"phases": 3, "frequency": "50 Hz", "tap_changer": "OLTC", "vector_group": "Dyn11", "impedance": "12%", "weight": "85000 kg", "tank_capacity": "15000 L", "bushing_type": "Oil-Immersed"}'::jsonb
      )
      ON CONFLICT (qr_code) DO UPDATE SET
        updated_at = CURRENT_TIMESTAMP,
        temperature = EXCLUDED.temperature,
        load_percentage = EXCLUDED.load_percentage,
        oil_level = EXCLUDED.oil_level;
    `);

    console.log('✅ Database schema initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    client.release();
  }
};

export const query = (text: string, params?: any[]): Promise<QueryResult> => {
  return pool.query(text, params);
};
