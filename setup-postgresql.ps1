# INDRA PostgreSQL Quick Start Script
# Run this after installing PostgreSQL

Write-Host "🚀 INDRA PostgreSQL Backend Setup" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL is installed
Write-Host "📋 Checking PostgreSQL installation..." -ForegroundColor Yellow
$pgVersion = & psql --version 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ PostgreSQL installed: $pgVersion" -ForegroundColor Green
} else {
    Write-Host "❌ PostgreSQL not found. Please install PostgreSQL first." -ForegroundColor Red
    Write-Host "   Download from: https://www.postgresql.org/download/" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Check if .env exists
Write-Host "📋 Checking configuration..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "✅ .env file found" -ForegroundColor Green
    
    # Read .env and check for placeholder values
    $envContent = Get-Content ".env" -Raw
    if ($envContent -match "your_password_here" -or $envContent -match "your_super_secret") {
        Write-Host "⚠️  WARNING: .env contains placeholder values" -ForegroundColor Yellow
        Write-Host "   Please update DB_PASSWORD and JWT_SECRET in .env file" -ForegroundColor Yellow
        Write-Host ""
        $continue = Read-Host "Continue anyway? (y/n)"
        if ($continue -ne "y") {
            exit 1
        }
    }
} else {
    Write-Host "❌ .env file not found. Creating from .env.example..." -ForegroundColor Red
    Copy-Item ".env.example" ".env"
    Write-Host "⚠️  Please edit .env file with your PostgreSQL credentials" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Check Node.js dependencies
Write-Host "📋 Checking dependencies..." -ForegroundColor Yellow
if (Test-Path "node_modules/pg") {
    Write-Host "✅ Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "⚠️  Installing dependencies..." -ForegroundColor Yellow
    npm install --legacy-peer-deps
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Dependencies installed successfully" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# Ask if user wants to create database
Write-Host "📦 Database Setup" -ForegroundColor Cyan
Write-Host "─────────────────" -ForegroundColor Cyan
$createDb = Read-Host "Do you want to create the database? (y/n)"

if ($createDb -eq "y") {
    # Load DB name from .env
    $dbName = "indra_app"
    if (Test-Path ".env") {
        $envContent = Get-Content ".env"
        $dbNameLine = $envContent | Where-Object { $_ -match "^DB_NAME=" }
        if ($dbNameLine) {
            $dbName = ($dbNameLine -split "=")[1]
        }
    }
    
    Write-Host "Creating database: $dbName" -ForegroundColor Yellow
    Write-Host "You may be prompted for PostgreSQL password..." -ForegroundColor Gray
    
    # Create database using psql
    $createDbQuery = "CREATE DATABASE $dbName;"
    $checkDbQuery = "SELECT 1 FROM pg_database WHERE datname='$dbName';"
    
    # Check if database exists
    $dbExists = & psql -U postgres -t -c $checkDbQuery 2>&1
    
    if ($dbExists -match "1") {
        Write-Host "✅ Database '$dbName' already exists" -ForegroundColor Green
    } else {
        & psql -U postgres -c $createDbQuery 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Database '$dbName' created successfully" -ForegroundColor Green
        } else {
            Write-Host "❌ Failed to create database" -ForegroundColor Red
            Write-Host "   Try manually: psql -U postgres -c ""CREATE DATABASE $dbName;""" -ForegroundColor Yellow
        }
    }
}

Write-Host ""

# Initialize database schema
Write-Host "📊 Initializing database schema..." -ForegroundColor Yellow
node -e "require('./database').initDatabase().then(() => { console.log('✅ Schema initialized'); process.exit(0); }).catch(err => { console.error('❌ Schema initialization failed:', err.message); process.exit(1); })"

if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Schema initialization failed. Check database connection in .env" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Ask if user wants to seed data
$seedData = Read-Host "Do you want to seed sample data? (y/n)"

if ($seedData -eq "y") {
    Write-Host "🌱 Seeding database..." -ForegroundColor Yellow
    node seedPostgreSQL.js
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Database seeded successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "📝 Sample Login Credentials:" -ForegroundColor Cyan
        Write-Host "   Admin:    admin@indra.com / password123" -ForegroundColor White
        Write-Host "   Manager:  manager@indra.com / password123" -ForegroundColor White
        Write-Host "   Worker 1: worker1@indra.com / password123" -ForegroundColor White
        Write-Host "   Worker 2: worker2@indra.com / password123" -ForegroundColor White
    } else {
        Write-Host "❌ Seeding failed" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "🎉 Setup Complete!" -ForegroundColor Green
Write-Host "═════════════════" -ForegroundColor Green
Write-Host ""
Write-Host "Start the server:" -ForegroundColor Cyan
Write-Host "  node server.js" -ForegroundColor White
Write-Host ""
Write-Host "Or run in background:" -ForegroundColor Cyan
Write-Host "  Start-Process node -ArgumentList 'server.js' -WindowStyle Hidden" -ForegroundColor White
Write-Host ""
Write-Host "View setup guide:" -ForegroundColor Cyan
Write-Host "  code POSTGRESQL_SETUP.md" -ForegroundColor White
Write-Host ""
Write-Host "Test API:" -ForegroundColor Cyan
Write-Host "  curl http://localhost:3000/api/assets" -ForegroundColor White
Write-Host ""
