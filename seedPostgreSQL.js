// Seed PostgreSQL database with sample data
require('dotenv').config();
const pool = require('./database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...\n');

    // 1. Seed Users
    console.log('👥 Creating users...');
    const password = await bcrypt.hash('password123', 10);
    
    const users = [
      {
        email: 'admin@indra.com',
        name: 'Admin User',
        role: 'admin',
        phone: '+91-9876543210',
        employee_id: 'EMP001',
        department: 'Administration'
      },
      {
        email: 'manager@indra.com',
        name: 'Manager User',
        role: 'manager',
        phone: '+91-9876543211',
        employee_id: 'EMP002',
        department: 'Operations'
      },
      {
        email: 'worker1@indra.com',
        name: 'John Worker',
        role: 'worker',
        phone: '+91-9876543212',
        employee_id: 'EMP003',
        department: 'Maintenance'
      },
      {
        email: 'worker2@indra.com',
        name: 'Sarah Technician',
        role: 'worker',
        phone: '+91-9876543213',
        employee_id: 'EMP004',
        department: 'Maintenance'
      },
    ];

    const userIds = [];
    for (const user of users) {
      const result = await pool.query(
        `INSERT INTO users (email, password_hash, name, role, phone_number, employee_id, department, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
         ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
         RETURNING user_id`,
        [user.email, password, user.name, user.role, user.phone, user.employee_id, user.department]
      );
      userIds.push({ ...user, user_id: result.rows[0].user_id });
      console.log(`  ✓ Created user: ${user.email} (password: password123)`);
    }

    // 2. Seed Workers
    console.log('\n👷 Creating workers...');
    const workerUsers = userIds.filter(u => u.role === 'worker');
    const workerIds = [];

    for (const workerUser of workerUsers) {
      const result = await pool.query(
        `INSERT INTO workers (user_id, created_at, updated_at)
         VALUES ($1, NOW(), NOW())
         ON CONFLICT DO NOTHING
         RETURNING worker_id`,
        [workerUser.user_id]
      );
      if (result.rows.length > 0) {
        workerIds.push(result.rows[0].worker_id);
        console.log(`  ✓ Created worker: ${workerUser.name}`);
      }
    }

    // 3. Seed Assets
    console.log('\n🏭 Creating assets...');
    const assets = [
      {
        asset_id: 'TRF-001',
        name: 'Main Transformer 1',
        type: 'Transformer',
        voltage_level: '400kV',
        serial_number: 'TRF-2000-001',
        manufacturer: 'ABB',
        installation_date: '2015-06-15',
        qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('INDRA:ASSET:TRF-001')}`,
        latitude: 20.5937,
        longitude: 78.9629,
        current_status: 'Operational',
        assigned_worker_id: userIds.find(u => u.role === 'worker').user_id
      },
      {
        asset_id: 'GEN-002',
        name: 'Generator Unit 2',
        type: 'Generator',
        voltage_level: '220kV',
        serial_number: 'GEN-5000-002',
        manufacturer: 'Siemens',
        installation_date: '2018-03-20',
        qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('INDRA:ASSET:GEN-002')}`,
        latitude: 20.6000,
        longitude: 78.9800,
        current_status: 'Operational',
        assigned_worker_id: userIds[userIds.length - 1].user_id
      },
      {
        asset_id: 'MTR-003',
        name: 'Motor Pump 3',
        type: 'Motor',
        voltage_level: '11kV',
        serial_number: 'MTR-1500-003',
        manufacturer: 'GE',
        installation_date: '2012-09-10',
        qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('INDRA:ASSET:MTR-003')}`,
        latitude: 20.5800,
        longitude: 78.9500,
        current_status: 'Under Maintenance',
        assigned_worker_id: userIds.find(u => u.role === 'worker').user_id
      },
      {
        asset_id: 'CB-004',
        name: 'Circuit Breaker 4',
        type: 'Circuit Breaker',
        voltage_level: '400kV',
        serial_number: 'CB-HV-400-004',
        manufacturer: 'Schneider',
        installation_date: '2016-11-05',
        qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('INDRA:ASSET:CB-004')}`,
        latitude: 20.5940,
        longitude: 78.9620,
        current_status: 'Operational',
        assigned_worker_id: userIds[userIds.length - 1].user_id
      },
      {
        asset_id: 'TRB-005',
        name: 'Turbine 5',
        type: 'Turbine',
        voltage_level: '132kV',
        serial_number: 'TRB-GT-3000-005',
        manufacturer: 'Alstom',
        installation_date: '2010-04-25',
        qr_code_url: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent('INDRA:ASSET:TRB-005')}`,
        latitude: 20.6010,
        longitude: 78.9790,
        current_status: 'Operational',
        assigned_worker_id: userIds.find(u => u.role === 'worker').user_id
      },
    ];

    for (const asset of assets) {
      await pool.query(
        `INSERT INTO assets (
          asset_id, name, type, voltage_level, serial_number, manufacturer,
          installation_date, qr_code_url, latitude, longitude, current_status,
          assigned_worker_id, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
        ON CONFLICT (asset_id) DO UPDATE SET updated_at = NOW()`,
        [
          asset.asset_id, asset.name, asset.type, asset.voltage_level, asset.serial_number,
          asset.manufacturer, asset.installation_date, asset.qr_code_url, asset.latitude,
          asset.longitude, asset.current_status, asset.assigned_worker_id
        ]
      );
      console.log(`  ✓ Created asset: ${asset.asset_id} - ${asset.name}`);
    }

    // 4. Seed Performance Data
    console.log('\n📊 Creating performance data...');
    let perfCount = 0;
    const now = new Date();

    for (const asset of assets) {
      // Generate 10 performance readings per asset
      for (let i = 0; i < 10; i++) {
        const timestamp = new Date(now.getTime() - (i * 3600000)); // Hourly readings
        
        await pool.query(
          `INSERT INTO performance_data (
            asset_id, timestamp, load_value, temperature, vibration_data, 
            voltage, current, frequency, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
          [
            asset.asset_id,
            timestamp,
            (50 + Math.random() * 40).toFixed(1), // Load 50-90%
            (60 + Math.random() * 30).toFixed(1), // Temperature 60-90°C
            (2 + Math.random() * 6).toFixed(2),   // Vibration 2-8 mm/s
            (220 + Math.random() * 20).toFixed(1), // Voltage 220-240V
            (15 + Math.random() * 10).toFixed(1),  // Current 15-25A
            (49.5 + Math.random() * 1).toFixed(2)  // Frequency ~50Hz
          ]
        );
        perfCount++;
      }
    }
    console.log(`  ✓ Created ${perfCount} performance data points`);

    // 5. Seed Maintenance Logs
    console.log('\n🔧 Creating maintenance logs...');
    const maintenanceLogs = [
      {
        asset_id: 'TRF-001',
        performed_by: userIds.find(u => u.role === 'worker').user_id,
        performed_by_name: 'John Worker',
        date: '2024-01-15',
        work_details: 'Routine transformer oil analysis and inspection',
        parts_replaced: JSON.stringify(['Oil filter', 'Gaskets']),
        status: 'Completed'
      },
      {
        asset_id: 'GEN-002',
        performed_by: userIds[userIds.length - 1].user_id,
        performed_by_name: 'Sarah Technician',
        date: '2024-02-10',
        work_details: 'Replaced worn bearings',
        parts_replaced: JSON.stringify(['Ball bearings', 'Lubricant']),
        status: 'Completed'
      },
      {
        asset_id: 'MTR-003',
        performed_by: userIds.find(u => u.role === 'worker').user_id,
        performed_by_name: 'John Worker',
        date: '2024-03-05',
        work_details: 'Emergency repair due to overheating',
        parts_replaced: JSON.stringify(['Cooling fan', 'Temperature sensor']),
        status: 'Completed'
      },
    ];

    for (const log of maintenanceLogs) {
      await pool.query(
        `INSERT INTO maintenance_logs (
          asset_id, performed_by, performed_by_name, date, work_details,
          parts_replaced, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [
          log.asset_id, log.performed_by, log.performed_by_name, log.date,
          log.work_details, log.parts_replaced, log.status
        ]
      );
    }
    console.log(`  ✓ Created ${maintenanceLogs.length} maintenance logs`);

    // 6. Seed Fault History
    console.log('\n⚠️ Creating fault history...');
    const faults = [
      {
        asset_id: 'TRF-001',
        timestamp: '2023-12-10',
        fault_type: 'Overheating',
        severity: 'Medium',
        description: 'Temperature exceeded threshold by 5°C',
        resolved_at: '2023-12-11',
        cleared_by: userIds.find(u => u.role === 'worker').user_id,
        cleared_by_name: 'John Worker',
        actions_taken: 'Improved ventilation and cleaned cooling system'
      },
      {
        asset_id: 'MTR-003',
        timestamp: '2024-03-04',
        fault_type: 'Mechanical Failure',
        severity: 'Critical',
        description: 'Motor stopped unexpectedly due to bearing failure',
        resolved_at: '2024-03-05',
        cleared_by: userIds.find(u => u.role === 'worker').user_id,
        cleared_by_name: 'John Worker',
        actions_taken: 'Emergency bearing replacement completed'
      },
      {
        asset_id: 'GEN-002',
        timestamp: '2024-02-01',
        fault_type: 'Vibration',
        severity: 'Low',
        description: 'Slight increase in vibration levels detected',
        resolved_at: '2024-02-10',
        cleared_by: userIds[userIds.length - 1].user_id,
        cleared_by_name: 'Sarah Technician',
        actions_taken: 'Bearings replaced during scheduled maintenance'
      },
    ];

    for (const fault of faults) {
      await pool.query(
        `INSERT INTO fault_history (
          asset_id, timestamp, fault_type, severity, description,
          resolved_at, cleared_by, cleared_by_name, actions_taken, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
        [
          fault.asset_id, fault.timestamp, fault.fault_type, fault.severity,
          fault.description, fault.resolved_at, fault.cleared_by,
          fault.cleared_by_name, fault.actions_taken
        ]
      );
    }
    console.log(`  ✓ Created ${faults.length} fault records`);

    console.log('\n✅ Database seeding completed successfully!');
    console.log('\n📝 Login Credentials:');
    console.log('  Admin: admin@indra.com / password123');
    console.log('  Manager: manager@indra.com / password123');
    console.log('  Worker 1: worker1@indra.com / password123');
    console.log('  Worker 2: worker2@indra.com / password123\n');

  } catch (error) {
    console.error('❌ Seeding error:', error);
    throw error;
  } finally {
    if (pool && pool.end) {
      await pool.end();
    }
  }
};

// Run seeding
seedDatabase();
