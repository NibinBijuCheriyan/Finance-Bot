const express = require('express');
const cors = require('cors');
const path = require('path');
const agent = require('./agent');
const database = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.post('/api/log-expense', async (req, res) => {
    try {
        const { text } = req.body;
        if (!text) {
            return res.status(400).json({ error: 'Text input is required' });
        }
        const result = await agent.processExpense(text);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/status', async (req, res) => {
    try {
        const budgets = await database.getAllBudgets();
        const status = await Promise.all(budgets.map(async b => {
            const spent = await database.getCategoryTotal(b.category);
            return {
                category: b.category,
                limit: b.monthly_limit,
                spent
            };
        }));
        res.json(status);
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
