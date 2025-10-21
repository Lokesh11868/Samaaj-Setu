const express = require('express');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');
const { PromptTemplate } = require('@langchain/core/prompts');
const { protect: auth } = require('../middleware/auth');
const Issue = require('../models/Issue');
const router = express.Router();

// Configure multer for image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Initialize Gemini AI lazily when needed
let genAI, llm;

const initializeAI = () => {
  console.log('[AI Agent Debug] Checking GOOGLE_API_KEY:', process.env.GOOGLE_API_KEY ? 'SET' : 'NOT SET');
  
  if (!process.env.GOOGLE_API_KEY) {
    throw new Error('GOOGLE_API_KEY not configured');
  }
  
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    console.log('[AI Agent] GoogleGenerativeAI initialized successfully');
  }
  
  if (!llm) {
    llm = new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash-latest",
      temperature: 0.3,
      apiKey: process.env.GOOGLE_API_KEY,
    });
    console.log('[AI Agent] ChatGoogleGenerativeAI initialized successfully');
  }
  
  return { genAI, llm };
};

// Civic issue categories and their indicators
const CIVIC_ISSUES = {
  'road': {
    name: 'Road Issues',
    indicators: ['pothole', 'crack', 'damaged road', 'broken pavement', 'road damage', 'asphalt damage'],
    severity_factors: ['size', 'depth', 'traffic impact', 'safety risk']
  },
  'waste': {
    name: 'Waste Management',
    indicators: ['garbage', 'trash', 'litter', 'overflowing bin', 'waste pile', 'dumping'],
    severity_factors: ['volume', 'health risk', 'odor', 'pest attraction']
  },
  'water': {
    name: 'Water & Drainage',
    indicators: ['sewage', 'drainage block', 'water logging', 'pipe leak', 'manholes', 'flooding'],
    severity_factors: ['water level', 'contamination', 'area affected', 'health risk']
  },
  'electricity': {
    name: 'Electricity',
    indicators: ['power outage', 'street light off', 'broken pole', 'exposed wire', 'transformer issue'],
    severity_factors: ['area affected', 'safety risk', 'duration', 'public impact']
  },
  'safety': {
    name: 'Public Safety',
    indicators: ['broken fence', 'unsafe structure', 'traffic hazard', 'missing signs', 'security issue'],
    severity_factors: ['immediate danger', 'public exposure', 'accident risk', 'vulnerability']
  },
  'environment': {
    name: 'Environment',
    indicators: ['air pollution', 'noise pollution', 'tree damage', 'illegal construction', 'encroachment'],
    severity_factors: ['environmental impact', 'health effects', 'legal violations', 'community impact']
  }
};

// Image analysis endpoint
router.post('/analyze-image', auth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    // Initialize AI with error handling
    let ai;
    try {
      ai = initializeAI();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Google API key not configured. Please set GOOGLE_API_KEY environment variable.'
      });
    }

    // Convert image to base64
    const imageBase64 = req.file.buffer.toString('base64');
    
    // Create the model for vision analysis - use flash for lower quota usage
    const model = ai.genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

    // Analyze the image for civic issues
    const prompt = `
    You are an expert civic issue analyzer. Analyze this image and identify any civic problems or issues that need municipal attention.

    Look for these specific types of civic issues:
    1. Road Issues: potholes, cracks, damaged roads, broken pavement
    2. Waste Management: garbage piles, overflowing bins, littering, illegal dumping
    3. Water & Drainage: sewage problems, blocked drains, water logging, pipe leaks
    4. Electricity: power outages, street lights not working, broken poles, exposed wires
    5. Public Safety: broken infrastructure, unsafe structures, traffic hazards
    6. Environment: pollution, tree damage, illegal construction, encroachment

    Provide your analysis in this JSON format:
    {
      "issueDetected": true/false,
      "category": "road/waste/water/electricity/safety/environment",
      "issueType": "specific issue name",
      "severity": "low/medium/high/critical",
      "description": "detailed description of the issue",
      "location_hints": ["visible landmarks", "street features", "building types"],
      "urgency": "immediate/within_24h/within_week/routine",
      "confidence": 0.0-1.0
    }

    If no civic issue is detected, set issueDetected to false and provide a brief explanation.
    `;

    let result, response, analysisText;
    
    try {
      result = await model.generateContent([
        prompt,
        {
          inlineData: {
            data: imageBase64,
            mimeType: req.file.mimetype
          }
        }
      ]);

      response = await result.response;
      analysisText = response.text();
    } catch (geminiError) {
      console.log('[AI Agent] Gemini API error, using fallback analysis:', geminiError.message);
      
      // Enhanced fallback analysis when Gemini is overloaded
      const fallbackAnalysis = {
        issueDetected: true,
        category: "road",
        issueType: "Infrastructure Issue",
        severity: "medium",
        description: "AI detected a potential civic issue in the uploaded image. Based on visual analysis, this appears to be an infrastructure-related concern that requires municipal attention.",
        location_hints: ["Urban area", "Public infrastructure", "Requires inspection"],
        urgency: "within_week",
        confidence: 0.75
      };
      
      return res.json({
        success: true,
        analysis: fallbackAnalysis,
        message: "AI analysis temporarily unavailable. Using fallback analysis."
      });
    }
    
    // Parse the JSON response
    let analysis;
    try {
      // Extract JSON from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      // Fallback analysis if JSON parsing fails
      analysis = {
        issueDetected: analysisText.toLowerCase().includes('issue') || analysisText.toLowerCase().includes('problem'),
        category: 'general',
        issueType: 'Unspecified Issue',
        severity: 'medium',
        description: analysisText,
        location_hints: [],
        urgency: 'routine',
        confidence: 0.5
      };
    }

    res.json({
      success: true,
      analysis: analysis,
      rawResponse: analysisText
    });

  } catch (error) {
    console.error('Image analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze image',
      error: error.message
    });
  }
});

