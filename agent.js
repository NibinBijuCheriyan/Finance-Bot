const { ChatGroq } = require("@langchain/groq");
const { z } = require("zod");
const database = require('./database');
require('dotenv').config();

if (!process.env.GROQ_API_KEY) {
    console.error("ERROR: GROQ_API_KEY is missing in .env file!");
}

// Initialize Chat Model
const model = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "llama-3.3-70b-versatile",
    temperature: 0,
});

// Define output schema
const expenseSchema = z.object({
    category: z.enum(["Food", "Transport", "Entertainment", "Other"]).describe("The category of the expense."),
    amount: z.number().describe("The numeric amount of the expense."),
    currency: z.string().optional().describe("The currency of the expense, if mentioned."),
    description: z.string().describe("A brief description of what was purchased.")
});

const structuredModel = model.withStructuredOutput(expenseSchema);

async function processExpense(userInput) {
    try {
        console.log(`Processing input: "${userInput}"`);

        if (!process.env.GROQ_API_KEY) {
            throw new Error("Groq API Key is missing. Please check your .env file.");
        }

        // 1. Extract data using LLM
        const extraction = await structuredModel.invoke(userInput);
        console.log("Extracted data:", extraction);

        if (!extraction) {
            return { message: "Could not understand the expense. Please try again." };
        }

        const { category, amount, description } = extraction;

        // 2. Save to DB
        await database.addExpense(description, amount, category);

        // 3. Calculate budget usage
        const totalSpent = await database.getCategoryTotal(category);
        const budgetLimit = await database.getBudget(category);

        let responseMsg = `Logged ${amount} to ${category}.`;

        if (budgetLimit > 0) {
            const percentage = ((totalSpent / budgetLimit) * 100).toFixed(1);
            responseMsg += ` You have used ${percentage}% of your monthly budget for ${category}.`;

            if (totalSpent > budgetLimit) {
                responseMsg += ` Warning: You are over budget!`;
            }
        } else {
            responseMsg += ` (No budget set for this category).`;
        }

        return {
            message: responseMsg,
            data: { category, amount, totalSpent, budgetLimit }
        };

    } catch (error) {
        console.error("Error processing expense:", error);
        return { message: `Error: ${error.message}` };
    }
}

module.exports = { processExpense };
