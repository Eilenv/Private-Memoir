const initSqlJs = require("sql.js");
const path = require("path");
const fs = require("fs");

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, "..", "database", "memoir.db");
const schemaPath = path.join(__dirname, "..", "database", "schema.sql");
const schema = fs.readFileSync(schemaPath, "utf-8");

let db = null;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA journal_mode=WAL;");
  db.run(schema);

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
  console.log("Database ready");
  return db;
}

function saveDb() {
  if (!db) return;
  const data = db.export();
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dbPath, Buffer.from(data));
}

// ── Helpers ────────────────────────────────────────────

/** Parse answers JSON if present. Mutates the order object. */
function parseAnswers(order) {
  if (order && order.answers) {
    try { order.answers = JSON.parse(order.answers); } catch { /* keep raw */ }
  }
  return order;
}

/** Collect all rows from a prepared statement using step/getAsObject. */
function allRows(stmt) {
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/** getAsObject() returns an all-undefined object on no match → treat order_no missing as no-result. */
function normalizeOne(obj) {
  if (!obj || obj.order_no === undefined) return null;
  return parseAnswers(obj);
}

function normalizeMany(rows) {
  return rows.map(parseAnswers);
}

// ── Orders CRUD ───────────────────────────────────────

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
    JSON.stringify(answers ?? null), voice_url ?? null, status,
    pdf_url ?? null, created_at ?? null, paid_at ?? null, completed_at ?? null, error_msg ?? null
  ]);
  stmt.free();
  saveDb();

  return getOrderById(id);
}

async function getOrderById(id) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE id = ?");
  const obj = stmt.getAsObject([id]);
  stmt.free();
  return normalizeOne(obj);
}

async function getOrderByOrderNo(order_no) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE order_no = ?");
  const obj = stmt.getAsObject([order_no]);
  stmt.free();
  return normalizeOne(obj);
}

async function getOrdersByUserEmail(user_email) {
  const db = await getDb();
  const stmt = db.prepare("SELECT * FROM orders WHERE user_email = ? ORDER BY created_at DESC");
  stmt.bind([user_email]);
  return normalizeMany(allRows(stmt));
}

async function updateOrder(id, updateData) {
  const db = await getDb();

  const fields = [];
  const values = [];

  for (const [key, value] of Object.entries(updateData)) {
    if (key !== 'id') {
      fields.push(`${key} = ?`);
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

async function updateOrderStatus(orderNo, status) {
  const db = await getDb();
  const stmt = db.prepare("UPDATE orders SET status = ? WHERE order_no = ?");
  const result = stmt.run([status, orderNo]);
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
    stmt.bind([limit, offset]);
    return normalizeMany(allRows(stmt));
  } else {
    const stmt = db.prepare(sql);
    return normalizeMany(allRows(stmt));
  }
}

async function getOrders(filters = {}) {
  const db = await getDb();

  let sql = "SELECT * FROM orders";
  const params = [];

  const whereConditions = [];
  if (filters.status) {
    whereConditions.push("status = ?");
    params.push(filters.status);
  }

  if (whereConditions.length > 0) {
    sql += " WHERE " + whereConditions.join(" AND ");
  }

  sql += " ORDER BY created_at DESC";

  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  return normalizeMany(allRows(stmt));
}

module.exports = {
  getDb,
  saveDb,
  createOrder,
  getOrderById,
  getOrderByOrderNo,
  getOrdersByUserEmail,
  updateOrder,
  deleteOrder,
  updateOrderStatus,
  getAllOrders,
  getOrders
};
