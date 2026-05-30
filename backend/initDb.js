const initSqlJs = require("sql.js");
const path = require("path");
const fs = require("fs");

const dbPath = process.env.DATABASE_URL || "sqlite:../database/memoir.db";
const schemaPath = path.join(__dirname, "..", "database", "schema.sql");

// Extract actual path from DATABASE_URL if it's in sqlite: format
function getActualDbPath(dbUrl) {
  if (dbUrl.startsWith('sqlite:')) {
    return dbUrl.substring(7); // Remove 'sqlite:' prefix
  }
  return dbUrl;
}

let db = null;

async function initializeDb() {
  const SQL = await initSqlJs();
  const actualPath = getActualDbPath(dbPath);

  if (fs.existsSync(actualPath)) {
    const buffer = fs.readFileSync(actualPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Run the existing schema
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, "utf-8");
    db.run(schema);
  }

  // Create the orders table if it doesn't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_no TEXT UNIQUE NOT NULL,
      user_email TEXT NOT NULL,
      user_name TEXT NOT NULL,
      version TEXT NOT NULL,
      answers TEXT, -- JSON string
      voice_url TEXT,
      status TEXT CHECK(status IN ('pending', 'paid', 'generating', 'completed', 'failed')) DEFAULT 'pending',
      pdf_url TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      paid_at TEXT,
      completed_at TEXT,
      error_msg TEXT
    )
  `);

  saveDb();
  console.log("Database initialized with orders table");
  return db;
}

function saveDb() {
  if (!db) return;

  const data = db.export();
  const actualPath = getActualDbPath(dbPath);
  const dir = path.dirname(actualPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(actualPath, Buffer.from(data));
}

async function getDb() {
  if (db) return db;
  return await initializeDb();
}

// Orders CRUD functions
async function createOrder(orderData) {
  const db = await getDb();

  const {
    id, order_no, user_email, user_name, version, answers, voice_url, status,
    pdf_url, created_at, paid_at, completed_at, error_msg
  } = orderData;

  const stmt = db.prepare(`
    INSERT INTO orders (
      id, order_no, user_email, user_name, version, answers, voice_url,
      status, pdf_url, created_at, paid_at, completed_at, error_msg
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run([
    id, order_no, user_email, user_name, version,
    JSON.stringify(answers), voice_url, status,
    pdf_url, created_at, paid_at, completed_at, error_msg
  ]);

  stmt.free();
  saveDb();

  return getOrderById(id);
}

async function getOrderById(id) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE id = ?");
  const order = stmt.get([id]);
  stmt.free();

  if (order) {
    // Parse JSON field
    order.answers = order.answers ? JSON.parse(order.answers) : null;
  }

  return order;
}

async function getOrderByOrderNo(order_no) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE order_no = ?");
  const order = stmt.get([order_no]);
  stmt.free();

  if (order) {
    // Parse JSON field
    order.answers = order.answers ? JSON.parse(order.answers) : null;
  }

  return order;
}

async function getOrdersByUserEmail(user_email) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE user_email = ? ORDER BY created_at DESC");
  const orders = stmt.all([user_email]);
  stmt.free();

  // Parse JSON field for each order
  orders.forEach(order => {
    order.answers = order.answers ? JSON.parse(order.answers) : null;
  });

  return orders;
}

async function updateOrder(id, updateData) {
  const db = await getDb();

  // Prepare fields and values for the update
  const fields = [];
  const values = [];

  for (const [key, value] of Object.entries(updateData)) {
    if (key !== 'id') {
      fields.push(`${key} = ?`);
      // Serialize JSON fields
      if (key === 'answers') {
        values.push(JSON.stringify(value));
      } else {
        values.push(value);
      }
    }
  }

  if (fields.length === 0) return null;

  const sql = `UPDATE orders SET ${fields.join(', ')} WHERE id = ?`;
  values.push(id);

  const stmt = db.prepare(sql);
  stmt.run(values);
  stmt.free();
  saveDb();

  return getOrderById(id);
}

async function deleteOrder(id) {
  const db = await getDb();
  const stmt = db.prepare("DELETE FROM orders WHERE id = ?");
  const result = stmt.run([id]);
  stmt.free();
  saveDb();

  return result;
}

async function getAllOrders(limit = null, offset = 0) {
  const db = await getDb();
  let sql = "SELECT * FROM orders ORDER BY created_at DESC";

  if (limit !== null) {
    sql += ` LIMIT ? OFFSET ?`;
    const stmt = db.prepare(sql);
    const orders = stmt.all([limit, offset]);
    stmt.free();

    // Parse JSON field for each order
    orders.forEach(order => {
      order.answers = order.answers ? JSON.parse(order.answers) : null;
    });

    return orders;
  } else {
    const stmt = db.prepare(sql);
    const orders = stmt.all([]);
    stmt.free();

    // Parse JSON field for each order
    orders.forEach(order => {
      order.answers = order.answers ? JSON.parse(order.answers) : null;
    });

    return orders;
  }
}

module.exports = {
  getDb,
  initializeDb,
  saveDb,
  createOrder,
  getOrderById,
  getOrderByOrderNo,
  getOrdersByUserEmail,
  updateOrder,
  deleteOrder,
  getAllOrders
};