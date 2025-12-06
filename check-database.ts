// Check and initialize database for Urja Sarthi
import 'dotenv/config';
import { initDatabase, pool } from './database';

async function checkDatabase() {
  try {
    console.log('🔍 Checking database connection...\n');
    
    // Test connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
    console.log(`📅 Server time: ${result.rows[0].now}\n`);
    
    // Initialize schema
    console.log('🔄 Initializing database schema...\n');
    await initDatabase();
    
    console.log('\n✅ Database is ready!\n');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Database check failed:', error.message);
    console.error('\n💡 Make sure PostgreSQL is running and credentials are correct in .env file\n');
    process.exit(1);
  }
}

checkDatabase();
