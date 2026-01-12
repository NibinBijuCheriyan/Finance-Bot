const input = document.getElementById('input');
const submitBtn = document.getElementById('submitBtn');
const responseDiv = document.getElementById('response');
const statsDiv = document.getElementById('stats');

async function fetchStats() {
    try {
        const res = await fetch('/api/status');
        const data = await res.json();
        renderStats(data);
    } catch (err) {
        console.error("Failed to fetch stats", err);
    }
}

function renderStats(budgets) {
    statsDiv.innerHTML = '<h3 style="font-size:1rem; margin-bottom:10px;">Monthly Budgets</h3>';
    budgets.forEach(b => {
        const percent = Math.min((b.spent / b.limit) * 100, 100);
        const isOver = b.spent > b.limit;

        statsDiv.innerHTML += `
            <div style="margin-bottom:12px;">
                <div class="stat-item">
                    <span>${b.category}</span>
                    <span>${b.spent} / ${b.limit}</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill ${isOver ? 'over-budget' : ''}" style="width: ${percent}%"></div>
                </div>
            </div>
        `;
    });
}

submitBtn.addEventListener('click', async () => {
    const text = input.value.trim();
    if (!text) return;

    input.disabled = true;
    submitBtn.disabled = true;
    submitBtn.innerText = "Processing...";
    responseDiv.innerText = "Analyzing expense...";

    try {
        const res = await fetch('/api/log-expense', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        const data = await res.json();

        if (data.message) {
            responseDiv.innerText = data.message;
        } else {
            responseDiv.innerText = "Done!";
        }

        input.value = "";
        fetchStats();

    } catch (err) {
        responseDiv.innerText = "Error: Could not log expense.";
    } finally {
        input.disabled = false;
        submitBtn.disabled = false;
        submitBtn.innerText = "Log Expense";
        input.focus();
    }
});

// Initial load
fetchStats();
