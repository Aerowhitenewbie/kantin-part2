import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcrypt';

const run = async () => {
    try {
        // Open the database
        const db = await open({
            filename: './database.sqlite',
            driver: sqlite3.Database
        });

        // Drop existing tables to force recreation (fixes schema mismatches)
        await db.exec(`DROP TABLE IF EXISTS users;`);
        await db.exec(`DROP TABLE IF EXISTS items;`);
        await db.exec(`DROP TABLE IF EXISTS logs;`);

        // USERS TABLE
        await db.exec(`
            CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                password TEXT,
                deposit INTEGER DEFAULT 0,
                role TEXT DEFAULT 'user'
            );
        `);

        // ITEMS TABLE
        await db.exec(`
            CREATE TABLE items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                price INTEGER,
                stock INTEGER
            );
        `);

        // LOGS TABLE
        await db.exec(`
            CREATE TABLE logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                action TEXT,
                username TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // DEFAULT ADMIN
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await db.run(`
            INSERT INTO users (username, password, role, deposit)
            VALUES ('admin', ?, 'admin', 0);
        `, [hashedPassword]);

        console.log('Database initialized successfully!');
        await db.close();
    } catch (err) {
        console.error('Error initializing database:', err);
    }
};

run();