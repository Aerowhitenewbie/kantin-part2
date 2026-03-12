import express from "express";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import session from "express-session";
import path from "path";
import bcrypt from "bcrypt";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
    secret: "kantin-secret",
    resave: false,
    saveUninitialized: true,
}));

let db;
(async () => {
    db = await open({
        filename: "kantin.db",
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT,
            deposit INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE,
            price INTEGER,
            stock INTEGER
        );
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            type TEXT,
            amount INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    const adminExists = await db.get("SELECT * FROM users WHERE username='admin'");
    if (!adminExists) {
        const hashedPass = await bcrypt.hash("supersecretpasswordaerow", 10);
        await db.run("INSERT INTO users (username, password, role) VALUES (?, ?, 'admin')", ["admin", hashedPass]);
    }
})();

// -------- LOGIN --------
app.post("/login", async (req, res) => {
    try {
        const user = await db.get("SELECT * FROM users WHERE username=?", [req.body.username]);
        if (!user) return res.json({ error: "Invalid login" });

        const match = await bcrypt.compare(req.body.password, user.password);
        if (!match) return res.json({ error: "Invalid login" });

        req.session.user = user;
        res.json({ role: user.role });
    } catch (err) {
        res.json({ error: "Database error" });
    }
});

app.get("/me", (req, res) => {
    res.json(req.session.user || null);
});

// -------- SHOP --------
app.get("/shop", (req, res) => {
    if (!req.session.user || req.session.user.role !== "user") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "shop.html"));
});

app.get("/api/items", async (req, res) => {
    try {
        const items = await db.all("SELECT * FROM items");
        res.json(items);
    } catch (err) {
        res.json({ error: "Database error" });
    }
});

app.post("/api/buy", async (req, res) => {
    try {
        const { username, itemId } = req.body;
        const user = await db.get("SELECT * FROM users WHERE username=?", [username]);
        const item = await db.get("SELECT * FROM items WHERE id=?", [itemId]);
        if (!user || !item) return res.json({ success: false, msg: "User atau item tidak ditemukan" });
        if (user.deposit < item.price) return res.json({ success: false, msg: "Saldo tidak cukup" });
        if (item.stock <= 0) return res.json({ success: false, msg: "Stock habis" });

        await db.run("UPDATE users SET deposit=deposit-? WHERE id=?", [item.price, user.id]);
        await db.run("UPDATE items SET stock=stock-1 WHERE id=?", [item.id]);
        await db.run("INSERT INTO transactions(user_id,type,amount) VALUES(?,?,?)", [user.id, 'buy', item.price]);

        const updatedUser = await db.get("SELECT * FROM users WHERE id=?", [user.id]);
        res.json({ success: true, newDeposit: updatedUser.deposit });
    } catch (err) {
        res.json({ success: false, msg: "Database error" });
    }
});

// -------- ADMIN PANEL --------
app.get("/admin", (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/admin/students", (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "students.html"));
});

app.get("/admin/riwayat", (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "riwayat.html"));
});

app.get("/admin/changelog", (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "changelog.html"));
});

// -------- ADMIN ACTIONS --------
app.post("/admin/addItem", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.json({ error: "Unauthorized" });
    try {
        const { name, price, stock } = req.body;
        if (!name || isNaN(price) || isNaN(stock)) return res.json({ error: "Invalid data" });
        await db.run(`
            INSERT INTO items(name,price,stock) VALUES(?,?,?)
            ON CONFLICT(name) DO UPDATE SET price=excluded.price, stock=excluded.stock
        `, [name, price, stock]);
        res.json({ message: "Item saved!" });
    } catch (err) {
        res.json({ error: "Database error: " + err.message });
    }
});

app.post("/admin/deleteItem", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.json({ error: "Unauthorized" });
    try {
        const { name } = req.body;
        if (!name) return res.json({ error: "Name required" });
        const item = await db.get("SELECT * FROM items WHERE name=?", [name]);
        if (!item) return res.json({ error: "Item not found" });
        await db.run("DELETE FROM items WHERE name=?", [name]);
        res.json({ message: `Item "${name}" deleted!` });
    } catch (err) {
        res.json({ error: "Database error: " + err.message });
    }
});

app.post("/admin/addUser", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.json({ error: "Unauthorized" });
    try {
        const { username, password, role, deposit } = req.body;
        if (!username || !password) return res.json({ error: "Username and password required" });
        const existing = await db.get("SELECT * FROM users WHERE username=?", [username]);
        if (existing) return res.json({ error: "Username already exists" });
        const hashedPass = await bcrypt.hash(password, 10);
        await db.run("INSERT INTO users(username,password,role,deposit) VALUES(?,?,?,?)", [username, hashedPass, role, deposit]);
        const user = await db.get("SELECT id FROM users WHERE username=?", [username]);
        await db.run("INSERT INTO transactions(user_id,type,amount) VALUES(?,?,?)", [user.id, 'create_user', deposit]);
        res.json({ message: "User added!" });
    } catch (err) {
        res.json({ error: "Database error: " + err.message });
    }
});

app.post("/admin/topup", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.json({ error: "Unauthorized" });
    try {
        const { username, amount } = req.body;
        if (!username || isNaN(amount)) return res.json({ error: "Valid username and amount required" });
        const user = await db.get("SELECT * FROM users WHERE username=?", [username]);
        if (!user) return res.json({ error: "User not found" });
        const newDeposit = Number(user.deposit) + Number(amount);
        await db.run("UPDATE users SET deposit=? WHERE id=?", [newDeposit, user.id]);
        await db.run("INSERT INTO transactions(user_id,type,amount) VALUES(?,?,?)", [user.id, 'topup', Number(amount)]);
        res.json({ message: "Topup successful!", newDeposit });
    } catch (err) {
        res.json({ error: "Database error: " + err.message });
    }
});

app.post("/admin/resetPassword", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.json({ error: "Unauthorized" });
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.json({ error: "Username and password required" });
        const user = await db.get("SELECT * FROM users WHERE username=?", [username]);
        if (!user) return res.json({ error: "User not found" });
        const hashedPass = await bcrypt.hash(password, 10);
        await db.run("UPDATE users SET password=? WHERE username=?", [hashedPass, username]);
        await db.run("INSERT INTO transactions(user_id,type) VALUES(?,?)", [user.id, 'password_change']);
        res.json({ message: "Password updated!" });
    } catch (err) {
        res.json({ error: "Database error: " + err.message });
    }
});

// -------- API FOR STUDENTS & TRANSACTIONS --------
app.get("/api/users", async (req, res) => {
    try {
        const users = await db.all("SELECT username, deposit FROM users");
        res.json(users);
    } catch (err) {
        res.json({ error: "Database error" });
    }
});

app.get("/api/transactions", async (req, res) => {
    try {
        const data = await db.all(`
            SELECT t.id, u.username, t.type, t.amount, t.created_at
            FROM transactions t
            JOIN users u ON t.user_id=u.id
            ORDER BY t.created_at DESC
        `);
        res.json(data);
    } catch (err) {
        res.json({ error: "Database error" });
    }
});

// -------- ADMIN DELETE ITEMS PAGE --------
app.get("/admin/delete-items", (req, res) => {
    if (!req.session.user || req.session.user.role !== "admin") return res.redirect("/");
    res.sendFile(path.join(__dirname, "public", "delete-items.html"));
});

// -------- START SERVER --------
app.listen(3000, () => console.log("Server running on http://localhost:3000"));