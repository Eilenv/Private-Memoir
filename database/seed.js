/**
 * Database Seed Script for DEMO_MODE
 * Inserts sample data for demonstration purposes
 */

const fs = require('fs');
const path = require('path');
const CryptoJS = require('crypto-js');

const initSqlJs = require('sql.js');
const { v4: uuidv4 } = require('uuid');

// Demo user password (demo123) hashed with bcrypt
const DEMO_USER_PASSWORD_HASH = '$2b$10$/example-bcrypt-hash-for-demo123-placeholder';

// Admin password (demo123) - matches ADMIN_PASSWORD_HASH in docker config
const ADMIN_PASSWORD_HASH = 'demo123';

// Sample memoir data
const DEMO_MEMOIRS = [
    {
        id: uuidv4(),
        user_id: 'demo-user-001',
        title: '我的童年记忆',
        content: '童年是人生中最美好的时光。我记得夏天的傍晚，和小伙伴们在巷子里追逐打闹，蝉鸣声此起彼伏。妈妈在阳台上喊我们回家吃饭，空气中飘来红烧肉的香味...\n\n那些_simple_时光仿佛就在昨天，虽然已经过去了很多年，但每当我回想起那些画面，心中依然充满温暖和快乐。',
        mood: 'happy',
        tags: '童年,家庭,夏天',
        created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
        id: uuidv4(),
        user_id: 'demo-user-001',
        title: '第一次离家',
        content: '那是我第一次离开家乡去外地读书。火车站台上，父母的身影越来越小，直到看不见。我握紧手中的行李，心中既有对未来的期待，也有一丝不舍和忐忑。\n\n火车缓缓启动，我透过窗户向父母挥手告别。那一刻，我意识到自己已经长大，要开始独立面对生活的挑战了。',
        mood: 'nostalgic',
        tags: '成长,离别,大学',
        created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 10).toISOString()
    },
    {
        id: uuidv4(),
        user_id: 'demo-user-001',
        title: '工作后的第一个月',
        content: '踏入职场的第一个月，充满了新鲜感和紧张。每天学习新知识，认识新同事，适应新的工作节奏。虽然有时会感到疲惫，但看到自己一点点进步，内心充满成就感。\n\n感谢公司给予的机会，让我能够在这里成长。未来的路还很长，我会继续努力，不断突破自己。',
        mood: 'excited',
        tags: '工作,职场,成长',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
        updated_at: new Date(Date.now() - 86400000 * 2).toISOString()
    }
];

// Sample orders
const DEMO_ORDERS = [
    {
        id: uuidv4(),
        order_no: 'ORD17150000000001',
        user_email: 'demo@example.com',
        user_name: '张三',
        version: 'basic',
        answers: JSON.stringify({
            name: '张三',
            birthYear: 1990,
            keyMemories: ['童年时光', '第一次离家', '工作经历'],
            specialRequests: '希望 Includes family photos'
        }),
        voice_url: '/uploads/voice/demo-voice.webm',
        status: 'completed',
        pdf_url: '/downloads/memoir-ORD17150000000001.pdf',
        created_at: new Date(Date.now() - 86400000 * 20).toISOString(),
        paid_at: new Date(Date.now() - 86400000 * 19).toISOString(),
        completed_at: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
        id: uuidv4(),
        order_no: 'ORD17150000000002',
        user_email: 'demo2@example.com',
        user_name: '李四',
        version: 'standard',
        answers: JSON.stringify({
            name: '李四',
            birthYear: 1985,
            keyMemories: ['学生时代', '恋爱故事', '工作生涯'],
            specialRequests: '希望排版精美'
        }),
        voice_url: '/uploads/voice/demo-voice2.webm',
        status: 'completed',
        pdf_url: '/downloads/memoir-ORD17150000000002.pdf',
        created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
        paid_at: new Date(Date.now() - 86400000 * 14).toISOString(),
        completed_at: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
        id: uuidv4(),
        order_no: 'ORD17150000000003',
        user_email: 'demo3@example.com',
        user_name: '王五',
        version: 'premium',
        answers: JSON.stringify({
            name: '王五',
            birthYear: 1980,
            keyMemories: ['创业经历', '家庭生活', '旅行见闻'],
            specialRequests: '希望添加彩页'
        }),
        voice_url: '/uploads/voice/demo-voice3.webm',
        status: 'completed',
        pdf_url: '/downloads/memoir-ORD17150000000003.pdf',
        created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
        paid_at: new Date(Date.now() - 86400000 * 9).toISOString(),
        completed_at: new Date(Date.now() - 86400000 * 2).toISOString()
    }
];

