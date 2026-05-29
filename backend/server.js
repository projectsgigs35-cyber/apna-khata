// ============================================================
//  ANA KHATA — Backend Server
//  File: backend/server.js
//  Tech: Node.js + Express + SQLite
// ============================================================

const express = require('express');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
const PORT = 5000;
const SECRET = 'ana-khata-secret-2024'; // Change this in production!

app.use(cors());
app.use(express.json());

// ============================================================
// DATABASE SETUP
// ============================================================
const db = new Database('./ana_khata.db');

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Create all tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    username   TEXT UNIQUE NOT NULL,
    password   TEXT NOT NULL,
    shop_name  TEXT DEFAULT 'My Shop',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sales (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    amount      REAL NOT NULL,
    customer    TEXT,
    note        TEXT,
    inventory_id INTEGER,
    quantity    REAL DEFAULT 1,
    user_id     INTEGER,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (inventory_id) REFERENCES inventory(id)
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    amount      REAL NOT NULL,
    category    TEXT DEFAULT 'General',
    note        TEXT,
    user_id     INTEGER,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    quantity   REAL DEFAULT 0,
    unit       TEXT DEFAULT 'pcs',
    low_alert  REAL DEFAULT 5,
    price      REAL DEFAULT 0,
    category   TEXT,
    user_id    INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS ledger (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL,   -- 'receivable' or 'payable'
    person     TEXT NOT NULL,
    amount     REAL NOT NULL,
    note       TEXT,
    due_date   TEXT,
    status     TEXT DEFAULT 'pending',   -- 'pending' or 'paid'
    user_id    INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

// ============================================================
// AUTH MIDDLEWARE
// ============================================================
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'No token' });
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, SECRET);
    req.userId = decoded.id;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

// ============================================================
// AUTH ROUTES
// ============================================================

// Register
app.post('/api/auth/register', (req, res) => {
  const { username, password, shopName } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'Fill all fields' });

  const hash = bcrypt.hashSync(password, 10);
  try {
    const stmt = db.prepare('INSERT INTO users (username, password, shop_name) VALUES (?, ?, ?)');
    const result = stmt.run(username, hash, shopName || 'My Shop');
    const token = jwt.sign({ id: result.lastInsertRowid }, SECRET, { expiresIn: '30d' });
    res.json({ token, shopName: shopName || 'My Shop' });
  } catch (e) {
    res.status(400).json({ message: 'Username already taken' });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '30d' });
  res.json({ token, shopName: user.shop_name });
});

// ============================================================
// DASHBOARD ROUTE
// ============================================================
app.get('/api/dashboard', auth, (req, res) => {
  const uid = req.userId;
  const today = new Date().toISOString().slice(0, 10);

  const todaySales     = db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM sales    WHERE user_id=? AND date(created_at)=?").get(uid, today).v;
  const todayExpenses  = db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE user_id=? AND date(created_at)=?").get(uid, today).v;
  const todayTx        = db.prepare("SELECT COUNT(*) as v FROM sales WHERE user_id=? AND date(created_at)=?").get(uid, today).v;
  const totalReceivable= db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM ledger WHERE user_id=? AND type='receivable' AND status='pending'").get(uid).v;
  const totalPayable   = db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM ledger WHERE user_id=? AND type='payable'    AND status='pending'").get(uid).v;
  const outOfStock     = db.prepare("SELECT COUNT(*) as v FROM inventory WHERE user_id=? AND quantity=0").get(uid).v;
  const lowStockQ      = db.prepare("SELECT COUNT(*) as v FROM inventory WHERE user_id=? AND quantity>0 AND quantity<=low_alert").get(uid).v;
  const recentSales    = db.prepare("SELECT s.*, COALESCE(s.description, i.name || ' (x' || s.quantity || ')') as description FROM sales s LEFT JOIN inventory i ON s.inventory_id = i.id WHERE s.user_id=? ORDER BY s.created_at DESC LIMIT 5").all(uid);

  res.json({
    todaySales,
    todayExpenses,
    todayProfit: todaySales - todayExpenses,
    todayTx,
    totalReceivable,
    totalPayable,
    outOfStock,
    lowStock: lowStockQ,
    recentSales,
  });
});

