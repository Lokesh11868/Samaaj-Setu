const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Issue = require('../models/Issue');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user's gamification data
// @route   GET /api/gamification/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Get user's recent activity
    const recentIssues = await Issue.find({ reporter: user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title status createdAt points');

    // Calculate next level requirements
    const currentLevel = user.level;
    const nextLevel = currentLevel + 1;
    const pointsForNextLevel = nextLevel * 100;
    const pointsNeeded = pointsForNextLevel - user.points;

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          avatar: user.avatar,
          points: user.points,
          level: user.level,
          badges: user.badges,
          ward: user.ward,
          city: user.city
        },
        progress: {
          currentLevel,
          nextLevel,
          pointsForNextLevel,
          pointsNeeded,
          progressPercentage: Math.min((user.points / pointsForNextLevel) * 100, 100)
        },
        recentActivity: recentIssues
      }
    });
  } catch (error) {
    console.error('Get gamification profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting gamification profile'
    });
  }
});

// @desc    Get leaderboard
// @route   GET /api/gamification/leaderboard
// @access  Public
router.get('/leaderboard', [
  query('ward').optional().isString().withMessage('Ward must be a string'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('period').optional().isIn(['all', 'monthly', 'weekly']).withMessage('Invalid period')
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

    const { ward, limit = 50, period = 'all' } = req.query;

    let matchStage = { isActive: true };
    
    if (ward) {
      matchStage.ward = ward;
    }

    // Add time filter for period
    if (period === 'monthly') {
      const oneMonthAgo = new Date();
      oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
      matchStage.createdAt = { $gte: oneMonthAgo };
    } else if (period === 'weekly') {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      matchStage.createdAt = { $gte: oneWeekAgo };
    }

    const leaderboard = await User.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'issues',
          localField: '_id',
          foreignField: 'reporter',
          as: 'issues'
        }
      },
      {
        $addFields: {
          issuesResolved: {
            $size: {
              $filter: {
                input: '$issues',
                cond: { $eq: ['$$this.status', 'resolved'] }
              }
            }
          },
          volunteerHours: { $multiply: ['$points', 0.1] } // Estimate volunteer hours
        }
      },
      {
        $project: {
          name: 1,
          avatar: 1,
          points: 1,
          level: 1,
          badges: 1,
          ward: 1,
          city: 1,
          issuesResolved: 1,
          volunteerHours: 1,
          createdAt: 1
        }
      },
      { $sort: { points: -1 } },
      { $limit: parseInt(limit) }
    ]);

    // Add rank to each user
    leaderboard.forEach((user, index) => {
      user.rank = index + 1;
    });

    res.json({
      success: true,
      data: {
        leaderboard,
        period,
        ward: ward || 'All wards'
      }
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting leaderboard'
    });
  }
});

// @desc    Get badge information
// @route   GET /api/gamification/badges
// @access  Public
router.get('/badges', async (req, res) => {
  try {
    const badges = [
      {
        id: 'civic_hero',
        name: 'Civic Hero',
        description: 'Resolved 100+ civic issues',
        icon: '🏆',
        rarity: 'legendary',
        requirements: { issuesResolved: 100 },
        points: 1000
      },
      {
        id: 'top_reporter',
        name: 'Top Reporter',
        description: 'Monthly top 10 reporter',
        icon: '📊',
        rarity: 'epic',
        requirements: { monthlyRank: 10 },
        points: 500
      },
      {
        id: 'community_champion',
        name: 'Community Champion',
        description: '50+ volunteer hours',
        icon: '🤝',
        rarity: 'rare',
        requirements: { volunteerHours: 50 },
        points: 750
      },
      {
        id: 'ward_winner',
        name: 'Ward Winner',
        description: 'Most active in your ward',
        icon: '🏘️',
        rarity: 'rare',
        requirements: { wardRank: 1 },
        points: 600
      },
      {
        id: 'green_warrior',
        name: 'Green Warrior',
        description: 'Focus on environmental issues',
        icon: '🌱',
        rarity: 'uncommon',
        requirements: { environmentalIssues: 20 },
        points: 300
      },
      {
        id: 'first_report',
        name: 'First Report',
        description: 'Reported your first issue',
        icon: '🎯',
        rarity: 'common',
        requirements: { issuesReported: 1 },
        points: 50
      },
      {
        id: 'streak_master',
        name: 'Streak Master',
        description: '7-day reporting streak',
        icon: '🔥',
        rarity: 'uncommon',
        requirements: { streak: 7 },
        points: 200
      },
      {
        id: 'photo_pro',
        name: 'Photo Pro',
        description: 'Uploaded 50+ issue photos',
        icon: '📸',
        rarity: 'uncommon',
        requirements: { photosUploaded: 50 },
        points: 250
      }
    ];

    res.json({
      success: true,
      data: {
        badges
      }
    });
  } catch (error) {
    console.error('Get badges error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting badges'
    });
  }
});

