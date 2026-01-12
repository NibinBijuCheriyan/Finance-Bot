const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'finance.db'));

function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, result) => {
            if (err) reject(err);
            else resolve(result);
        });
    });
}

function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

async function initializeDatabase() {
    try {
        // Create budgets table
        await run(`
            CREATE TABLE IF NOT EXISTS budgets (
                category TEXT PRIMARY KEY,
                monthly_limit REAL
            )
        `);

        // Create expenses table
        await run(`
            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT,
                amount REAL,
                category TEXT,
                date TEXT
            )
        `);

        // Seed budgets if empty
        const count = await get('SELECT count(*) as count FROM budgets');
        if (count.count === 0) {
            const seedData = [
                ['Food', 5000],
                ['Transport', 3000],
                ['Entertainment', 2000]
            ];
            for (const [cat, limit] of seedData) {
                await run('INSERT INTO budgets (category, monthly_limit) VALUES (?, ?)', [cat, limit]);
            }
            console.log('Seeded budgets table');
        }
    } catch (err) {
        console.error("Database initialization error:", err);
    }
}

async function addExpense(description, amount, category) {
    return run('INSERT INTO expenses (description, amount, category, date) VALUES (?, ?, ?, date("now"))', [description, amount, category]);
}

async function getCategoryTotal(category) {
    // Get total for current month
    const result = await get(`
        SELECT SUM(amount) as total 
        FROM expenses 
        WHERE category = ? 
        AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now')
    `, [category]);
    return result.total || 0;
}

async function getBudget(category) {
    const result = await get('SELECT monthly_limit FROM budgets WHERE category = ?', [category]);
    return result ? result.monthly_limit : 0;
}

async function getAllBudgets() {
    return all('SELECT * FROM budgets');
}

initializeDatabase();

module.exports = {
    addExpense,
    getCategoryTotal,
    getBudget,
    getAllBudgets
};
