// Seed users for Urja Sarthi authentication system
require('dotenv').config();
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

// PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'urja_sarthi_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const users = [
  {
    email: 'admin@urjasarthi.com',
    password: 'admin123',
    name: 'Admin User',
    role: 'admin',
    phone_number: '+91-9876543210',
    employee_id: 'EMP-ADMIN-001',
    department: 'Administration'
  },
  {
    email: 'om@urjasarthi.com',
    password: 'om123456',
    name: 'Om Sharma',
    role: 'worker',
    phone_number: '+91-9876543211',
    employee_id: 'EMP-WORK-001',
    department: 'Field Operations'
  },
  {
    email: 'rohit@urjasarthi.com',
    password: 'rohit123',
    name: 'Rohit Sharma',
    role: 'worker',
    phone_number: '+91-9876543212',
    employee_id: 'EMP-WORK-002',
    department: 'Field Operations'
  }
];

async function seedUsers() {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Starting user seeding...\n');

    for (const userData of users) {
      // Check if user already exists
      const existingUser = await client.query(
        'SELECT user_id, email FROM users WHERE email = $1',
        [userData.email]
      );

      if (existingUser.rows.length > 0) {
        console.log(`⚠️  User ${userData.email} already exists. Skipping...`);
        continue;
      }

      // Hash password
      const saltRounds = 10;
      const password_hash = await bcrypt.hash(userData.password, saltRounds);

      // Insert user
      const result = await client.query(
        `INSERT INTO users (email, password_hash, name, role, phone_number, employee_id, department, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
         RETURNING user_id, email, name, role`,
        [
          userData.email,
          password_hash,
          userData.name,
          userData.role,
          userData.phone_number,
          userData.employee_id,
          userData.department
        ]
      );

      const user = result.rows[0];

      // If worker, create worker record
      if (userData.role === 'worker') {
        await client.query(
          `INSERT INTO workers (user_id, created_at, updated_at)
           VALUES ($1, NOW(), NOW())`,
          [user.user_id]
        );
        console.log(`✅ Created worker: ${user.name} (${user.email}) - Role: ${user.role}`);
      } else {
        console.log(`✅ Created user: ${user.name} (${user.email}) - Role: ${user.role}`);
      }
    }

    console.log('\n🎉 User seeding completed successfully!\n');
    console.log('📋 Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    users.forEach(user => {
      console.log(`\n👤 ${user.name} (${user.role.toUpperCase()})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Password: ${user.password}`);
      console.log(`   Department: ${user.department}`);
    });
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  } catch (error) {
    console.error('❌ Error seeding users:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run seeding
seedUsers()
  .then(() => {
    console.log('✅ Seeding process completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding process failed:', error);
    process.exit(1);
  });