// @desc    Check and award badges
// @route   POST /api/gamification/check-badges
// @access  Private
router.post('/check-badges', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const newBadges = [];

    // Get user's statistics
    const userStats = await Issue.aggregate([
      { $match: { reporter: user._id } },
      {
        $group: {
          _id: null,
          totalIssues: { $sum: 1 },
          resolvedIssues: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          environmentalIssues: {
            $sum: { $cond: [{ $eq: ['$category', 'Environmental'] }, 1, 0] }
          },
          photosUploaded: { $sum: { $size: '$images' } }
        }
      }
    ]);

    const stats = userStats[0] || {
      totalIssues: 0,
      resolvedIssues: 0,
      environmentalIssues: 0,
      photosUploaded: 0
    };

    // Check for Civic Hero badge
    if (stats.resolvedIssues >= 100 && !user.badges.includes('Civic Hero')) {
      await user.addBadge('Civic Hero');
      newBadges.push('Civic Hero');
    }

    // Check for First Report badge
    if (stats.totalIssues >= 1 && !user.badges.includes('First Report')) {
      await user.addBadge('First Report');
      newBadges.push('First Report');
    }

    // Check for Green Warrior badge
    if (stats.environmentalIssues >= 20 && !user.badges.includes('Green Warrior')) {
      await user.addBadge('Green Warrior');
      newBadges.push('Green Warrior');
    }

    // Check for Photo Pro badge
    if (stats.photosUploaded >= 50 && !user.badges.includes('Photo Pro')) {
      await user.addBadge('Photo Pro');
      newBadges.push('Photo Pro');
    }

    // Check for monthly top reporter (simplified - would need more complex logic)
    const monthlyRank = await User.countDocuments({
      points: { $gt: user.points },
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    if (monthlyRank <= 10 && !user.badges.includes('Top Reporter')) {
      await user.addBadge('Top Reporter');
      newBadges.push('Top Reporter');
    }

    res.json({
      success: true,
      message: newBadges.length > 0 ? 'New badges awarded!' : 'No new badges',
      data: {
        newBadges,
        totalBadges: user.badges.length
      }
    });
  } catch (error) {
    console.error('Check badges error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error checking badges'
    });
  }
});

// @desc    Get ward competitions
// @route   GET /api/gamification/competitions
// @access  Public
router.get('/competitions', [
  query('ward').optional().isString().withMessage('Ward must be a string')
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

    const { ward } = req.query;

    // Get ward-wise statistics
    const wardStats = await User.aggregate([
      { $match: ward ? { ward, isActive: true } : { isActive: true } },
      {
        $group: {
          _id: '$ward',
          totalUsers: { $sum: 1 },
          totalPoints: { $sum: '$points' },
          avgPoints: { $avg: '$points' },
          topUser: { $first: { name: '$name', points: '$points' } }
        }
      },
      { $sort: { totalPoints: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        competitions: wardStats
      }
    });
  } catch (error) {
    console.error('Get competitions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting competitions'
    });
  }
});

// @desc    Get user's achievements
// @route   GET /api/gamification/achievements
// @access  Private
router.get('/achievements', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Get detailed statistics
    const achievements = await Issue.aggregate([
      { $match: { reporter: user._id } },
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          resolvedReports: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          categories: { $addToSet: '$category' },
          totalVotes: { $sum: { $add: ['$votes.up', '$votes.down'] } },
          totalComments: { $sum: { $size: '$comments' } }
        }
      }
    ]);

    const stats = achievements[0] || {
      totalReports: 0,
      resolvedReports: 0,
      categories: [],
      totalVotes: 0,
      totalComments: 0
    };

    res.json({
      success: true,
      data: {
        user: {
          name: user.name,
          points: user.points,
          level: user.level,
          badges: user.badges
        },
        achievements: {
          reports: {
            total: stats.totalReports,
            resolved: stats.resolvedReports,
            resolutionRate: stats.totalReports > 0 ? (stats.resolvedReports / stats.totalReports) * 100 : 0
          },
          engagement: {
            votes: stats.totalVotes,
            comments: stats.totalComments
          },
          diversity: {
            categories: stats.categories.length,
            categoryList: stats.categories
          }
        }
      }
    });
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting achievements'
    });
  }
});

module.exports = router;
