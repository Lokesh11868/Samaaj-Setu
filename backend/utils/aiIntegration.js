let GoogleGenerativeAI = null;
try {
  ({ GoogleGenerativeAI } = require('@google/generative-ai'));
} catch (e) {
  console.warn('[aiIntegration] @google/generative-ai not installed. Using fallback AI.');
}
const axios = require('axios');

// Initialize Gemini AI if available and key provided
const hasGemini = !!GoogleGenerativeAI && !!process.env.GOOGLE_GEMINI_API_KEY;
const genAI = hasGemini ? new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY) : null;

// @desc    Analyze issue with AI
// @route   POST /api/ai/analyze-issue
// @access  Private
const analyzeIssueWithAI = async (issueData) => {
  try {
    if (!hasGemini) {
      // Fallback response when AI SDK/key unavailable
      return {
        category: issueData.category,
        confidence: 0.3,
        suggestedActions: ['Investigate the issue', 'Assess damage', 'Plan resolution'],
        estimatedCost: 10000,
        estimatedTime: '1-2 weeks',
        severityScore: 0.5,
        department: getDepartmentByCategory(issueData.category),
        priority: 3,
        riskFactors: ['Unknown risk factors'],
        environmentalImpact: 'medium',
        publicSafety: 'medium',
        urgency: 'medium',
        processedAt: new Date(),
        note: 'Fallback analysis used (Gemini unavailable)'
      };
    }
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `
    Analyze this civic issue report and provide detailed insights:

    Title: ${issueData.title}
    Description: ${issueData.description}
    Category: ${issueData.category}
    Location: ${issueData.location.address}, ${issueData.location.ward}, ${issueData.location.city}

    Please provide analysis in the following JSON format:
    {
      "category": "refined category based on description",
      "confidence": 0.95,
      "suggestedActions": [
        "Action 1",
        "Action 2",
        "Action 3"
      ],
      "estimatedCost": 50000,
      "estimatedTime": "3-5 days",
      "severityScore": 0.8,
      "department": "suggested department",
      "priority": 1-5,
      "riskFactors": [
        "Risk factor 1",
        "Risk factor 2"
      ],
      "environmentalImpact": "low/medium/high",
      "publicSafety": "low/medium/high",
      "urgency": "low/medium/high/critical"
    }

    Consider:
    1. Severity based on public safety and environmental impact
    2. Appropriate department for resolution
    3. Realistic cost and time estimates
    4. Risk factors and safety concerns
    5. Environmental implications
    6. Community impact

    Respond only with valid JSON.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse JSON response
    const analysis = JSON.parse(text);

    // Validate and sanitize the response
    const sanitizedAnalysis = {
      category: analysis.category || issueData.category,
      confidence: Math.min(Math.max(analysis.confidence || 0.5, 0), 1),
      suggestedActions: Array.isArray(analysis.suggestedActions) ? analysis.suggestedActions.slice(0, 5) : [],
      estimatedCost: Math.max(analysis.estimatedCost || 0, 0),
      estimatedTime: analysis.estimatedTime || 'Unknown',
      severityScore: Math.min(Math.max(analysis.severityScore || 0.5, 0), 1),
      department: analysis.department || getDepartmentByCategory(issueData.category),
      priority: Math.min(Math.max(analysis.priority || 3, 1), 5),
      riskFactors: Array.isArray(analysis.riskFactors) ? analysis.riskFactors.slice(0, 3) : [],
      environmentalImpact: analysis.environmentalImpact || 'medium',
      publicSafety: analysis.publicSafety || 'medium',
      urgency: analysis.urgency || 'medium',
      processedAt: new Date()
    };

    return sanitizedAnalysis;
  } catch (error) {
    console.error('AI analysis error:', error);
    
    // Return fallback analysis
    return {
      category: issueData.category,
      confidence: 0.3,
      suggestedActions: ['Investigate the issue', 'Assess damage', 'Plan resolution'],
      estimatedCost: 10000,
      estimatedTime: '1-2 weeks',
      severityScore: 0.5,
      department: getDepartmentByCategory(issueData.category),
      priority: 3,
      riskFactors: ['Unknown risk factors'],
      environmentalImpact: 'medium',
      publicSafety: 'medium',
      urgency: 'medium',
      processedAt: new Date(),
      error: 'AI analysis failed, using fallback'
    };
  }
};

// @desc    Classify image with AI
// @desc    POST /api/ai/classify-image
// @access  Private
const classifyImageWithAI = async (imageUrl, context = '') => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `
    Analyze this civic issue image and provide classification:

    Context: ${context}

    Please analyze the image and provide:
    1. Issue type (pothole, broken streetlight, garbage, water leak, etc.)
    2. Severity level (low, medium, high, critical)
    3. Damage assessment
    4. Safety concerns
    5. Environmental impact

    Respond in JSON format:
    {
      "issueType": "specific issue type",
      "severity": "low/medium/high/critical",
      "damageAssessment": "description of damage",
      "safetyConcerns": ["concern1", "concern2"],
      "environmentalImpact": "low/medium/high",
      "confidence": 0.95,
      "recommendations": ["recommendation1", "recommendation2"]
    }
    `;

    // For now, we'll use text-based analysis since image analysis requires additional setup
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const analysis = JSON.parse(text);

    return {
      issueType: analysis.issueType || 'Unknown',
      severity: analysis.severity || 'medium',
      damageAssessment: analysis.damageAssessment || 'Damage assessment unavailable',
      safetyConcerns: Array.isArray(analysis.safetyConcerns) ? analysis.safetyConcerns : [],
      environmentalImpact: analysis.environmentalImpact || 'medium',
      confidence: Math.min(Math.max(analysis.confidence || 0.5, 0), 1),
      recommendations: Array.isArray(analysis.recommendations) ? analysis.recommendations : [],
      processedAt: new Date()
    };
  } catch (error) {
    console.error('Image classification error:', error);
    return {
      issueType: 'Unknown',
      severity: 'medium',
      damageAssessment: 'Unable to assess damage',
      safetyConcerns: [],
      environmentalImpact: 'medium',
      confidence: 0.1,
      recommendations: ['Manual inspection required'],
      processedAt: new Date(),
      error: 'Image classification failed'
    };
  }
};

// @desc    Generate AI chat response
// @desc    POST /api/ai/chat
// @access  Private
const generateChatResponse = async (message, context = {}, language = 'en') => {
  try {
    if (!hasGemini) {
      // Enhanced human-like fallback responses
      const lowerMessage = message.toLowerCase();
      const previousMessages = context.previousMessages || [];
      const userName = context.userName || 'there';
      
      // Greeting responses
      if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
        const greetings = [
          `Hello ${userName}! I'm here to help you with any civic issues. What's on your mind today?`,
          `Hi! Great to see you here. I'm your civic assistant - how can I make your community better today?`,
          `Hey! Ready to tackle some civic issues together? What can I help you with?`
        ];
        return { response: greetings[Math.floor(Math.random() * greetings.length)] };
      }
      
      // Thank you responses
      if (lowerMessage.includes('thank') || lowerMessage.includes('thanks')) {
        const thanks = [
          "You're very welcome! I'm always here when you need help with civic matters.",
          "Happy to help! That's what I'm here for - making our community better together.",
          "My pleasure! Feel free to reach out anytime you have civic concerns."
        ];
        return { response: thanks[Math.floor(Math.random() * thanks.length)] };
      }
      
      // Issue reporting with empathy
      if (lowerMessage.includes('report') || lowerMessage.includes('issue') || lowerMessage.includes('problem')) {
        const responses = [
          "I understand you want to report an issue. That's exactly what I'm here for! Can you tell me what's bothering you in your area?",
          "Thanks for being proactive about community issues! What problem have you noticed that needs attention?",
          "I appreciate you taking the time to report this. What's the issue you'd like to get resolved?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Road/pothole issues with understanding
      if (lowerMessage.includes('road') || lowerMessage.includes('pothole') || lowerMessage.includes('street')) {
        const responses = [
          "Road issues can be really frustrating, especially when they affect your daily commute. Which street or area is giving you trouble?",
          "I totally get how annoying potholes and road problems can be! Where exactly is this happening? I'll make sure it gets proper attention.",
          "Road maintenance is so important for everyone's safety. Can you share the specific location and describe what you're seeing?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Water issues with concern
      if (lowerMessage.includes('water') || lowerMessage.includes('leak') || lowerMessage.includes('supply')) {
        const responses = [
          "Water issues need immediate attention! Is this a leak, supply problem, or water quality concern? And where is it happening?",
          "Oh no, water problems can cause so much inconvenience. Tell me more about what's going on and the exact location.",
          "Water issues are definitely a priority. Can you describe what you're experiencing and where it's located?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Waste management with understanding
      if (lowerMessage.includes('garbage') || lowerMessage.includes('waste') || lowerMessage.includes('trash')) {
        const responses = [
          "Waste management issues affect everyone's quality of life. Is this about collection schedules, overflowing bins, or something else?",
          "I understand how frustrating waste problems can be for the whole neighborhood. What's the specific issue and where is it happening?",
          "Thanks for reporting this - proper waste management is crucial! Can you give me details about the problem and location?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Street lighting with safety concern
      if (lowerMessage.includes('light') || lowerMessage.includes('lamp') || lowerMessage.includes('dark')) {
        const responses = [
          "Street lighting is so important for safety, especially at night. Which area needs better lighting? Is it completely dark or just dim?",
          "I'm concerned about safety too when lighting isn't adequate. Can you tell me exactly where this is and what the lighting situation looks like?",
          "Good lighting makes everyone feel safer. Where is this happening, and are the lights completely out or just not working properly?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Help requests with enthusiasm
      if (lowerMessage.includes('help') || lowerMessage.includes('assist')) {
        const responses = [
          "I'd love to help! I'm here for all kinds of civic issues - reporting problems, tracking status, finding services, or just answering questions. What's on your mind?",
          "Absolutely! I can help you with reporting issues, checking on existing reports, finding municipal services, or anything else civic-related. What do you need?",
          "That's exactly what I'm here for! Whether it's reporting problems, getting updates, or finding the right department, I've got you covered. How can I assist?"
        ];
        return { response: responses[Math.floor(Math.random() * responses.length)] };
      }
      
      // Status/tracking with proactive help
      if (lowerMessage.includes('status') || lowerMessage.includes('track') || lowerMessage.includes('update')) {
        return { response: "I'd be happy to help you track your issue! Do you have an issue ID, or would you like me to help you find your recent reports? I can also guide you through checking your dashboard." };
      }
      
      // Default with personality
      const defaultResponses = [
        "I'm here to help make our community better! Whether it's reporting issues, tracking progress, or finding services, just let me know what you need.",
        "Hey! I'm your friendly civic assistant. I love helping people solve community problems. What's going on in your area that I can help with?",
        "Hi there! I'm passionate about helping citizens like you improve our community. What civic matter can I assist you with today?"
      ];
      
      return { response: defaultResponses[Math.floor(Math.random() * defaultResponses.length)] };
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const systemPrompt = `
    You are an AI assistant for the SIH2025 Samaaj Setu Platform. 
    You help citizens with civic issues, municipal services, and community engagement.
    
    Context: ${JSON.stringify(context)}
    Language: ${language}
    
    Guidelines:
    1. Be helpful, friendly, and professional
    2. Provide accurate information about civic services
    3. Guide users on how to report issues
    4. Explain municipal processes clearly
    5. Encourage community participation
    6. Respond in the requested language
    7. Keep responses concise but informative
    8. If you don't know something, admit it and suggest contacting support
    
    User message: ${message}
    `;

    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    const text = response.text();

    return {
      response: text,
      timestamp: new Date(),
      language: language,
      context: context
    };
  } catch (error) {
    console.error('Chat response error:', error);
    return {
      response: 'I apologize, but I\'m having trouble processing your request right now. Please try again later or contact our support team.',
      timestamp: new Date(),
      language: language,
      context: context,
      error: 'Chat response generation failed'
    };
  }
};

// @desc    Predict issue hotspots
// @desc    POST /api/ai/predict-hotspots
// @access  Private
const predictIssueHotspots = async (city, ward = null, timeFrame = '30d') => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `
    Based on historical civic issue data, predict potential issue hotspots for:
    City: ${city}
    Ward: ${ward || 'All wards'}
    Time Frame: ${timeFrame}
    
    Consider factors like:
    - Seasonal patterns (monsoon, summer, winter)
    - Infrastructure age and condition
    - Population density
    - Historical issue patterns
    - Weather conditions
    - Special events or festivals
    
    Provide predictions in JSON format:
    {
      "hotspots": [
        {
          "location": "specific area/landmark",
          "ward": "ward name",
          "coordinates": [longitude, latitude],
          "issueTypes": ["type1", "type2"],
          "probability": 0.85,
          "riskFactors": ["factor1", "factor2"],
          "recommendations": ["recommendation1", "recommendation2"]
        }
      ],
      "overallRisk": "low/medium/high",
      "preventiveMeasures": ["measure1", "measure2"],
      "confidence": 0.8
    }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const predictions = JSON.parse(text);

    return {
      hotspots: Array.isArray(predictions.hotspots) ? predictions.hotspots : [],
      overallRisk: predictions.overallRisk || 'medium',
      preventiveMeasures: Array.isArray(predictions.preventiveMeasures) ? predictions.preventiveMeasures : [],
      confidence: Math.min(Math.max(predictions.confidence || 0.5, 0), 1),
      generatedAt: new Date(),
      city: city,
      ward: ward,
      timeFrame: timeFrame
    };
  } catch (error) {
    console.error('Hotspot prediction error:', error);
    return {
      hotspots: [],
      overallRisk: 'medium',
      preventiveMeasures: ['Regular monitoring recommended'],
      confidence: 0.1,
      generatedAt: new Date(),
      city: city,
      ward: ward,
      timeFrame: timeFrame,
      error: 'Hotspot prediction failed'
    };
  }
};

// @desc    Generate resolution suggestions
// @desc    POST /api/ai/suggest-resolution
// @access  Private
const suggestResolution = async (issueData, historicalData = []) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `
    Suggest resolution steps for this civic issue:

    Issue Details:
    - Title: ${issueData.title}
    - Description: ${issueData.description}
    - Category: ${issueData.category}
    - Severity: ${issueData.severity}
    - Location: ${issueData.location.address}
    
    Historical Data: ${JSON.stringify(historicalData)}
    
    Provide detailed resolution suggestions in JSON format:
    {
      "steps": [
        {
          "step": 1,
          "action": "specific action",
          "description": "detailed description",
          "estimatedTime": "time required",
          "resources": ["resource1", "resource2"],
          "cost": 1000,
          "priority": "high/medium/low"
        }
      ],
      "totalEstimatedCost": 5000,
      "totalEstimatedTime": "2-3 days",
      "requiredResources": ["resource1", "resource2"],
      "riskMitigation": ["risk1", "risk2"],
      "successMetrics": ["metric1", "metric2"],
      "followUpActions": ["action1", "action2"]
    }
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const suggestions = JSON.parse(text);

    return {
      steps: Array.isArray(suggestions.steps) ? suggestions.steps : [],
      totalEstimatedCost: Math.max(suggestions.totalEstimatedCost || 0, 0),
      totalEstimatedTime: suggestions.totalEstimatedTime || 'Unknown',
      requiredResources: Array.isArray(suggestions.requiredResources) ? suggestions.requiredResources : [],
      riskMitigation: Array.isArray(suggestions.riskMitigation) ? suggestions.riskMitigation : [],
      successMetrics: Array.isArray(suggestions.successMetrics) ? suggestions.successMetrics : [],
      followUpActions: Array.isArray(suggestions.followUpActions) ? suggestions.followUpActions : [],
      generatedAt: new Date(),
      confidence: 0.8
    };
  } catch (error) {
    console.error('Resolution suggestion error:', error);
    return {
      steps: [
        {
          step: 1,
          action: 'Investigate issue',
          description: 'Conduct on-site investigation',
          estimatedTime: '1-2 hours',
          resources: ['Field staff'],
          cost: 500,
          priority: 'high'
        }
      ],
      totalEstimatedCost: 1000,
      totalEstimatedTime: '1-2 days',
      requiredResources: ['Field staff', 'Equipment'],
      riskMitigation: ['Safety protocols'],
      successMetrics: ['Issue resolved', 'Citizen satisfaction'],
      followUpActions: ['Quality check', 'Documentation'],
      generatedAt: new Date(),
      confidence: 0.3,
      error: 'Resolution suggestion failed'
    };
  }
};

// Helper function to determine department by category
function getDepartmentByCategory(category) {
  const departmentMap = {
    'Road Infrastructure': 'Public Works',
    'Water Supply': 'Water Department',
    'Waste Management': 'Sanitation',
    'Street Lighting': 'Electricity Board',
    'Public Safety': 'Police Department',
    'Environmental': 'Environment Department',
    'Transportation': 'Transport Authority',
    'Healthcare': 'Health Department',
    'Education': 'Education Department',
    'Other': 'General Administration'
  };

  return departmentMap[category] || 'General Administration';
}

module.exports = {
  analyzeIssueWithAI,
  classifyImageWithAI,
  generateChatResponse,
  predictIssueHotspots,
  suggestResolution
};
