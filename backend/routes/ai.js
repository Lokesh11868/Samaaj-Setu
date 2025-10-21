const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { protect } = require('../middleware/auth');
const {
  analyzeIssueWithAI,
  classifyImageWithAI,
  generateChatResponse,
  predictIssueHotspots,
  suggestResolution
} = require('../utils/aiIntegration');

const router = express.Router();

// @desc    Analyze issue with AI
// @route   POST /api/ai/analyze-issue
// @access  Private
router.post('/analyze-issue', [
  protect,
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('images').optional().isArray().withMessage('Images must be an array'),
  body('location').isObject().withMessage('Location is required')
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

    const { title, description, category, images = [], location } = req.body;

    const analysis = await analyzeIssueWithAI({
      title,
      description,
      category,
      images,
      location
    });

    res.json({
      success: true,
      data: {
        analysis
      }
    });
  } catch (error) {
    console.error('AI analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during AI analysis'
    });
  }
});

// @desc    Classify image with AI
// @route   POST /api/ai/classify-image
// @access  Private
router.post('/classify-image', [
  protect,
  body('imageUrl').isURL().withMessage('Valid image URL is required'),
  body('context').optional().isString().withMessage('Context must be a string')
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

    const { imageUrl, context = '' } = req.body;

    const classification = await classifyImageWithAI(imageUrl, context);

    res.json({
      success: true,
      data: {
        classification
      }
    });
  } catch (error) {
    console.error('Image classification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during image classification'
    });
  }
});

// @desc    Generate AI chat response
// @route   POST /api/ai/chat
// @access  Private
router.post('/chat', [
  protect,
  body('message').notEmpty().withMessage('Message is required'),
  body('context').optional().isObject().withMessage('Context must be an object'),
  body('language').optional().isIn(['en', 'hi', 'bn', 'te', 'mr', 'ta', 'gu', 'kn', 'ml', 'pa']).withMessage('Invalid language')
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

    const { message, context = {}, language = 'en' } = req.body;

    const response = await generateChatResponse(message, context, language);

    res.json({
      success: true,
      data: {
        response
      }
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during AI chat'
    });
  }
});

// @desc    Predict issue hotspots
// @route   POST /api/ai/predict-hotspots
// @access  Private
router.post('/predict-hotspots', [
  protect,
  body('city').notEmpty().withMessage('City is required'),
  body('ward').optional().isString().withMessage('Ward must be a string'),
  body('timeFrame').optional().isIn(['7d', '30d', '90d']).withMessage('Invalid time frame')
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

    const { city, ward = null, timeFrame = '30d' } = req.body;

    const predictions = await predictIssueHotspots(city, ward, timeFrame);

    res.json({
      success: true,
      data: {
        predictions
      }
    });
  } catch (error) {
    console.error('Hotspot prediction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during hotspot prediction'
    });
  }
});

// @desc    Suggest resolution steps
// @route   POST /api/ai/suggest-resolution
// @access  Private
router.post('/suggest-resolution', [
  protect,
  body('issueData').isObject().withMessage('Issue data is required'),
  body('historicalData').optional().isArray().withMessage('Historical data must be an array')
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

    const { issueData, historicalData = [] } = req.body;

    const suggestions = await suggestResolution(issueData, historicalData);

    res.json({
      success: true,
      data: {
        suggestions
      }
    });
  } catch (error) {
    console.error('Resolution suggestion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during resolution suggestion'
    });
  }
});

// @desc    Get AI insights
// @route   GET /api/ai/insights
// @access  Private
router.get('/insights', [
  protect,
  query('type').optional().isIn(['trends', 'predictions', 'recommendations']).withMessage('Invalid insight type'),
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

    const { type = 'trends', ward } = req.query;

    // This would typically fetch from a database of AI insights
    // For now, we'll return mock data
    const insights = {
      trends: {
        title: 'Issue Trend Analysis',
        description: 'Based on historical data, we predict a 15% increase in road-related issues during monsoon season.',
        confidence: 0.85,
        recommendations: [
          'Pre-position maintenance teams in high-risk areas',
          'Increase budget allocation for road repairs',
          'Implement preventive measures for drainage systems'
        ]
      },
      predictions: {
        title: 'Hotspot Predictions',
        description: 'Areas with high probability of issues in the next 30 days.',
        confidence: 0.78,
        hotspots: [
          {
            location: 'MG Road, Ward 5',
            probability: 0.85,
            issueTypes: ['Road Infrastructure', 'Waste Management'],
            riskFactors: ['Heavy traffic', 'Aging infrastructure']
          }
        ]
      },
      recommendations: {
        title: 'Optimization Recommendations',
        description: 'AI-powered suggestions for improving civic services.',
        confidence: 0.92,
        suggestions: [
          'Reallocate resources to Ward 3 for 30% efficiency improvement',
          'Implement predictive maintenance for IoT devices',
          'Optimize routing for waste collection vehicles'
        ]
      }
    };

    res.json({
      success: true,
      data: {
        insights: insights[type] || insights.trends
      }
    });
  } catch (error) {
    console.error('Get AI insights error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting AI insights'
    });
  }
});

module.exports = router;
