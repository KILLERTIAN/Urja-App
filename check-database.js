const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'indra_power_systems',
  password: process.env.DB_PASSWORD || 'postgres',
  port: process.env.DB_PORT || 5432,
});

async function checkDatabase() {
  try {
    console.log('🔍 Checking database connection...');
    
    // Test connection
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Check if equipment tables exist
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema='public' 
      AND table_name LIKE 'equipment%'
      ORDER BY table_name;
    `;
    
    const tablesResult = await client.query(tablesQuery);
    console.log('📋 Equipment tables found:', tablesResult.rows.map(row => row.table_name));
    
    if (tablesResult.rows.length === 0) {
      console.log('❌ No equipment tables found. Creating them...');
      await createEquipmentTables(client);
    }
    
    // Check if TRF-001-2024 data exists
    const equipmentCheck = await client.query('SELECT COUNT(*) as count FROM equipment WHERE qr_code = $1', ['TRF-001-2024']);
    const equipmentCount = equipmentCheck.rows[0].count;
    
    console.log('🔧 Equipment TRF-001-2024 exists:', equipmentCount > 0 ? 'YES' : 'NO');
    
    if (equipmentCount === 0) {
      console.log('➕ Adding sample equipment data...');
      await insertSampleData(client);
    }
    
    // Test the actual query that the API uses
    console.log('🧪 Testing equipment scan query...');
    const testQuery = await client.query('SELECT * FROM equipment WHERE qr_code = $1', ['TRF-001-2024']);
    
    if (testQuery.rows.length > 0) {
      console.log('✅ Equipment found:', testQuery.rows[0].equipment_name);
      console.log('📊 Health Score:', testQuery.rows[0].health_score + '%');
      console.log('⚡ Status:', testQuery.rows[0].operational_status);
    } else {
      console.log('❌ Equipment TRF-001-2024 not found in database');
    }
    
    client.release();
    
  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await pool.end();
  }
}

async function createEquipmentTables(client) {
  const createTables = `
    -- Equipment main table
    CREATE TABLE IF NOT EXISTS equipment (
      equipment_id SERIAL PRIMARY KEY,
      qr_code VARCHAR(50) UNIQUE NOT NULL,
      equipment_name VARCHAR(200) NOT NULL,
      equipment_type VARCHAR(100) NOT NULL,
      model_number VARCHAR(100),
      manufacturer VARCHAR(100),
      serial_number VARCHAR(100),
      installation_date DATE,
      location VARCHAR(255),
      operational_status VARCHAR(50) DEFAULT 'operational',
      health_score INTEGER DEFAULT 100,
      voltage_rating VARCHAR(50),
      power_rating VARCHAR(50),
      current_rating VARCHAR(50),
      frequency VARCHAR(20),
      transformer_type VARCHAR(100),
      cooling_type VARCHAR(50),
      oil_type VARCHAR(50),
      oil_level DECIMAL(5,2),
      temperature DECIMAL(5,2),
      load_percentage DECIMAL(5,2),
      insulation_resistance VARCHAR(50),
      tap_changer_position INTEGER,
      last_inspection_date DATE,
      next_inspection_date DATE,
      specifications JSONB,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    -- Equipment readings table
    CREATE TABLE IF NOT EXISTS equipment_readings (
      reading_id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(equipment_id) ON DELETE CASCADE,
      reading_type VARCHAR(50) NOT NULL,
      reading_value DECIMAL(10,2) NOT NULL,
      unit VARCHAR(20),
      status VARCHAR(20) DEFAULT 'normal',
      recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      recorded_by INTEGER,
      recorded_by_name VARCHAR(100),
      notes TEXT,
      alert_triggered BOOLEAN DEFAULT FALSE
    );
    
    -- Equipment repairs table
    CREATE TABLE IF NOT EXISTS equipment_repairs (
      repair_id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(equipment_id) ON DELETE CASCADE,
      issue_description TEXT NOT NULL,
      issue_type VARCHAR(100),
      severity VARCHAR(20) DEFAULT 'medium',
      repair_action TEXT,
      parts_replaced JSONB,
      cost DECIMAL(10,2),
      downtime_hours DECIMAL(5,2),
      reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      reported_by INTEGER,
      reported_by_name VARCHAR(100),
      repair_started_at TIMESTAMP,
      repaired_at TIMESTAMP,
      repaired_by INTEGER,
      repaired_by_name VARCHAR(100),
      status VARCHAR(20) DEFAULT 'pending'
    );
    
    -- Equipment inspections table
    CREATE TABLE IF NOT EXISTS equipment_inspections (
      inspection_id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(equipment_id) ON DELETE CASCADE,
      inspector_id INTEGER,
      inspector_name VARCHAR(100),
      inspection_type VARCHAR(100),
      inspection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      inspection_result VARCHAR(50),
      findings TEXT,
      recommendations TEXT,
      checklist_data JSONB,
      photos TEXT[],
      next_inspection_date DATE
    );
    
    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_equipment_qr_code ON equipment(qr_code);
    CREATE INDEX IF NOT EXISTS idx_equipment_type ON equipment(equipment_type);
    CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(operational_status);
    CREATE INDEX IF NOT EXISTS idx_readings_equipment_id ON equipment_readings(equipment_id);
    CREATE INDEX IF NOT EXISTS idx_readings_recorded_at ON equipment_readings(recorded_at DESC);
  `;
  
  await client.query(createTables);
  console.log('✅ Equipment tables created successfully');
}

async function insertSampleData(client) {
  const insertEquipment = `
    INSERT INTO equipment (
      qr_code, equipment_name, equipment_type, model_number, manufacturer, 
      serial_number, installation_date, location, operational_status, health_score,
      voltage_rating, power_rating, current_rating, frequency, transformer_type,
      cooling_type, oil_type, oil_level, temperature, load_percentage,
      insulation_resistance, tap_changer_position, last_inspection_date, next_inspection_date,
      specifications
    ) VALUES (
      'TRF-001-2024',
      'Main Power Transformer #1',
      'Power Transformer',
      'ABB DTR-500-66/11',
      'ABB',
      'ABB-TRF-2024-001',
      '2024-01-15',
      'Substation A - Bay 1',
      'operational',
      92,
      '66/11 kV',
      '500 MVA',
      '4370/26240 A',
      '50 Hz',
      '3-Phase Power Transformer',
      'ONAN',
      'Mineral Oil',
      95.5,
      45.2,
      78.5,
      '5000 MΩ',
      7,
      CURRENT_DATE - INTERVAL '15 days',
      CURRENT_DATE + INTERVAL '75 days',
      '{"phases": 3, "tap_changer": "OLTC", "vector_group": "Dyn11", "impedance": "12%", "weight": "85000 kg", "tank_capacity": "15000 L"}'
    )
    ON CONFLICT (qr_code) DO NOTHING;
  `;
  
  await client.query(insertEquipment);
  
  // Insert sample repair record
  const insertRepair = `
    INSERT INTO equipment_repairs (
      equipment_id, issue_description, issue_type, severity, repair_action,
      parts_replaced, cost, downtime_hours, reported_at, reported_by_name,
      repaired_at, repaired_by_name, status
    ) VALUES (
      (SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'),
      'Oil leakage detected from main tank seal',
      'Oil System',
      'high',
      'Replaced oil seal and refilled oil',
      '{"oil_seal": 1, "mineral_oil": "500L"}',
      45000,
      6.5,
      CURRENT_TIMESTAMP - INTERVAL '45 days',
      'John Maintenance',
      CURRENT_TIMESTAMP - INTERVAL '44 days',
      'Mike Technician',
      'completed'
    );
  `;
  
  await client.query(insertRepair);
  
  // Insert sample inspection
  const insertInspection = `
    INSERT INTO equipment_inspections (
      equipment_id, inspector_name, inspection_type, inspection_result,
      findings, recommendations, inspection_date, next_inspection_date,
      checklist_data
    ) VALUES (
      (SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'),
      'Sarah Inspector',
      'Routine Maintenance',
      'satisfactory',
      'All parameters within normal range. Oil quality good.',
      'Continue regular monitoring. Schedule next inspection in 90 days.',
      CURRENT_TIMESTAMP - INTERVAL '15 days',
      CURRENT_DATE + INTERVAL '75 days',
      '{"oil_quality": "pass", "cooling_system": "pass", "electrical_connections": "pass", "overall_condition": "good"}'
    );
  `;
  
  await client.query(insertInspection);
  
  // Insert sample readings
  const insertReadings = `
    INSERT INTO equipment_readings (equipment_id, reading_type, reading_value, unit, status, recorded_by_name, notes)
    VALUES 
    ((SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'), 'Temperature', 45.2, '°C', 'normal', 'Auto Sensor', 'Automated reading'),
    ((SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'), 'Oil Level', 95.5, '%', 'normal', 'Auto Sensor', 'Automated reading'),
    ((SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'), 'Load', 78.5, '%', 'normal', 'Auto Sensor', 'Current load reading'),
    ((SELECT equipment_id FROM equipment WHERE qr_code = 'TRF-001-2024'), 'Voltage', 65.8, 'kV', 'normal', 'Auto Sensor', 'Primary voltage reading');
  `;
  
  await client.query(insertReadings);
  
  console.log('✅ Sample equipment data inserted successfully');
}

// Run the check
checkDatabase();