/**
 * Initialize the database with demo data
 */
async function initDemoDatabase() {
    console.log('[Seed] Initializing demo database...');

    const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'memoir.db');
    const schemaPath = path.join(__dirname, 'schema.sql');

    // Read schema
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Initialize Sql.js
    const SQL = await initSqlJs();

    // Load existing database or create new one
    let db;
    if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
        console.log('[Seed] Loaded existing database');
    } else {
        db = new SQL.Database();
        db.run(schema);
        console.log('[Seed] Created new database');
    }

    // Check if data already exists
    const existingUsers = db.exec("SELECT COUNT(*) AS count FROM users")[0]?.values[0][0] || 0;
    if (existingUsers > 0) {
        console.log('[Seed] Database already contains data, skipping seeding');
        return db;
    }

    // Create demo user
    const userId = uuidv4();
    db.run(`
        INSERT INTO users (id, username, email, password_hash, created_at)
        VALUES (?, 'demo_user', 'demo@example.com', ?, datetime('now'))
    `, [userId, DEMO_USER_PASSWORD_HASH]);

    // Insert demo memoirs
    DEMO_MEMOIRS.forEach(memoir => {
        db.run(`
            INSERT INTO memoirs (id, user_id, title, content, mood, tags, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            memoir.id,
            memoir.user_id,
            memoir.title,
            memoir.content,
            memoir.mood,
            memoir.tags,
            memoir.created_at,
            memoir.updated_at
        ]);
    });

    // Insert demo orders
    DEMO_ORDERS.forEach(order => {
        db.run(`
            INSERT INTO orders (id, order_no, user_email, user_name, version, answers, voice_url,
                status, pdf_url, created_at, paid_at, completed_at, error_msg)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            order.id,
            order.order_no,
            order.user_email,
            order.user_name,
            order.version,
            order.answers,
            order.voice_url,
            order.status,
            order.pdf_url,
            order.created_at,
            order.paid_at,
            order.completed_at,
            order.error_msg || null
        ]);
    });

    // Save database
    const data = db.export();
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dbPath, Buffer.from(data));

    console.log('[Seed] Database seeded successfully!');
    console.log(`[Seed] Inserted ${DEMO_MEMOIRS.length} memoirs`);
    console.log(`[Seed] Inserted ${DEMO_ORDERS.length} orders`);

    return db;
}

/**
 * Clear all demo data from database
 */
async function clearDemoData() {
    console.log('[Seed] Clearing demo data...');

    const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'memoir.db');

    if (!fs.existsSync(dbPath)) {
        console.log('[Seed] Database does not exist');
        return;
    }

    const SQL = await initSqlJs();
    const buffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(buffer);

    // Clear all tables
    db.run('DELETE FROM orders');
    db.run('DELETE FROM memoirs');
    db.run('DELETE FROM users');
    db.run('DELETE FROM attachments');

    // Save database
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));

    console.log('[Seed] Demo data cleared!');
}

// Export functions for use in demo-mode
module.exports = {
    initDemoDatabase,
    clearDemoData,
    DEMO_MEMOIRS,
    DEMO_ORDERS
};

// Run if executed directly
if (require.main === module) {
    initDemoDatabase()
        .then(() => process.exit(0))
        .catch(err => {
            console.error('[Seed] Error:', err.message);
            process.exit(1);
        });
}
