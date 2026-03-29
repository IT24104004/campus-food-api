// routes/menuItems.js 
const express = require('express'); 
const MenuItem = require('../models/MenuItem'); 
 
const router = express.Router(); 
 
// POST /menu-items – create menu item 
router.post('/', async (req, res) => { 
  try { 
    // TODO: Create a new MenuItem using request body 
    const menuItem = new MenuItem(req.body);
    const saved = await menuItem.save();
    res.status(201).json(saved);
    
  } catch (err) { 
    // TODO: Log the error message 
    console.error('Error creating menu item:', err.message);
    // TODO: Return a 400 response with error message 
    res.status(400).json({ error: err.message });
  } 
}); 
 
// GET /menu-items – list all menu items 
router.get('/', async (req, res) => { 
  try { 
    // TODO: Retrieve all menu items from the database 
    const items = await MenuItem.find().sort({ createdAt: -1 });    
    if (!items) {
      return res.status(404).json({ error: 'No menu items found' });
    }
    res.json(items);
  } catch (err) { 
    // TODO: Log the error message 
    console.error('Error fetching menu items:', err.message);
    // TODO: Return 500 server error response 
    res.status(500).json({ error: 'Internal server error' });
  } 
}); 
 
// 7.1 Search Menu Items 
// GET /menu-items/search?name=...&category=... 
router.get('/search', async (req, res) => { 
  try { 
    // TODO: Extract name and category from request query 
    const { name, category } = req.query;
    // TODO: Create an empty filter object 
    const filter = {};
    // TODO: If name exists, add partial case-insensitive match to filter 
    if (name) {
      filter.name = { $regex: name, $options: 'i' };
    }
    // TODO: If category exists, add category to filter 
    if (category) {
      filter.category = category;
    }
    // TODO: Fetch filtered menu items and sort by name (ascending) 
    const items = await MenuItem.find(filter).sort({ name: 1 });
    // TODO: Return filtered items as JSON 
    res.json(items);
  } catch (err) { 
    // TODO: Log the error message 
    console.error('Error searching menu items:', err.message);
    // TODO: Return 500 server error response 
    res.status(500).json({ error: 'Internal server error' });
  } 
}); 
 
// TODO: Export the router 
module.exports = router;