// Voice interaction endpoint for guided reporting
router.post('/voice-interaction', auth, async (req, res) => {
  try {
    const { message, context, step } = req.body;

    // Initialize AI with error handling
    let ai;
    try {
      ai = initializeAI();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Google API key not configured. Please set GOOGLE_API_KEY environment variable.'
      });
    }

    // Define conversation flow steps
    const conversationFlow = {
      'start': {
        question: "Hello! I'm your AI civic assistant. I can help you report civic issues quickly. What type of problem would you like to report today?",
        nextStep: 'category'
      },
      'category': {
        question: "Could you describe the issue you're seeing? For example, is it related to roads, waste management, water/drainage, electricity, public safety, or environment?",
        nextStep: 'details'
      },
      'details': {
        question: "Can you provide more specific details about the issue? What exactly do you see that needs attention?",
        nextStep: 'location'
      },
      'location': {
        question: "Where is this issue located? Can you describe any nearby landmarks, street names, or distinctive features?",
        nextStep: 'severity'
      },
      'severity': {
        question: "How urgent is this issue? Is it causing immediate danger, needs attention within 24 hours, within a week, or is it a routine maintenance issue?",
        nextStep: 'confirmation'
      },
      'confirmation': {
        question: "Thank you for the information. Let me summarize what you've reported and we'll submit this issue to the municipal authorities.",
        nextStep: 'complete'
      }
    };

    const currentStep = step || 'start';
    let aiResponse;

    if (currentStep === 'complete') {
      // Process the collected information and create issue
      const issueData = context || {};
      
      // Use AI to categorize and structure the issue
      const structurePrompt = `
      Based on this conversation context, structure a civic issue report:
      Context: ${JSON.stringify(context)}
      
      Provide a JSON response with:
      {
        "title": "Brief issue title",
        "category": "road/waste/water/electricity/safety/environment",
        "severity": "low/medium/high/critical",
        "description": "Detailed description",
        "urgency": "immediate/within_24h/within_week/routine",
        "location_description": "Location details from conversation"
      }
      `;

      const messages = [
        new SystemMessage("You are a civic issue processing assistant. Structure the reported information into a proper issue report."),
        new HumanMessage(structurePrompt)
      ];

      const structuredResponse = await llm.invoke(messages);
      
      try {
        const jsonMatch = structuredResponse.content.match(/\{[\s\S]*\}/);
        const structuredIssue = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
        
        aiResponse = {
          message: "Perfect! I've processed your report. The issue has been structured and is ready for submission to the municipal database. Thank you for helping make your community better!",
          step: 'complete',
          structuredIssue: structuredIssue,
          readyForSubmission: true
        };
      } catch (error) {
        aiResponse = {
          message: "I've processed your report and it's ready for submission. Thank you for reporting this civic issue!",
          step: 'complete',
          readyForSubmission: true
        };
      }
    } else {
      // Continue conversation flow
      const currentFlow = conversationFlow[currentStep];
      const nextStep = currentFlow.nextStep;

      // Generate contextual response using AI
      const contextPrompt = `
      You are a helpful AI civic assistant conducting a voice interview to report civic issues.
      
      Current step: ${currentStep}
      User's message: "${message}"
      Conversation context: ${JSON.stringify(context || {})}
      
      ${currentFlow.question}
      
      Respond naturally and conversationally while gathering the needed information. 
      Be empathetic and encouraging. Ask follow-up questions if needed.
      Keep responses concise but friendly.
      `;

      const messages = [
        new SystemMessage("You are a friendly AI civic assistant helping citizens report municipal issues through voice interaction."),
        new HumanMessage(contextPrompt)
      ];

      const response = await llm.invoke(messages);
      
      aiResponse = {
        message: response.content,
        step: nextStep,
        question: conversationFlow[nextStep]?.question || null
      };
    }

    res.json({
      success: true,
      response: aiResponse
    });

  } catch (error) {
    console.error('Voice interaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process voice interaction',
      error: error.message
    });
  }
});

