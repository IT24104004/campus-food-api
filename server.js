//server.js
require('dotenv').config();

//TODO: Load Environment Variables from .env file
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

//TODO: Import route modules
const studentsRoutes = require('./routes/students');
const menuItemsRoutes = require('./routes/menuItems');
const ordersRoutes = require('./routes/orders');
const analyticsRoutes = require('./routes/analytics');  


const app = express();

//TODO: read PORT from environment variables, (use default if not provided)
const PORT = process.env.PORT || 3000;

//TODO: Read MonogoDB connection URI form envrionment variabels
// Change line 20 to:
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/campus-food';

//MIDDLEWARE
//TODO: Enable CORS
app.use(cors()); 
//TODO: Enable JSON body parsing
app.use(express.json());

//Root route
app.get('/', (req, res) => {
    res.json({ message: 'Campus Food Ordering API is running!' }); 
});

//Attach routes
app.use('/students', studentsRoutes);
app.use('/menu-items', menuItemsRoutes);
app.use('/orders', ordersRoutes);
app.use('/analytics', analyticsRoutes);

//Connect to MongoDB and start server
mongoose
    .connect(MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB');
        app.listen(PORT, () => {
            console.log(`✅ Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ MongoDB connection error:', err.message);
    });