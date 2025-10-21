const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check for token in cookies
    if (!token && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from token
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'No user found with this token'
        });
      }

      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'User account is deactivated'
        });
      }

      if (user.isBlocked) {
        return res.status(401).json({
          success: false,
          message: `User account is blocked: ${user.blockedReason || 'No reason provided'}`
        });
      }

      req.user = user;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        
        if (user && user.isActive && !user.isBlocked) {
          req.user = user;
        }
      } catch (error) {
        // Token is invalid, but we don't fail the request
        console.log('Invalid token in optional auth:', error.message);
      }
    }

    next();
  } catch (error) {
    next();
  }
};

// Rate limiting for specific routes
const rateLimit = require('express-rate-limit');

const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Specific rate limits
const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many authentication attempts, please try again later'
);

const reportRateLimit = createRateLimit(
  60 * 1000, // 1 minute
  3, // 3 reports per minute
  'Too many issue reports, please wait before submitting another'
);

const apiRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests per 15 minutes
  'Too many API requests, please try again later'
);

// Check if user is verified
const requireVerification = (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email address to access this feature'
    });
  }
  next();
};

// Check if user can access specific ward data
const checkWardAccess = (req, res, next) => {
  const userWard = req.user.ward;
  const requestedWard = req.params.ward || req.body.ward || req.query.ward;

  // Super admin and department heads can access all wards
  if (['super_admin', 'department_head'].includes(req.user.role)) {
    return next();
  }

  // Municipal staff can access their assigned ward
  if (req.user.role === 'municipal_staff' && userWard === requestedWard) {
    return next();
  }

  // Citizens can only access their own ward data
  if (req.user.role === 'citizen' && userWard === requestedWard) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'You do not have permission to access this ward data'
  });
};

// Check if user can access specific issue
const checkIssueAccess = async (req, res, next) => {
  try {
    const Issue = require('../models/Issue');
    const issueId = req.params.id;
    
    if (!issueId) {
      return res.status(400).json({
        success: false,
        message: 'Issue ID is required'
      });
    }

    const issue = await Issue.findById(issueId);
    
    if (!issue) {
      return res.status(404).json({
        success: false,
        message: 'Issue not found'
      });
    }

    // Super admin can access all issues
    if (req.user.role === 'super_admin') {
      req.issue = issue;
      return next();
    }

    // Department heads can access issues in their department
    if (req.user.role === 'department_head' && issue.department === req.user.department) {
      req.issue = issue;
      return next();
    }

    // Municipal staff can access all issues
    if (req.user.role === 'municipal_staff') {
      req.issue = issue;
      return next();
    }

    // Citizens can access their own issues or public issues in their ward
    if (req.user.role === 'citizen' && 
        (issue.reporter.toString() === req.user._id.toString() || 
         issue.location.ward === req.user.ward)) {
      req.issue = issue;
      return next();
    }

    return res.status(403).json({
      success: false,
      message: 'You do not have permission to access this issue'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error in issue access check'
    });
  }
};

module.exports = {
  protect,
  authorize,
  optionalAuth,
  authRateLimit,
  reportRateLimit,
  apiRateLimit,
  requireVerification,
  checkWardAccess,
  checkIssueAccess
};
