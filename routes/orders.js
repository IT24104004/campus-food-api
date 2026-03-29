// routes/orders.js
const express = require('express');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

// Helper: calculate totalPrice from items
async function calculateTotalPrice(items) {
  // Extract menuItem IDs from items array
  const menuItemIds = items.map(item => item.menuItemId);

  // Retrieve menu items from database using $in
  const menuItems = await MenuItem.find({ _id: { $in: menuItemIds } });

  // Create a price map (menuItemId -> price)
  const priceMap = {};
  menuItems.forEach(item => {
    priceMap[item._id.toString()] = item.price;
  });

  // Calculate total price using quantity
  let totalPrice = 0;
  for (const item of items) {
    if (!priceMap[item.menuItemId]) {
      throw new Error(`Invalid menu item ID: ${item.menuItemId}`);
    }
    totalPrice += priceMap[item.menuItemId] * item.quantity;
  }

  // Return the calculated total
  return totalPrice;
}

// POST /orders – place order
router.post('/', async (req, res) => {
  try {
    // Extract student and items from request body
    const { student, items } = req.body;

    // Validate student and items
    if (!student) {
      return res.status(400).json({ error: 'Student ID is required' });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items are required and must be a non-empty array' });
    }

    // Calculate total price using calculateTotalPrice()
    const totalPrice = await calculateTotalPrice(items);

    // Build price map again to attach per-item price when saving
    const menuItemIds = items.map(item => item.menuItemId);
    const menuItems = await MenuItem.find({ _id: { $in: menuItemIds } });
    const priceMap = {};
    menuItems.forEach(item => {
      priceMap[item._id.toString()] = item.price;
    });

    // Create a new Order with student, items, totalPrice and status
    const order = new Order({
      student,
      items: items.map(item => ({
        menuItem: item.menuItemId,
        quantity: item.quantity,
      })),
      totalPrice,
      status: 'PLACED',
    });

    // Save the order to the database
    const savedOrder = await order.save();

    // Re-fetch saved order and populate student and items.menuItem
    const populatedOrder = await Order.findById(savedOrder._id)
      .populate('student')
      .populate('items.menuItem');

    // Return populated order with status code 201
    res.status(201).json(populatedOrder);
  } catch (err) {
    // Log error message
    console.error('Error placing order:', err.message);
    // Return 400 response with error message
    res.status(400).json({ error: err.message });
  }
});

// GET /orders – list orders (with pagination support)
router.get('/', async (req, res) => {
  try {
    // Read page and limit from query parameters with defaults
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // Validate page and limit values
    if (page < 1) {
      return res.status(400).json({ error: 'Invalid page number' });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({ error: 'Invalid limit. Please choose a value between 1 and 100.' });
    }

    // Calculate skip value
    const skip = (page - 1) * limit;

    // Fetch paginated orders, sorted by createdAt descending
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student')
      .populate('items.menuItem');

    // Count total number of orders
    const totalOrders = await Order.countDocuments();

    // Return pagination metadata and orders list
    res.json({
      page,
      limit,
      totalOrders,
      totalPages: Math.ceil(totalOrders / limit),
      orders,
    });
  } catch (err) {
    // Log error message
    console.error('Error fetching orders:', err.message);
    // Return 500 server error response
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /orders/:id – get order by ID
router.get('/:id', async (req, res) => {
  try {
    // Find order by ID and populate student and items.menuItem
    const order = await Order.findById(req.params.id)
      .populate('student')
      .populate('items.menuItem');

    // If order not found, return 404
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Return order as JSON
    res.json(order);
  } catch (err) {
    // Log error message
    console.error('Error fetching order:', err.message);
    // Return 400 response for invalid order ID
    res.status(400).json({ error: 'Invalid order ID' });
  }
});

// PATCH /orders/:id/status – update order status
router.patch('/:id/status', async (req, res) => {
  try {
    // Extract status from request body
    const { status } = req.body;

    // Define allowed status values
    const allowedStatuses = ['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'];

    // Validate status
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values are: ${allowedStatuses.join(', ')}`,
      });
    }

    // Update order status using findByIdAndUpdate with validators
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    )
      .populate('student')
      .populate('items.menuItem');

    // If order not found, return 404
    if (!updatedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Return updated order
    res.json(updatedOrder);
  } catch (err) {
    // Log error message
    console.error('Error updating order status:', err.message);
    // Return 400 response with error message
    res.status(400).json({ error: err.message });
  }
});

// DELETE /orders/:id – delete order
router.delete('/:id', async (req, res) => {
  try {
    // Delete order by ID
    const deletedOrder = await Order.findByIdAndDelete(req.params.id);

    // If order not found, return 404
    if (!deletedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Return success message
    res.json({ message: 'Order deleted successfully', id: req.params.id });
  } catch (err) {
    // Log error message
    console.error('Error deleting order:', err.message);
    // Return 400 response for invalid order ID
    res.status(400).json({ error: 'Invalid order ID' });
  }
});

// Export the router
module.exports = router;