// ============================================================
// SALES ROUTES
// ============================================================
app.get('/api/sales', auth, (req, res) => {
  try {
    const uid = req.userId;
    const { filter } = req.query;
    let where = '';
    if (filter === 'today') where = "AND date(s.created_at) = date('now')";
    else if (filter === 'week')  where = "AND s.created_at >= datetime('now', '-7 days')";
    else if (filter === 'month') where = "AND s.created_at >= datetime('now', '-30 days')";
    console.log('GET /api/sales', { uid, filter, where });
    const rows = db.prepare(`SELECT s.*, COALESCE(s.description, i.name || ' (x' || s.quantity || ')') as description FROM sales s LEFT JOIN inventory i ON s.inventory_id = i.id WHERE s.user_id=? ${where} ORDER BY s.created_at DESC`).all(uid);
    console.log('Sales found:', rows.length);
    res.json(rows);
  } catch (error) {
    console.error('Error loading sales:', error);
    res.status(500).json({ error: 'Failed to load sales: ' + error.message });
  }
});

app.post('/api/sales', auth, (req, res) => {
  try {
    const { inventory_id, quantity, customer, note } = req.body;
    console.log('POST /api/sales', { inventory_id, quantity, customer, note, user_id: req.userId });
    
    if (!inventory_id || !quantity) {
      console.warn('Missing required fields: inventory_id or quantity');
      return res.status(400).json({ error: 'Inventory item and quantity required' });
    }

    const qty = Number(quantity);
    if (qty <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' });
    }

    // Get item price and name
    const item = db.prepare('SELECT name, price, quantity as stock FROM inventory WHERE id=? AND user_id=?').get(inventory_id, req.userId);
    if (!item) {
      console.warn('Item not found:', inventory_id);
      return res.status(404).json({ error: 'Inventory item not found' });
    }
    if (item.stock < qty) {
      console.warn('Insufficient stock for item:', inventory_id, 'needs:', qty, 'has:', item.stock);
      return res.status(400).json({ error: 'Insufficient stock' });
    }

    const amount = item.price * qty;

    // Insert sale
    const stmt = db.prepare('INSERT INTO sales (description, amount, customer, note, user_id, inventory_id, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const result = stmt.run(item.name + ' (x' + qty + ')', amount, customer || null, note || null, req.userId, inventory_id, qty);

    // Deduct from inventory
    db.prepare('UPDATE inventory SET quantity = quantity - ? WHERE id=? AND user_id=?').run(qty, inventory_id, req.userId);

    console.log('Sale created successfully:', { sale_id: result.lastInsertRowid, amount, qty });
    res.json({ success: true, sale_id: result.lastInsertRowid });
  } catch (error) {
    console.error('Error creating sale:', error);
    res.status(500).json({ error: 'Failed to create sale: ' + error.message });
  }
});

app.delete('/api/sales/:id', auth, (req, res) => {
  db.prepare('DELETE FROM sales WHERE id=? AND user_id=?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ============================================================
// EXPENSES ROUTES
// ============================================================
app.get('/api/expenses', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM expenses WHERE user_id=? ORDER BY created_at DESC').all(req.userId);
  res.json(rows);
});

app.post('/api/expenses', auth, (req, res) => {
  const { description, amount, category, note } = req.body;
  db.prepare('INSERT INTO expenses (description, amount, category, note, user_id) VALUES (?, ?, ?, ?, ?)').run(description, amount, category || 'General', note || null, req.userId);
  res.json({ success: true });
});

app.delete('/api/expenses/:id', auth, (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id=? AND user_id=?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ============================================================
// INVENTORY ROUTES
// ============================================================
app.get('/api/inventory', auth, (req, res) => {
  try {
    console.log('GET /api/inventory for user:', req.userId);
    const rows = db.prepare('SELECT * FROM inventory WHERE user_id=? ORDER BY quantity ASC, name ASC').all(req.userId);
    console.log('Inventory items found:', rows.length);
    res.json(rows);
  } catch (error) {
    console.error('Error loading inventory:', error);
    res.status(500).json({ error: 'Failed to load inventory: ' + error.message });
  }
});

app.post('/api/inventory', auth, (req, res) => {
  const { name, quantity, unit, low_alert, price, category } = req.body;
  db.prepare('INSERT INTO inventory (name, quantity, unit, low_alert, price, category, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(name, quantity || 0, unit || 'pcs', low_alert || 5, price || 0, category || null, req.userId);
  res.json({ success: true });
});

app.put('/api/inventory/:id', auth, (req, res) => {
  const { quantity } = req.body;
  db.prepare('UPDATE inventory SET quantity=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?').run(quantity, req.params.id, req.userId);
  res.json({ success: true });
});

app.delete('/api/inventory/:id', auth, (req, res) => {
  db.prepare('DELETE FROM inventory WHERE id=? AND user_id=?').run(req.params.id, req.userId);
  res.json({ success: true });
});

// ============================================================
// LEDGER (KHATA) ROUTES
// ============================================================
app.get('/api/ledger', auth, (req, res) => {
  const { type } = req.query;
  const rows = db.prepare('SELECT * FROM ledger WHERE user_id=? AND type=? ORDER BY created_at DESC').all(req.userId, type);
  res.json(rows);
});

app.post('/api/ledger', auth, (req, res) => {
  const { type, person, amount, note, due_date } = req.body;
  db.prepare('INSERT INTO ledger (type, person, amount, note, due_date, user_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(type, person, amount, note || null, due_date || null, req.userId);
  res.json({ success: true });
});

app.put('/api/ledger/:id', auth, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE ledger SET status=? WHERE id=? AND user_id=?').run(status, req.params.id, req.userId);
  res.json({ success: true });
});

// ============================================================
// REPORTS ROUTE
// ============================================================
app.get('/api/reports', auth, (req, res) => {
  const uid = req.userId;
  const { period } = req.query;

  let dateFilter = '';
  if (period === 'today') dateFilter = "AND date(created_at) = date('now')";
  else if (period === 'week')  dateFilter = "AND created_at >= datetime('now', '-7 days')";
  else if (period === 'month') dateFilter = "AND created_at >= datetime('now', '-30 days')";
  else if (period === 'year')  dateFilter = "AND created_at >= datetime('now', '-365 days')";

  const totalSales    = db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM sales    WHERE user_id=? ${dateFilter}`).get(uid).v;
  const totalExpenses = db.prepare(`SELECT COALESCE(SUM(amount),0) as v FROM expenses WHERE user_id=? ${dateFilter}`).get(uid).v;

  const totalReceivable = db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM ledger WHERE user_id=? AND type='receivable' AND status='pending'").get(uid).v;
  const totalPayable    = db.prepare("SELECT COALESCE(SUM(amount),0) as v FROM ledger WHERE user_id=? AND type='payable'    AND status='pending'").get(uid).v;

  const totalItems       = db.prepare("SELECT COUNT(*) as v FROM inventory WHERE user_id=?").get(uid).v;
  const outOfStock       = db.prepare("SELECT COUNT(*) as v FROM inventory WHERE user_id=? AND quantity=0").get(uid).v;
  const lowStock         = db.prepare("SELECT COUNT(*) as v FROM inventory WHERE user_id=? AND quantity>0 AND quantity<=low_alert").get(uid).v;
  const inventoryValue   = db.prepare("SELECT COALESCE(SUM(quantity*price),0) as v FROM inventory WHERE user_id=?").get(uid).v;

  const topSales = db.prepare(`SELECT description, SUM(amount) as total FROM sales WHERE user_id=? ${dateFilter} GROUP BY description ORDER BY total DESC LIMIT 5`).all(uid);

  const expRows = db.prepare(`SELECT category, SUM(amount) as total FROM expenses WHERE user_id=? ${dateFilter} GROUP BY category`).all(uid);
  const expenseByCategory = {};
  expRows.forEach(r => { expenseByCategory[r.category] = r.total; });

  res.json({
    totalSales,
    totalExpenses,
    netProfit: totalSales - totalExpenses,
    totalReceivable,
    totalPayable,
    totalItems,
    outOfStock,
    lowStock,
    inventoryValue,
    topSales,
    expenseByCategory,
  });
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Ana Khata backend running at http://0.0.0.0:${PORT}`);
  console.log(`📱 Make sure your phone is on the same WiFi as this computer`);
  console.log(`🔑 Use your computer's local IP in App.js (run: hostname -I)\n`);
});
