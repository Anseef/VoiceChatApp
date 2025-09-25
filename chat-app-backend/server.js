const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
require('dotenv').config();

// --- Server Setup ---
const app = express();
const PORT = process.env.PORT || 3001;
app.use(cors()); // Enable CORS for all requests

// --- Database Connection Details ---
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);


app.get('/contact', async (req, res) => {
    console.log('Request received for /contact');
    try {
        // Connect to the database
        await client.connect();
        
        // Select your database and collection
        const database = client.db('echobridge');
        const contactsCollection = database.collection('contact');

        const contacts = await contactsCollection.find({}).toArray();

        // --- THIS IS THE KEY PART ---
        // res.json() sends the data back to the frontend app
        res.json(contacts);

    } catch (error) {
        console.error("🔥 An error occurred:", error);
        res.status(500).json({ message: "Error fetching data from database." });
    } finally {
        await client.close();
    }
});

// --- Start the Server ---
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://10.180.131.188:${PORT}`);
});