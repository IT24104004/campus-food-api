// routes/analytics.js
const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

/**
 * 8.1 Total Amount Spent by a Student
 * GET /analytics/total-spent/:studentId
 */
router.get('/total-spent/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ error: 'Invalid student ID' });
    }

    const result = await Order.aggregate([
      { $match: { student: new mongoose.Types.ObjectId(studentId) } },
      {
        $group: {
          _id: '$student',
          totalSpent: { $sum: '$totalPrice' },
        },
      },
    ]);

    const totalSpent = result.length > 0 ? result[0].totalSpent : 0;
    res.json({ studentId, totalSpent });
  } catch (err) {
    console.error('Error calculating total spent:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 8.2 Top Selling Menu Items
 * GET /analytics/top-menu-items?limit=5
 */
router.get('/top-menu-items', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;

    const results = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          totalQuantity: { $sum: '$items.quantity' },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit },
    ]);

    // Populate menuItem details
    const populated = await Promise.all(
      results.map(async (r) => {
        const menuItem = await MenuItem.findById(r._id);
        return { menuItem, totalQuantity: r.totalQuantity };
      })
    );

    res.json(populated);
  } catch (err) {
    console.error('Error fetching top menu items:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 8.3 Daily Order Counts
 * GET /analytics/daily-orders
 */
router.get('/daily-orders', async (req, res) => {
  try {
    const results = await Order.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const formatted = results.map((r) => ({
      date: r._id,
      orderCount: r.orderCount,
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching daily orders:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;