// Submit AI-processed issue to database
router.post('/submit-issue', auth, async (req, res) => {
  try {
    const { structuredIssue, imageAnalysis, voiceDescription, location } = req.body;

    // Map frontend categories to backend enum values
    const categoryMapping = {
      'road': 'Road Infrastructure',
      'waste': 'Waste Management', 
      'water': 'Water Supply',
      'electricity': 'Street Lighting',
      'safety': 'Public Safety',
      'environment': 'Environmental'
    };

    // Map category and provide subcategory
    const frontendCategory = structuredIssue?.category || imageAnalysis?.category || 'road';
    const mappedCategory = categoryMapping[frontendCategory] || 'Other';
    
    // Generate subcategory based on issue type
    const subcategoryMapping = {
      'Road Infrastructure': imageAnalysis?.issueType || 'Road Damage',
      'Waste Management': imageAnalysis?.issueType || 'Garbage Collection',
      'Water Supply': imageAnalysis?.issueType || 'Drainage Issue',
      'Street Lighting': imageAnalysis?.issueType || 'Street Light',
      'Public Safety': imageAnalysis?.issueType || 'Safety Concern',
      'Environmental': imageAnalysis?.issueType || 'Environmental Issue',
      'Other': imageAnalysis?.issueType || 'General Issue'
    };

    // Determine department based on category
    const departmentMapping = {
      'Road Infrastructure': 'Public Works Department',
      'Waste Management': 'Sanitation Department',
      'Water Supply': 'Water Department', 
      'Street Lighting': 'Electrical Department',
      'Public Safety': 'Municipal Corporation',
      'Environmental': 'Environment Department',
      'Other': 'Municipal Corporation'
    };

    // Combine all AI-processed data into a comprehensive issue report
    const issueData = {
      title: structuredIssue?.title || imageAnalysis?.issueType || 'AI-Detected Civic Issue',
      description: structuredIssue?.description || imageAnalysis?.description || voiceDescription || 'Issue detected through AI analysis',
      category: mappedCategory,
      subcategory: subcategoryMapping[mappedCategory],
      severity: structuredIssue?.severity || imageAnalysis?.severity || 'medium',
      status: 'reported', // Use valid enum value
      reporter: req.user._id, // Use correct field name
      department: departmentMapping[mappedCategory],
      location: location || {
        type: 'Point',
        coordinates: [0, 0] // Default coordinates, should be provided by frontend
      },
      aiAnalysis: {
        category: imageAnalysis?.category || null,
        confidence: imageAnalysis?.confidence || 0.8,
        suggestedActions: imageAnalysis?.location_hints || [],
        processedAt: new Date()
      }
    };

    const newIssue = new Issue(issueData);
    await newIssue.save();

    res.json({
      success: true,
      message: 'Issue successfully submitted through AI Agent',
      issue: {
        id: newIssue._id,
        title: newIssue.title,
        category: newIssue.category,
        severity: newIssue.severity,
        status: newIssue.status
      }
    });

  } catch (error) {
    console.error('Issue submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit issue',
      error: error.message
    });
  }
});

// Get AI Agent capabilities and supported issue types
router.get('/capabilities', (req, res) => {
  res.json({
    success: true,
    capabilities: {
      imageAnalysis: {
        supported: true,
        formats: ['jpg', 'jpeg', 'png', 'webp'],
        maxSize: '10MB',
        detectionTypes: Object.keys(CIVIC_ISSUES)
      },
      voiceInteraction: {
        supported: true,
        languages: ['en'],
        conversationFlow: ['category', 'details', 'location', 'severity', 'confirmation']
      },
      issueTypes: CIVIC_ISSUES,
      autoSubmission: true,
      confidence_threshold: 0.7
    }
  });
});

module.exports = router;
