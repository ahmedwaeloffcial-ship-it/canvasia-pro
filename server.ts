import express from "express";
console.log("Server module loading...");
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use an absolute path for the database to ensure it works correctly on web hosting
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, "canvasia_pro.db");
const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

// Initialize Database
try {
  console.log("Initializing database...");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY, 
      password TEXT, 
      email TEXT, 
      phone TEXT,
      role TEXT DEFAULT 'admin'
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    INSERT OR IGNORE INTO users (username, password, role) VALUES ('Ahmed.Wael', 'Ahmed.Wael', 'admin');
    INSERT OR IGNORE INTO users (username, password, role) VALUES ('Sales.User', 'Sales.User', 'sales');
    INSERT OR IGNORE INTO settings (key, value) VALUES ('logo', '');
    INSERT OR IGNORE INTO settings (key, value) VALUES ('primary_color', '#5a23c4');
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT, 
      name TEXT, 
      phone TEXT, 
      address TEXT, 
      notes TEXT
    );
    CREATE TABLE IF NOT EXISTS products (
      code TEXT PRIMARY KEY, 
      name TEXT, 
      category TEXT, 
      size TEXT,
      price REAL, 
      cost REAL, 
      notes TEXT, 
      image TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, 
      customer_id INTEGER, 
      product_code TEXT, 
      quantity INTEGER, 
      total REAL, 
      status TEXT, 
      payment_method TEXT,
      payment_details TEXT,
      date TEXT, 
      notes TEXT,
      products TEXT,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
    CREATE TABLE IF NOT EXISTS finances (
      id INTEGER PRIMARY KEY AUTOINCREMENT, 
      type TEXT, 
      amount REAL, 
      description TEXT, 
      date TEXT, 
      reference_details TEXT,
      linked_order_id INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date);
    CREATE INDEX IF NOT EXISTS idx_finances_date ON finances(date);
    CREATE INDEX IF NOT EXISTS idx_finances_type ON finances(type);

    INSERT OR IGNORE INTO users (username, password) VALUES ('Canvasia.eg', '01014154413');
  `);
  console.log("Database initialized.");
} catch (error) {
  console.error("Database initialization error:", error);
}

// Migration: Add role to users if it doesn't exist
try {
  db.prepare("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'admin'").run();
} catch (e) {}

// Migration: Add email and phone to users if they don't exist
try {
  db.prepare("ALTER TABLE users ADD COLUMN email TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE users ADD COLUMN phone TEXT").run();
} catch (e) {}

// Migration: Add notes to customers if it doesn't exist
try {
  db.prepare("ALTER TABLE customers ADD COLUMN notes TEXT").run();
} catch (e) {}

// Migration: Add reference_details to finances if it doesn't exist
try {
  db.prepare("ALTER TABLE finances ADD COLUMN reference_details TEXT").run();
} catch (e) {}

// Migration: Add linked_order_id to finances if it doesn't exist
try {
  db.prepare("ALTER TABLE finances ADD COLUMN linked_order_id INTEGER").run();
} catch (e) {}

// Migration: Add name to finances if it doesn't exist
try {
  db.prepare("ALTER TABLE finances ADD COLUMN name TEXT").run();
} catch (e) {}

// Migration: Add products to orders if it doesn't exist
try {
  db.prepare("ALTER TABLE orders ADD COLUMN products TEXT").run();
} catch (e) {}

// Migrate existing single products to the products JSON array
try {
  const existingOrders = db.prepare("SELECT id, product_code, quantity FROM orders WHERE products IS NULL AND product_code IS NOT NULL").all() as any[];
  for (const order of existingOrders) {
    const product = db.prepare("SELECT name, price FROM products WHERE code = ?").get(order.product_code) as any;
    if (product) {
      const productsJson = JSON.stringify([{
        code: order.product_code,
        name: product.name,
        price: product.price,
        quantity: order.quantity
      }]);
      db.prepare("UPDATE orders SET products = ? WHERE id = ?").run(productsJson, order.id);
    }
  }
} catch (e) {
  console.error("Migration error:", e);
}
try {
  db.prepare("ALTER TABLE orders ADD COLUMN payment_details TEXT").run();
} catch (e) {}

// Migration: Add payment_method to orders if it doesn't exist
try {
  db.prepare("ALTER TABLE orders ADD COLUMN payment_method TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE orders ADD COLUMN notes TEXT").run();
} catch (e) {}

// Migration: Add size to products if it doesn't exist
try {
  db.prepare("ALTER TABLE products ADD COLUMN size TEXT").run();
} catch (e) {}

// Migration: Add cost to products if it doesn't exist
try {
  db.prepare("ALTER TABLE products ADD COLUMN cost REAL").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE products ADD COLUMN notes TEXT").run();
} catch (e) {}
try {
  db.prepare("ALTER TABLE products ADD COLUMN image TEXT").run();
} catch (e) {}

// Migration: Add shipping_cost to orders if it doesn't exist
try {
  db.prepare("ALTER TABLE orders ADD COLUMN shipping_cost REAL DEFAULT 0").run();
} catch (e) {}

// Migration: Add shipping_on_company to orders if it doesn't exist
try {
  db.prepare("ALTER TABLE orders ADD COLUMN shipping_on_company INTEGER DEFAULT 0").run();
} catch (e) {}

async function startServer() {
  console.log("Starting server...");
  const app = express();
  // Use process.env.PORT for web hosting (Heroku, Render, etc.), fallback to 3000
  const PORT = parseInt(process.env.PORT || '3000', 10);

  app.use(express.json({ limit: '10mb' }));

  // Auth API
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password) as any;
    if (user) {
      res.json({ success: true, user: { username: user.username, email: user.email, phone: user.phone, role: user.role } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  // Settings API
  app.get("/api/settings", (req, res) => {
    const settings = db.prepare("SELECT * FROM settings").all() as any[];
    const settingsObj = settings.reduce((acc, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(settingsObj);
  });

  app.post("/api/settings", (req, res) => {
    const { key, value } = req.body;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    res.json({ success: true });
  });

  // Export Products
  app.get("/api/products/export", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all();
    res.json(products);
  });

  // Customers API
  app.get("/api/customers", (req, res) => {
    const customers = db.prepare("SELECT * FROM customers ORDER BY id DESC").all();
    res.json(customers);
  });

  app.post("/api/customers", (req, res) => {
    const { name, phone, address, notes } = req.body;
    const result = db.prepare("INSERT INTO customers (name, phone, address, notes) VALUES (?, ?, ?, ?)").run(name, phone, address, notes);
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/customers/:id", (req, res) => {
    const { name, phone, address, notes } = req.body;
    db.prepare("UPDATE customers SET name = ?, phone = ?, address = ?, notes = ? WHERE id = ?").run(name, phone, address, notes, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/customers/:id", (req, res) => {
    try {
      // First delete related orders or handle foreign key
      db.prepare("DELETE FROM orders WHERE customer_id = ?").run(req.params.id);
      db.prepare("DELETE FROM customers WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ success: false, message: "Error deleting customer" });
    }
  });

  // Products API
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products ORDER BY name ASC").all();
    res.json(products);
  });

  app.post("/api/products", (req, res) => {
    const { code, name, size, price, cost, notes, image } = req.body;
    try {
      db.prepare("INSERT INTO products (code, name, size, price, cost, notes, image) VALUES (?, ?, ?, ?, ?, ?, ?)").run(code, name, size, price, cost, notes, image);
      res.json({ success: true });
    } catch (err) {
      res.status(400).json({ success: false, message: "Product code already exists" });
    }
  });

  app.delete("/api/products/:code", (req, res) => {
    try {
      const transaction = db.transaction(() => {
        // Find all orders for this product to delete their finances first
        const orders = db.prepare("SELECT id FROM orders WHERE product_code = ?").all(req.params.code) as {id: number}[];
        for (const order of orders) {
          db.prepare("DELETE FROM finances WHERE linked_order_id = ?").run(order.id);
          db.prepare("DELETE FROM orders WHERE id = ?").run(order.id);
        }
        db.prepare("DELETE FROM products WHERE code = ?").run(req.params.code);
      });
      transaction();
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: "Error deleting product" });
    }
  });

  app.put("/api/products/:code", (req, res) => {
    const { name, size, price, cost, notes, image } = req.body;
    db.prepare("UPDATE products SET name = ?, size = ?, price = ?, cost = ?, notes = ?, image = ? WHERE code = ?").run(name, size, price, cost, notes, image, req.params.code);
    res.json({ success: true });
  });

  // Orders API
  app.get("/api/orders", (req, res) => {
    const orders = db.prepare(`
      SELECT o.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      ORDER BY o.id DESC
    `).all();
    res.json(orders);
  });

  app.post("/api/orders", (req, res) => {
    const { customer_id, products, total, status, payment_method, payment_details, date, notes, cost, shipping_cost, shipping_on_company } = req.body;
    const productsJson = JSON.stringify(products);
    const transaction = db.transaction(() => {
      const result = db.prepare("INSERT INTO orders (customer_id, products, total, status, payment_method, payment_details, date, notes, shipping_cost, shipping_on_company) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(customer_id, productsJson, total, status, payment_method, payment_details, date, notes, shipping_cost || 0, shipping_on_company ? 1 : 0);
      const orderId = result.lastInsertRowid;
      
      db.prepare("INSERT INTO finances (type, amount, description, date, linked_order_id) VALUES (?, ?, ?, ?, ?)").run("إيراد مبيعات", total, `طلب #${orderId}`, date, orderId);
      db.prepare("INSERT INTO finances (type, amount, description, date, linked_order_id) VALUES (?, ?, ?, ?, ?)").run("تكلفة منتج", cost, `تكلفة طلب #${orderId}`, date, orderId);
      if (shipping_cost && shipping_cost > 0) {
        db.prepare("INSERT INTO finances (type, amount, description, date, linked_order_id) VALUES (?, ?, ?, ?, ?)").run("تكلفة شحن", shipping_cost, `تكلفة شحن طلب #${orderId}`, date, orderId);
      }
      
      return orderId;
    });
    const orderId = transaction();
    res.json({ id: orderId });
  });

  app.put("/api/orders/:id", (req, res) => {
    const { customer_id, products, total, status, payment_method, payment_details, notes, cost, shipping_cost, shipping_on_company } = req.body;
    const productsJson = JSON.stringify(products);
    const transaction = db.transaction(() => {
      db.prepare("UPDATE orders SET customer_id = ?, products = ?, total = ?, status = ?, payment_method = ?, payment_details = ?, notes = ?, shipping_cost = ?, shipping_on_company = ? WHERE id = ?").run(customer_id, productsJson, total, status, payment_method, payment_details, notes, shipping_cost || 0, shipping_on_company ? 1 : 0, req.params.id);
      
      // Update finances
      db.prepare("UPDATE finances SET amount = ? WHERE linked_order_id = ? AND type = 'إيراد مبيعات'").run(total, req.params.id);
      db.prepare("UPDATE finances SET amount = ? WHERE linked_order_id = ? AND type = 'تكلفة منتج'").run(cost, req.params.id);
      
      // Update or insert shipping cost finance
      const existingShipping = db.prepare("SELECT id FROM finances WHERE linked_order_id = ? AND type = 'تكلفة شحن'").get(req.params.id);
      if (existingShipping) {
        if (shipping_cost && shipping_cost > 0) {
          db.prepare("UPDATE finances SET amount = ? WHERE linked_order_id = ? AND type = 'تكلفة شحن'").run(shipping_cost, req.params.id);
        } else {
          db.prepare("DELETE FROM finances WHERE linked_order_id = ? AND type = 'تكلفة شحن'").run(req.params.id);
        }
      } else if (shipping_cost && shipping_cost > 0) {
        const date = db.prepare("SELECT date FROM orders WHERE id = ?").get(req.params.id) as any;
        db.prepare("INSERT INTO finances (type, amount, description, date, linked_order_id) VALUES (?, ?, ?, ?, ?)").run("تكلفة شحن", shipping_cost, `تكلفة شحن طلب #${req.params.id}`, date?.date || new Date().toISOString().split('T')[0], req.params.id);
      }
    });
    transaction();
    res.json({ success: true });
  });

  app.patch("/api/orders/:id", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/orders/:id", (req, res) => {
    const transaction = db.transaction(() => {
      db.prepare("DELETE FROM orders WHERE id = ?").run(req.params.id);
      db.prepare("DELETE FROM finances WHERE linked_order_id = ?").run(req.params.id);
    });
    transaction();
    res.json({ success: true });
  });

  // Finances API
  app.get("/api/finances", (req, res) => {
    const finances = db.prepare("SELECT * FROM finances ORDER BY id DESC").all();
    res.json(finances);
  });

  app.post("/api/finances", (req, res) => {
    const { type, amount, description, date, reference_details, name } = req.body;
    const result = db.prepare("INSERT INTO finances (type, amount, description, date, reference_details, name) VALUES (?, ?, ?, ?, ?, ?)").run(type, amount, description, date, reference_details, name);
    res.json({ id: result.lastInsertRowid });
  });

  app.put("/api/finances/:id", (req, res) => {
    const { type, amount, description, date, reference_details, name } = req.body;
    db.prepare("UPDATE finances SET type = ?, amount = ?, description = ?, date = ?, reference_details = ?, name = ? WHERE id = ?").run(type, amount, description, date, reference_details, name, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/finances/:id", (req, res) => {
    db.prepare("DELETE FROM finances WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Stats API
  app.get("/api/stats", (req, res) => {
    console.log("Fetching stats...");
    const today = new Date().toISOString().split('T')[0];
    const month = today.substring(0, 7);

    const getPeriodStats = (period: string) => {
      try {
        const rev = db.prepare("SELECT SUM(amount) as total FROM finances WHERE type IN ('إيراد مبيعات', 'إيراد خارجي') AND date LIKE ?").get(`${period}%`) as any;
        const exp = db.prepare("SELECT SUM(amount) as total FROM finances WHERE type IN ('مصروف', 'تكلفة منتج') AND date LIKE ?").get(`${period}%`) as any;
        const count = db.prepare("SELECT COUNT(*) as total FROM orders WHERE date LIKE ?").get(`${period}%`) as any;
        return {
          revenue: rev?.total || 0,
          expenses: exp?.total || 0,
          ordersCount: count?.total || 0
        };
      } catch (err) {
        console.error("Error in getPeriodStats:", err);
        return { revenue: 0, expenses: 0, ordersCount: 0 };
      }
    };

    const stats = {
      today: getPeriodStats(today),
      month: getPeriodStats(month)
    };
    console.log("Stats fetched:", stats);
    res.json(stats);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Initializing Vite server...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    console.log("Vite server initialized.");
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
