import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

let _db = null;

export async function getDb() {
  if (_db) return _db;
  _db = process.env.TURSO_DB_URL ? await buildTursoDb() : await buildLocalDb();
  return _db;
}

// ─── LOCAL (node:sqlite) ──────────────────────────────────────────────────────
async function buildLocalDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = process.env.DATA_PATH || path.join(process.cwd(), 'data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const sqlite = new DatabaseSync(path.join(dir, 'june.db'));
  sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');

  const iface = {
    async query(sql, args = [])    { return sqlite.prepare(sql).all(...args); },
    async queryOne(sql, args = []) { return sqlite.prepare(sql).get(...args) ?? null; },
    async run(sql, args = []) {
      const r = sqlite.prepare(sql).run(...args);
      return { lastId: Number(r.lastInsertRowid), changes: r.changes };
    },
    async batch(queries) {
      return queries.map(q => sqlite.prepare(q.sql).all(...(q.args || [])));
    },
    async tx(fn) {
      sqlite.exec('BEGIN');
      try { const r = await fn(iface); sqlite.exec('COMMIT'); return r; }
      catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    },
  };

  await migrate(iface);
  await seed(iface);
  return iface;
}

// ─── TURSO (remote) ───────────────────────────────────────────────────────────
async function buildTursoDb() {
  const { createClient } = await import('@libsql/client');
  const client = createClient({ url: process.env.TURSO_DB_URL, authToken: process.env.TURSO_DB_TOKEN });

  const iface = {
    async query(sql, args = [])    { const r = await client.execute({ sql, args }); return r.rows; },
    async queryOne(sql, args = []) { const r = await client.execute({ sql, args }); return r.rows[0] ?? null; },
    async run(sql, args = [])      { const r = await client.execute({ sql, args }); return { lastId: Number(r.lastInsertRowid), changes: r.rowsAffected }; },
    async batch(queries, mode = 'read') {
      const results = await client.batch(queries.map(q => ({ sql: q.sql, args: q.args || [] })), mode);
      return results.map(r => r.rows);
    },
    async tx(fn) {
      const txn = await client.transaction('write');
      const txIface = {
        async query(sql, args = [])    { const r = await txn.execute({ sql, args }); return r.rows; },
        async queryOne(sql, args = []) { const r = await txn.execute({ sql, args }); return r.rows[0] ?? null; },
        async run(sql, args = [])      { const r = await txn.execute({ sql, args }); return { lastId: Number(r.lastInsertRowid), changes: r.rowsAffected }; },
      };
      try { const r = await fn(txIface); await txn.commit(); return r; }
      catch (e) { await txn.rollback(); throw e; }
    },
  };

  await migrate(iface);
  await seed(iface);
  return iface;
}

