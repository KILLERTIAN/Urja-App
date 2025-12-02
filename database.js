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
        
        -- Transformer specific fields
        voltage_rating VARCHAR(50),
        power_rating VARCHAR(50),
        transformer_type VARCHAR(100),
        cooling_type VARCHAR(100),
        oil_type VARCHAR(100),
        oil_level NUMERIC(5, 2),
        temperature NUMERIC(5, 2),
        load_percentage NUMERIC(5, 2),
        insulation_resistance NUMERIC(10, 2),
        
        -- Status fields
        operational_status VARCHAR(50) DEFAULT 'operational',
        health_score NUMERIC(3, 0) DEFAULT 100,
        last_inspection_date TIMESTAMP,
        next_inspection_date TIMESTAMP,
        warranty_expiry DATE,
        commissioned_date DATE,
        
        -- Metadata
        specifications JSONB,
        photos TEXT[],
        documents TEXT[],
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Equipment readings table for historical sensor data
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
        '{
          "phases": 3,
          "frequency": "50 Hz",
          "tap_changer": "OLTC",
          "vector_group": "Dyn11",
          "impedance": "12%",
          "weight": "85000 kg",
          "tank_capacity": "15000 L",
          "bushing_type": "Oil-Immersed"
        }'::jsonb
      )
      ON CONFLICT (qr_code) DO UPDATE SET
        updated_at = CURRENT_TIMESTAMP,
        temperature = EXCLUDED.temperature,
        load_percentage = EXCLUDED.load_percentage,
        oil_level = EXCLUDED.oil_level;

      -- Insert sample readings
      INSERT INTO equipment_readings (equipment_id, reading_type, reading_value, unit, status, recorded_at)
      SELECT 
        equipment_id,
        reading_type,
        reading_value,
        unit,
        CASE 
          WHEN reading_value > threshold_high THEN 'critical'
          WHEN reading_value > threshold_medium THEN 'warning'
          ELSE 'normal'
        END as status,
        recorded_at
      FROM (
        SELECT 
          e.equipment_id,
          unnest(ARRAY['Temperature', 'Oil Level', 'Load', 'Voltage', 'Current']) as reading_type,
          unnest(ARRAY[45.2, 95.5, 78.5, 65.8, 425.0]) as reading_value,
          unnest(ARRAY['°C', '%', '%', 'kV', 'A']) as unit,
          unnest(ARRAY[60, 80, 90, 70, 500]) as threshold_high,
          unnest(ARRAY[50, 70, 80, 68, 450]) as threshold_medium,
          NOW() - interval '1 hour' as recorded_at
        FROM equipment e
        WHERE e.qr_code = 'TRF-001-2024'
      ) readings
      ON CONFLICT DO NOTHING;

      -- Insert sample repair history
      INSERT INTO equipment_repairs (
        equipment_id, issue_description, issue_type, severity, repair_action,
        parts_replaced, cost, downtime_hours, reported_by_name, repaired_by_name,
        reported_at, repaired_at, status
      )
      SELECT 
        equipment_id,
        'Oil leakage detected from gasket seal',
        'Oil Leak',
        'medium',
        'Replaced gasket seal and refilled transformer oil. Performed pressure test.',
        '["Gasket Seal - Part#GS-500", "Transformer Oil - 250L"]'::jsonb,
        45000.00,
        6.5,
        'John Worker',
        'Senior Technician Mike',
        NOW() - INTERVAL '45 days',
        NOW() - INTERVAL '44 days 18 hours',
        'completed'
      FROM equipment WHERE qr_code = 'TRF-001-2024'
      ON CONFLICT DO NOTHING;

      -- Insert sample inspection
      INSERT INTO equipment_inspections (
        equipment_id, inspector_name, inspection_type, inspection_result,
        findings, recommendations, checklist_data, inspection_date, next_inspection_date
      )
      SELECT 
        equipment_id,
        'Inspector Sarah',
        'Routine Maintenance',
        'satisfactory',
        'All parameters within normal range. Minor oil discoloration observed.',
        'Monitor oil quality. Schedule oil filtration in next 2 months.',
        '{
          "items": [
            {"item": "Visual Inspection", "status": "pass"},
            {"item": "Oil Level Check", "status": "pass"},
            {"item": "Temperature Check", "status": "pass"},
            {"item": "Cooling System", "status": "pass"},
            {"item": "Electrical Connections", "status": "pass"},
            {"item": "Oil Quality", "status": "warning"}
          ]
        }'::jsonb,
        NOW() - INTERVAL '15 days',
        NOW() + INTERVAL '75 days'
      FROM equipment WHERE qr_code = 'TRF-001-2024'
      ON CONFLICT DO NOTHING;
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
