#!/bin/bash
# =============================================================================
# Docker Startup Script for Private Memoir
# =============================================================================
set -e

echo "=============================================="
echo "Starting Private Memoir Application"
echo "=============================================="

# Set environment variables
export NODE_ENV=${NODE_ENV:-production}
export DEMO_MODE=${DEMO_MODE:-false}

echo "[*] Environment: $NODE_ENV"
echo "[*] Demo Mode: $DEMO_MODE"

# If DEMO_MODE is true, configure demo settings
if [ "$DEMO_MODE" = "true" ]; then
    echo "[*] Configuring DEMO_MODE..."
    export ADMIN_PASSWORD_HASH='demo123'
    export OPENAI_API_KEY='sk-demo-key-for-testing-only'
    export PAYJS_MCH_ID='demo_mch_id_12345'
    export PAYJS_KEY='demo_payjs_key_12345'
    export JWT_SECRET='demo-jwt-secret-2024'

    # Initialize with demo data
    echo "[*] Seeding demo data..."
    cd /app
    node -e "
        const { initDemoDatabase } = require('./backend/demo-seed');
        await initDemoDatabase();
    "
fi

# Ensure storage directories exist with proper permissions
mkdir -p /app/storage/voice /app/storage/downloads
chmod -R 755 /app/storage 2>/dev/null || true

# Initialize database if it doesn't exist
if [ ! -f /app/database/memoir.db ]; then
    echo "[*] Initializing database..."
    cd /app
    node -e "
        const fs = require('fs');
        const path = require('path');
        const schema = fs.readFileSync(path.join(__dirname, 'database', 'schema.sql'), 'utf-8');

        const initSqlJs = require('sql.js');
        await initSqlJs();

        const SQL = await initSqlJs();
        const db = new SQL.Database();
        db.run(schema);

        // Create orders table
        db.run(\`
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                order_no TEXT UNIQUE NOT NULL,
                user_email TEXT NOT NULL,
                user_name TEXT NOT NULL,
                version TEXT NOT NULL,
                answers TEXT,
                voice_url TEXT,
                status TEXT CHECK(status IN ('pending', 'paid', 'generating', 'completed', 'failed')) DEFAULT 'pending',
                pdf_url TEXT,
                created_at TEXT DEFAULT (datetime('now')),
                paid_at TEXT,
                completed_at TEXT,
                error_msg TEXT
            )
        \`);

        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(path.join(__dirname, 'database', 'memoir.db'), buffer);
        console.log('Database initialized');
    "
fi

# Start nginx in daemon mode
echo "[*] Starting nginx..."
nginx

# Start backend server
echo "[*] Starting backend server on port 3001..."
cd /app/backend
exec node server.js