// ─── SCHEMA ───────────────────────────────────────────────────────────────────
async function migrate(db) {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      username      TEXT    UNIQUE NOT NULL,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'cashier',
      active        INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS sales (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number   TEXT    NOT NULL DEFAULT '',
      date           TEXT    NOT NULL,
      table_number   TEXT    NOT NULL DEFAULT '',
      customer_name  TEXT    NOT NULL DEFAULT '',
      channel        TEXT    NOT NULL DEFAULT 'dine-in',
      payment_method TEXT    NOT NULL DEFAULT 'cash',
      subtotal       REAL    NOT NULL DEFAULT 0,
      tax_rate       REAL    NOT NULL DEFAULT 0,
      tax_amount     REAL    NOT NULL DEFAULT 0,
      discount       REAL    NOT NULL DEFAULT 0,
      total          REAL    NOT NULL DEFAULT 0,
      notes          TEXT    NOT NULL DEFAULT '',
      user_id        INTEGER,
      created_at     TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS sale_items (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id      INTEGER NOT NULL,
      menu_item_id INTEGER,
      item_name    TEXT    NOT NULL,
      quantity     REAL    NOT NULL DEFAULT 1,
      unit_price   REAL    NOT NULL DEFAULT 0,
      cost_price   REAL    NOT NULL DEFAULT 0,
      total        REAL    NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS expenses (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      category       TEXT    NOT NULL DEFAULT 'variable',
      subcategory    TEXT    NOT NULL DEFAULT '',
      vendor         TEXT    NOT NULL DEFAULT '',
      amount         REAL    NOT NULL DEFAULT 0,
      payment_method TEXT    NOT NULL DEFAULT 'cash',
      notes          TEXT    NOT NULL DEFAULT '',
      date           TEXT    NOT NULL,
      user_id        INTEGER,
      created_at     TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS inventory_items (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      category      TEXT    NOT NULL DEFAULT 'raw',
      unit          TEXT    NOT NULL DEFAULT 'kg',
      cost_per_unit REAL    NOT NULL DEFAULT 0,
      current_stock REAL    NOT NULL DEFAULT 0,
      reorder_level REAL    NOT NULL DEFAULT 0,
      created_at    TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS inventory_movements (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id       INTEGER NOT NULL,
      item_name     TEXT    NOT NULL DEFAULT '',
      type          TEXT    NOT NULL,
      quantity      REAL    NOT NULL,
      cost_per_unit REAL    NOT NULL DEFAULT 0,
      notes         TEXT    NOT NULL DEFAULT '',
      date          TEXT    NOT NULL,
      user_id       INTEGER,
      created_at    TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS menu_items (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      category      TEXT    NOT NULL DEFAULT 'main',
      selling_price REAL    NOT NULL DEFAULT 0,
      active        INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      menu_item_id      INTEGER NOT NULL,
      inventory_item_id INTEGER NOT NULL,
      quantity          REAL    NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS suppliers (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      name                TEXT    NOT NULL,
      contact_person      TEXT    NOT NULL DEFAULT '',
      phone               TEXT    NOT NULL DEFAULT '',
      products_supplied   TEXT    NOT NULL DEFAULT '',
      outstanding_balance REAL    NOT NULL DEFAULT 0,
      notes               TEXT    NOT NULL DEFAULT '',
      created_at          TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS supplier_transactions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      type        TEXT    NOT NULL,
      amount      REAL    NOT NULL DEFAULT 0,
      notes       TEXT    NOT NULL DEFAULT '',
      date        TEXT    NOT NULL,
      user_id     INTEGER,
      created_at  TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS employees (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT    NOT NULL,
      position     TEXT    NOT NULL DEFAULT '',
      salary       REAL    NOT NULL DEFAULT 0,
      joining_date TEXT    NOT NULL DEFAULT '',
      contact      TEXT    NOT NULL DEFAULT '',
      notes        TEXT    NOT NULL DEFAULT '',
      active       INTEGER NOT NULL DEFAULT 1,
      created_at   TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS employee_payments (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      type        TEXT    NOT NULL,
      amount      REAL    NOT NULL DEFAULT 0,
      notes       TEXT    NOT NULL DEFAULT '',
      date        TEXT    NOT NULL,
      user_id     INTEGER,
      created_at  TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS daily_closing (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      date             TEXT    NOT NULL UNIQUE,
      opening_cash     REAL    NOT NULL DEFAULT 0,
      cash_sales       REAL    NOT NULL DEFAULT 0,
      cash_expenses    REAL    NOT NULL DEFAULT 0,
      expected_closing REAL    NOT NULL DEFAULT 0,
      actual_cash      REAL    NOT NULL DEFAULT 0,
      difference       REAL    NOT NULL DEFAULT 0,
      notes            TEXT    NOT NULL DEFAULT '',
      user_id          INTEGER,
      created_at       TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS wastage_log (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      inventory_item_id INTEGER NOT NULL,
      item_name         TEXT    NOT NULL DEFAULT '',
      quantity          REAL    NOT NULL DEFAULT 0,
      reason            TEXT    NOT NULL DEFAULT '',
      date              TEXT    NOT NULL,
      user_id           INTEGER,
      created_at        TEXT    DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )`,
  ];

  for (const sql of tables) await db.run(sql);

  const SCHEMA_VERSION = 1;
  const vRow = await db.queryOne(`SELECT value FROM settings WHERE key='schema_version'`);
  const sv = Number(vRow?.value || 0);

  if (sv < 1) {
    // future alters go here
  }

  if (sv < SCHEMA_VERSION) {
    await db.run(`INSERT OR REPLACE INTO settings (key,value) VALUES ('schema_version','${SCHEMA_VERSION}')`);
  }

  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_sales_date        ON sales(date)',
    'CREATE INDEX IF NOT EXISTS idx_sales_created_at  ON sales(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_sale_items_sale   ON sale_items(sale_id)',
    'CREATE INDEX IF NOT EXISTS idx_expenses_date     ON expenses(date)',
    'CREATE INDEX IF NOT EXISTS idx_inv_mov_item      ON inventory_movements(item_id)',
    'CREATE INDEX IF NOT EXISTS idx_supplier_tx       ON supplier_transactions(supplier_id)',
    'CREATE INDEX IF NOT EXISTS idx_emp_pay_emp       ON employee_payments(employee_id)',
    'CREATE INDEX IF NOT EXISTS idx_recipe_menu       ON recipe_ingredients(menu_item_id)',
    'CREATE INDEX IF NOT EXISTS idx_wastage_date      ON wastage_log(date)',
  ];
  for (const sql of indexes) { try { await db.run(sql); } catch {} }
}

// ─── SEED ─────────────────────────────────────────────────────────────────────
async function seed(db) {
  const { n: uc } = await db.queryOne('SELECT COUNT(*) as n FROM users');
  if (Number(uc) === 0) {
    const users = [
      ['Owner',     'owner',     'owner123',     'owner'],
      ['Manager',   'manager',   'manager123',   'manager'],
      ['Cashier',   'cashier',   'cashier123',   'cashier'],
      ['Accountant','accountant','accountant123','accountant'],
    ];
    for (const [name, username, pass, role] of users) {
      await db.run('INSERT INTO users (name,username,password_hash,role) VALUES (?,?,?,?)',
        [name, username, bcrypt.hashSync(pass, 10), role]);
    }
  }

  const { n: ic } = await db.queryOne('SELECT COUNT(*) as n FROM inventory_items');
  if (Number(ic) === 0) {
    const items = [
      ['Chicken Breast',   'meat',      'kg',  480, 10, 3],
      ['Beef Mince',       'meat',      'kg',  650, 8,  2],
      ['Burger Bun',       'bakery',    'pcs', 15,  50, 20],
      ['Cheddar Cheese',   'dairy',     'kg',  900, 5,  2],
      ['Tomato',           'vegetables','kg',  60,  8,  3],
      ['Lettuce',          'vegetables','kg',  80,  5,  2],
      ['Onion',            'vegetables','kg',  45,  10, 3],
      ['Cooking Oil',      'supplies',  'L',   200, 10, 3],
      ['Burger Sauce',     'sauces',    'kg',  350, 3,  1],
      ['Packaging Box',    'packaging', 'pcs', 20,  100,30],
      ['Takeaway Cup',     'packaging', 'pcs', 8,   200,50],
      ['Rice',             'grains',    'kg',  90,  20, 5],
      ['All-Purpose Flour','grains',    'kg',  70,  15, 5],
      ['Salt',             'spices',    'kg',  30,  5,  1],
      ['Black Pepper',     'spices',    'kg',  600, 2,  0.5],
    ];
    for (const [name, cat, unit, cost, stock, reorder] of items) {
      await db.run(
        'INSERT INTO inventory_items (name,category,unit,cost_per_unit,current_stock,reorder_level) VALUES (?,?,?,?,?,?)',
        [name, cat, unit, cost, stock, reorder]
      );
    }
  }

  const { n: mc } = await db.queryOne('SELECT COUNT(*) as n FROM menu_items');
  if (Number(mc) === 0) {
    const menus = [
      ['Classic Burger',     'burgers',  420],
      ['Double Beef Burger', 'burgers',  580],
      ['Chicken Burger',     'burgers',  390],
      ['Veggie Burger',      'burgers',  320],
      ['Burger Meal',        'combos',   650],
      ['Chicken Rice Bowl',  'rice',     350],
      ['Beef Rice Bowl',     'rice',     420],
      ['Fresh Lemonade',     'drinks',   120],
      ['Cold Coffee',        'drinks',   160],
      ['Mineral Water',      'drinks',   50],
      ['French Fries',       'sides',    150],
      ['Onion Rings',        'sides',    130],
    ];
    for (const [name, cat, price] of menus) {
      await db.run('INSERT INTO menu_items (name,category,selling_price) VALUES (?,?,?)', [name, cat, price]);
    }
  }

  const { n: ec } = await db.queryOne('SELECT COUNT(*) as n FROM employees');
  if (Number(ec) === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const emps = [
      ['Ramesh Thapa',   'Head Chef',     28000],
      ['Sita Sharma',    'Sous Chef',     22000],
      ['Bikash Karki',   'Cashier',       18000],
      ['Anita Rai',      'Waitstaff',     16000],
      ['Suresh Basnet',  'Kitchen Helper',14000],
    ];
    for (const [name, pos, sal] of emps) {
      await db.run('INSERT INTO employees (name,position,salary,joining_date) VALUES (?,?,?,?)',
        [name, pos, sal, today]);
    }
  }

  const { n: sc } = await db.queryOne('SELECT COUNT(*) as n FROM suppliers');
  if (Number(sc) === 0) {
    const sups = [
      ['Nepal Fresh Farms',   'Ram Bahadur',  '9801234567', 'Vegetables, Dairy',  15000],
      ['Kathmandu Meat House','Shyam Prasad', '9841234567', 'Chicken, Beef',       28000],
      ['City Packaging Co.',  'Priya Thapa',  '9851234567', 'Boxes, Cups, Bags',   8000],
      ['Spice Garden Nepal',  'Arjun Gurung', '9861234567', 'Spices, Sauces',      5000],
    ];
    for (const [name, cp, phone, prod, bal] of sups) {
      await db.run('INSERT INTO suppliers (name,contact_person,phone,products_supplied,outstanding_balance) VALUES (?,?,?,?,?)',
        [name, cp, phone, prod, bal]);
    }
  }

  await db.run(`INSERT OR IGNORE INTO settings (key,value) VALUES ('tax_rate','13')`);
  await db.run(`INSERT OR IGNORE INTO settings (key,value) VALUES ('restaurant_name','June Restaurant')`);
  await db.run(`INSERT OR IGNORE INTO settings (key,value) VALUES ('currency','Rs')`);
}
