const express = require('express');
const { query, validationResult } = require('express-validator');
const Analytics = require('../models/Analytics');
const Issue = require('../models/Issue');
const User = require('../models/User');
const IoTDevice = require('../models/IoTDevice');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get analytics overview
// @route   GET /api/analytics/overview
// @access  Private
router.get('/overview', protect, async (req, res) => {
  try {
    const issueStats = await Issue.getStats();
    const categoryStats = await Issue.getCategoryStats();
    const userStats = await User.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
          verified: { $sum: { $cond: [{ $eq: ['$isVerified', true] }, 1, 0] } }
        }
      }
    ]);
    const iotStats = await IoTDevice.getDeviceStats();

    res.json({
      success: true,
      data: {
        issues: issueStats[0] || { total: 0, resolved: 0, inProgress: 0, reported: 0 },
        categories: categoryStats,
        users: userStats[0] || { total: 0, active: 0, verified: 0 },
        iot: iotStats[0] || { total: 0, online: 0, offline: 0, maintenance: 0 }
      }
    });
  } catch (error) {
    console.error('Get analytics overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting analytics overview'
    });
  }
});

// @desc    Get trends data
// @route   GET /api/analytics/trends
// @access  Private
router.get('/trends', [
  protect,
  query('period').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid period'),
  query('limit').optional().isInt({ min: 1, max: 365 }).withMessage('Limit must be between 1 and 365')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { period = 'daily', limit = 30 } = req.query;

    const trends = await Analytics.getTrends(period, parseInt(limit));

    res.json({
      success: true,
      data: {
        trends
      }
    });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting trends'
    });
  }
});

// @desc    Get performance metrics
// @route   GET /api/analytics/performance
// @access  Private
router.get('/performance', [
  protect,
  query('startDate').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('endDate').optional().isISO8601().withMessage('End date must be valid ISO date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const end = endDate ? new Date(endDate) : new Date();

    const performance = await Analytics.getPerformanceMetrics(start, end);

    res.json({
      success: true,
      data: {
        performance: performance[0] || {
          avgResolutionTime: 0,
          avgResolutionRate: 0,
          avgSatisfaction: 0,
          avgBudgetEfficiency: 0,
          totalIssues: 0,
          totalResolved: 0,
          totalUsers: 0
        }
      }
    });
  } catch (error) {
    console.error('Get performance metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting performance metrics'
    });
  }
});

// @desc    Get ward-wise analytics
// @route   GET /api/analytics/wards
// @access  Private
router.get('/wards', protect, async (req, res) => {
  try {
    const wardStats = await Issue.aggregate([
      {
        $group: {
          _id: '$location.ward',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          avgResolutionTime: { $avg: '$resolution.timeSpent' }
        }
      },
      {
        $addFields: {
          resolutionRate: {
            $cond: [
              { $eq: ['$total', 0] },
              0,
              { $multiply: [{ $divide: ['$resolved', '$total'] }, 100] }
            ]
          }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        wards: wardStats
      }
    });
  } catch (error) {
    console.error('Get ward analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting ward analytics'
    });
  }
});

// @desc    Get department performance
// @route   GET /api/analytics/departments
// @access  Private
router.get('/departments', protect, async (req, res) => {
  try {
    const departmentStats = await Issue.aggregate([
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          avgResolutionTime: { $avg: '$resolution.timeSpent' },
          avgCost: { $avg: '$resolution.cost' }
        }
      },
      {
        $addFields: {
          resolutionRate: {
            $cond: [
              { $eq: ['$total', 0] },
              0,
              { $multiply: [{ $divide: ['$resolved', '$total'] }, 100] }
            ]
          }
        }
      },
      { $sort: { total: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        departments: departmentStats
      }
    });
  } catch (error) {
    console.error('Get department analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting department analytics'
    });
  }
});

// @desc    Get AI analytics
// @route   GET /api/analytics/ai
// @access  Private
router.get('/ai', protect, async (req, res) => {
  try {
    const aiStats = await Issue.aggregate([
      {
        $match: { 'aiAnalysis.confidence': { $exists: true } }
      },
      {
        $group: {
          _id: null,
          totalAnalyses: { $sum: 1 },
          avgConfidence: { $avg: '$aiAnalysis.confidence' },
          autoClassifications: {
            $sum: { $cond: [{ $gt: ['$aiAnalysis.confidence', 0.8] }, 1, 0] }
          }
        }
      }
    ]);

    const categoryAccuracy = await Issue.aggregate([
      {
        $match: { 'aiAnalysis.confidence': { $exists: true } }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          avgConfidence: { $avg: '$aiAnalysis.confidence' }
        }
      },
      { $sort: { avgConfidence: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        overview: aiStats[0] || {
          totalAnalyses: 0,
          avgConfidence: 0,
          autoClassifications: 0
        },
        categoryAccuracy
      }
    });
  } catch (error) {
    console.error('Get AI analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting AI analytics'
    });
  }
});

// @desc    Get IoT analytics
// @route   GET /api/analytics/iot
// @access  Private
router.get('/iot', protect, async (req, res) => {
  try {
    const iotStats = await IoTDevice.getDeviceStats();
    const typeStats = await IoTDevice.getTypeStats();
    const alerts = await IoTDevice.getAlerts();

    res.json({
      success: true,
      data: {
        devices: iotStats[0] || { total: 0, online: 0, offline: 0, maintenance: 0 },
        types: typeStats,
        alerts: alerts.slice(0, 20) // Last 20 alerts
      }
    });
  } catch (error) {
    console.error('Get IoT analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting IoT analytics'
    });
  }
});

// @desc    Generate daily analytics
// @route   POST /api/analytics/generate-daily
// @access  Private (Admin)
router.post('/generate-daily', [
  protect,
  authorize('super_admin')
], async (req, res) => {
  try {
    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date();

    const analytics = await Analytics.generateDailyAnalytics(targetDate);

    res.json({
      success: true,
      message: 'Daily analytics generated successfully',
      data: {
        analytics
      }
    });
  } catch (error) {
    console.error('Generate daily analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error generating daily analytics'
    });
  }
});

module.exports = router;
