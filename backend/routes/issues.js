const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Issue = require('../models/Issue');
const MunicipalAssignment = require('../models/MunicipalAssignment');
const User = require('../models/User');
const { protect, authorize, optionalAuth, checkIssueAccess } = require('../middleware/auth');
const { uploadImages, uploadVideos, handleUploadError } = require('../middleware/upload');
const { analyzeIssueWithAI } = require('../utils/aiIntegration');
const { sendNotification, sendEmail } = require('../utils/notifications');
const { getAutomatedRouting, generateAreaCode } = require('../utils/locationClustering');

// Department to category mapping for authorization
const DEPARTMENT_CATEGORIES = {
  'Public Works': ['Road Infrastructure'],
  'Water Department': ['Water Supply'],
  'Sanitation': ['Waste Management'],
  'Electricity Board': ['Street Lighting'],
  'Police Department': ['Public Safety'],
  'Environment Department': ['Environmental'],
  'Transport Authority': ['Transportation'],
  'Health Department': ['Healthcare'],
  'Education Department': ['Education'],
  'General Administration': ['Other']
};

/**
 * Check if a user can update an issue of a specific category
 * @param {string} userRole - User's role
 * @param {string} userDepartment - User's department
 * @param {string} issueCategory - Issue category to check
 * @returns {boolean} - Whether user can update this category
 */
const canUserUpdateCategory = (userRole, userDepartment, issueCategory) => {
  // Citizens cannot update issues (only submit)
  if (userRole === 'citizen') {
    return false;
  }
  
  // Super admins can update any category
  if (userRole === 'super_admin') {
    return true;
  }
  
  // Department heads can update any category (cross-department coordination)
  if (userRole === 'department_head') {
    return true;
  }
  
  // Municipal staff can only update issues in their department's categories
  if (userRole === 'municipal_staff' && userDepartment) {
    const departmentCategories = DEPARTMENT_CATEGORIES[userDepartment];
    return departmentCategories && departmentCategories.includes(issueCategory);
  }
  
  return false;
};

const router = express.Router();

// @desc    Get all issues
// @route   GET /api/issues
// @access  Public
router.get('/', [
  optionalAuth,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isIn([
    'Road Infrastructure', 'Water Supply', 'Waste Management',
    'Street Lighting', 'Public Safety', 'Environmental',
    'Transportation', 'Healthcare', 'Education', 'Other'
  ]).withMessage('Invalid category'),
  query('status').optional().isIn(['reported', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected']).withMessage('Invalid status'),
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  query('ward').optional().isString().withMessage('Ward must be a string'),
  query('city').optional().isString().withMessage('City must be a string'),
  query('assignedTo').optional().isString().withMessage('assignedTo must be a string user id'),
  query('sortBy').optional().isIn(['createdAt', 'votes.up', 'priority', 'severity']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc')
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

    const {
      page = 1,
      limit = 20,
      category,
      status,
      severity,
      ward,
      city,
      assignedTo,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter object
    const filter = {};

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (ward) filter['location.ward'] = ward;
    if (city) filter['location.city'] = city;
    if (assignedTo) filter.assignedTo = assignedTo === 'null' ? null : assignedTo;

    // Access control based on user role
    if (req.user) {
      console.log('User details:', {
        role: req.user.role,
        department: req.user.department,
        name: req.user.name
      });
      
      // Citizens can only see issues in their ward
      if (req.user.role === 'citizen' && !ward) {
        filter['location.ward'] = req.user.ward;
      }
      
      // Municipal staff can only see issues in their department
      if (req.user.role === 'municipal_staff' && req.user.department) {
        filter.department = req.user.department;
        console.log(`Filtering issues for municipal_staff department: ${req.user.department}`);
      }
      
      // Department heads can see ALL issues (no department filter)
      if (req.user.role === 'department_head') {
        console.log('Department head - showing ALL issues');
        // No filter applied for department heads
      }
      
      // Super admins can see all issues (no filter applied)
      if (req.user.role === 'super_admin') {
        console.log('Super admin - showing all issues');
      }
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    console.log('Final filter applied:', filter);
    
    // Debug: Check all issues in database
    const allIssues = await Issue.find({}).select('title department category location citizenTicketId issueTicketId');
    console.log('All issues in database:', allIssues.map(i => ({
      title: i.title,
      department: i.department,
      category: i.category,
      hasNoDepartment: !i.department,
      hasCoordinates: !!(i.location?.coordinates && i.location.coordinates.length === 2),
      coordinates: i.location?.coordinates,
      citizenTicketId: i.citizenTicketId,
      issueTicketId: i.issueTicketId,
      ticketType: i.citizenTicketId ? 'Manual' : (i.issueTicketId ? 'System' : 'AI')
    })));
    
    // Count issues without departments
    const issuesWithoutDept = allIssues.filter(i => !i.department);
    console.log(`Found ${issuesWithoutDept.length} issues without department field`);
    
    const issues = await Issue.find(filter)
      .populate('reporter', 'name avatar')
      .populate('assignedTo', 'name avatar')
      .populate('comments.user', 'name avatar')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Issue.countDocuments(filter);
    console.log(`Found ${total} issues matching filter, returning ${issues.length} issues`);
    
    // Debug: Log returned issues with coordinates
    console.log('Returned issues:', issues.map(i => ({
      title: i.title,
      hasCoordinates: !!(i.location?.coordinates && i.location.coordinates.length === 2),
      coordinates: i.location?.coordinates,
      citizenTicketId: i.citizenTicketId,
      issueTicketId: i.issueTicketId,
      ticketType: i.citizenTicketId ? 'Manual' : (i.issueTicketId ? 'System' : 'AI')
    })));

    res.json({
      success: true,
      data: {
        issues,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get issues error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting issues'
    });
  }
});

// @desc    Seed mock in-progress issues for current user's department (DEV ONLY)
// @route   POST /api/issues/seed-inprogress
// @access  Private (municipal_staff, department_head, super_admin)
router.post('/seed-inprogress', protect, authorize('municipal_staff', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const user = req.user;
    // Pick a category based on department
    const dept = user.department || 'General Administration';
    const categoryByDept = {
      'Public Works': 'Road Infrastructure',
      'Water Department': 'Water Supply',
      'Sanitation': 'Waste Management',
      'Electricity Board': 'Street Lighting',
      'Police Department': 'Public Safety',
      'Environment Department': 'Environmental',
      'Transport Authority': 'Transportation',
      'Health Department': 'Healthcare',
      'Education Department': 'Education',
      'General Administration': 'Other'
    };
    const category = categoryByDept[dept] || 'Other';

    const items = [];
    for (let i = 1; i <= 5; i++) {
      const now = Date.now();
      const citizenTicketId = `CIT-SEED-${now}-${i}`;
      const issueTicketId = `ISS-SEED-${now}-${i}`;
      const issue = await Issue.create({
        title: `${category} Mock Issue #${i}`,
        description: `Seeded in-progress issue #${i} for ${dept}.`,
        category,
        subcategory: 'General',
        severity: i % 2 === 0 ? 'medium' : 'high',
        status: 'in_progress',
        citizenTicketId,
        issueTicketId,
        location: {
          type: 'Point',
          coordinates: [78.4867 + i * 0.001, 17.385 + i * 0.001],
          city: 'Hyderabad'
        },
        images: [],
        videos: [],
        reporter: user._id,
        reporterName: user.name,
        reporterEmail: user.email,
        userEmail: user.email,
        isAnonymous: false,
        department: dept,
        assignedTo: user._id
      });
      items.push(issue);
    }

    res.json({ success: true, message: 'Seeded in-progress issues', count: items.length });
  } catch (error) {
    console.error('Seed in-progress error:', error);
    res.status(500).json({ success: false, message: 'Failed to seed in-progress issues' });
  }
});

// @desc    Track issue by ticket id (public)
// @route   GET /api/issues/track/:token
// @access  Public
router.get('/track/:token', async (req, res) => {
  try {
    const { token } = req.params;
    // Build a safe OR query; include _id only if token looks like a Mongo ObjectId
    const or = [
      { issueTicketId: token },
      { citizenTicketId: token }
    ];
    const isObjectId = /^[a-fA-F0-9]{24}$/.test(token);
    if (isObjectId) {
      or.push({ _id: token });
    }
    const issue = await Issue.findOne({ $or: or })
      .select('title category department status severity issueTicketId citizenTicketId location updatedAt createdAt');

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found for this token' });
    }

    return res.json({
      success: true,
      data: {
        token: issue.issueTicketId || issue.citizenTicketId || String(issue._id),
        title: issue.title,
        category: issue.category,
        department: issue.department,
        severity: issue.severity,
        status: issue.status,
        updatedAt: issue.updatedAt,
        createdAt: issue.createdAt,
        location: issue.location
      }
    });
  } catch (error) {
    console.error('Track issue error:', error);
    return res.status(500).json({ success: false, message: 'Server error tracking issue' });
  }
});

// @desc    Update issue (status, assignee, note)
// @route   PATCH /api/issues/:id
// @access  Private (municipal_staff, department_head, super_admin)
router.patch('/:id', [
  protect,
  authorize('municipal_staff', 'department_head', 'super_admin'),
  body('status').optional().isIn(['reported','assigned','in_progress','resolved','closed','rejected']).withMessage('Invalid status'),
  body('assignedTo').optional().custom(v => v === null || typeof v === 'string').withMessage('assignedTo must be a string or null'),
  body('note').optional().isString().isLength({ max: 500 }).withMessage('Note too long')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
    }

    const issueId = req.params.id;
    const issue = await Issue.findById(issueId);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    // Municipal staff can only update issues in their department based on category
    console.log('Update issue authorization check:', {
      userRole: req.user.role,
      userDepartment: req.user.department,
      issueCategory: issue.category,
      issueDepartment: issue.department,
      issueId: issue._id,
      issueTitle: issue.title
    });
    
    if (req.user.role === 'municipal_staff') {
      // Check if user's department can handle this issue category
      const canUserHandleCategory = canUserUpdateCategory(req.user.role, req.user.department, issue.category);
      if (!canUserHandleCategory) {
        console.log('Authorization failed: User department cannot handle this category');
        return res.status(403).json({ 
          success: false, 
          message: `Not authorized to update this issue. Your department: ${req.user.department}, Issue category: ${issue.category}` 
        });
      }
    }

    const updates = {};
    if (typeof req.body.status === 'string') updates.status = req.body.status;
    if (typeof req.body.assignedTo === 'string' || req.body.assignedTo === null) {
      updates.assignedTo = req.body.assignedTo || null;
    }
    
    console.log('Issue update request:', {
      issueId,
      requestBody: req.body,
      updates,
      currentStatus: issue.status,
      newStatus: updates.status
    });

    const timelineEntry = {
      status: updates.status || issue.status,
      description: typeof req.body.note === 'string' && req.body.note.trim() ? req.body.note.trim() : undefined,
      updatedBy: req.user._id,
      updatedAt: new Date()
    };

    const prevStatus = issue.status;
    const updated = await Issue.findByIdAndUpdate(
      issueId,
      { $set: updates, $push: { timeline: timelineEntry } },
      { new: true }
    );

    // Track/update municipal staff assignment collection
    try {
      // If assignee set, upsert the staff-issue record
      if (typeof req.body.assignedTo === 'string' && req.body.assignedTo) {
        await MunicipalAssignment.findOneAndUpdate(
          { staff: req.body.assignedTo, issue: updated._id },
          {
            $set: {
              status: updates.status || prevStatus,
              department: updated.department,
              note: typeof req.body.note === 'string' ? req.body.note : undefined,
              updatedBy: req.user._id,
              lastUpdatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
      }
      // If status changed, reflect in all staff assignment records linked to this issue
      if (updates.status && updates.status !== prevStatus) {
        await MunicipalAssignment.updateMany(
          { issue: updated._id },
          { $set: { status: updates.status, lastUpdatedAt: new Date(), updatedBy: req.user._id } }
        );
      }
    } catch (assignErr) {
      console.warn('MunicipalAssignment upsert/update failed:', assignErr?.message || assignErr);
    }

    // On resolved, fire a concise notification/email
    try {
      if (updates.status && updates.status !== prevStatus && updates.status === 'resolved') {
        const tokenId = updated.issueTicketId || updated.citizenTicketId || String(updated._id);
        const message = `Issue ${tokenId} has been resolved.`;
        await sendNotification({ type: 'issue_update', issueId: updated._id, message });
        if (updated.reporterEmail) {
          await sendEmail({
            email: updated.reporterEmail,
            subject: `Issue ${tokenId} Resolved`,
            template: 'issueUpdate',
            data: {
              issueTitle: updated.title,
              status: 'Resolved',
              updateMessage: message,
              updatedBy: req.user.name || 'Municipal Staff',
              issueUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/issues/${updated._id}`,
              userName: updated.reporterName || 'Citizen'
            }
          });
        }
      }
    } catch (notifyErr) {
      console.warn('Resolved notify/email failed:', notifyErr?.message || notifyErr);
    }

    console.log('Issue successfully updated:', {
      issueId: updated._id,
      oldStatus: prevStatus,
      newStatus: updated.status,
      updatedBy: req.user.name || req.user.email
    });
    
    return res.json({ success: true, message: 'Issue updated', data: { issue: updated } });
  } catch (error) {
    console.error('Update issue error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating issue' });
  }
});

// @desc    Get issue by ID
// @route   GET /api/issues/:id
// @access  Private
// Allow all authenticated users to view issue details
router.get('/:id', protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('reporter', 'name email')
      .populate('assignedTo', 'name email')
      .populate('comments.user', 'name avatar');

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: 'Issue not found'
      });
    }

    // Increment view count
    issue.views += 1;
    await issue.save();

    res.json({
      success: true,
      data: {
        issue
      }
    });
  } catch (error) {
    console.error('Get issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting issue'
    });
  }
});

// Helper to normalize UI category labels to schema enum
function normalizeCategoryLabel(label) {
  if (!label) return label;
  const key = String(label).toLowerCase().trim();
  const map = {
    'road': 'Road Infrastructure',
    'roads': 'Road Infrastructure',
    'water': 'Water Supply',
    'waste': 'Waste Management',
    'garbage': 'Waste Management',
    'street light': 'Street Lighting',
    'street lights': 'Street Lighting',
    'lighting': 'Street Lighting',
    'safety': 'Public Safety',
    'environment': 'Environmental',
    'transport': 'Transportation',
    'transportation': 'Transportation',
    'health': 'Healthcare',
    'healthcare': 'Healthcare',
    'education': 'Education',
    'other': 'Other'
  };
  return map[key] || label;
}

// @desc    Create new issue
// @route   POST /api/issues
// @access  Private
router.post('/', [
  protect,
  // Use a single multer middleware to avoid exhausting the stream
  uploadImages.array('images', 5),
  handleUploadError,
  body('title')
    .customSanitizer((v, { req }) => v || `Issue report - ${normalizeCategoryLabel(req.body.category || req.body.issueType || 'Other')}`)
    .trim()
    .isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters'),
  body('category').customSanitizer((v, { req }) => normalizeCategoryLabel(v || req.body.issueType)).isIn([
    'Road Infrastructure', 'Water Supply', 'Waste Management',
    'Street Lighting', 'Public Safety', 'Environmental',
    'Transportation', 'Healthcare', 'Education', 'Other'
  ]).withMessage('Invalid category'),
  body('subcategory').optional().isString().withMessage('Subcategory must be a string'),
  body('severity').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid severity'),
  body('location.coordinates')
    .customSanitizer((v, { req }) => {
      // Prefer explicit coordinates if provided correctly
      if (Array.isArray(v) && v.length === 2) return v;
      // Accept currentLocation as string "lat, lng" or "lng, lat"
      const cl = req.body.currentLocation || req.body.location;
      if (typeof cl === 'string') {
        const parts = cl.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
        if (parts.length === 2) {
          // Assume input string is "lat, lng"; convert to [lng, lat]
          return [parts[1], parts[0]];
        }
      }
      // Accept object with lat/lng
      if (cl && typeof cl === 'object') {
        const lat = cl.lat ?? cl.latitude ?? (cl.coords && cl.coords.lat);
        const lng = cl.lng ?? cl.longitude ?? (cl.coords && cl.coords.lng);
        if (typeof lat === 'number' && typeof lng === 'number') {
          return [lng, lat];
        }
      }
      return v;
    })
    .isArray({ min: 2, max: 2 }).withMessage('Coordinates must be an array of 2 numbers'),
  body('location.address').optional().isString().withMessage('Address must be a string'),
  body('location.ward').optional().isString().withMessage('Ward must be a string'),
  body('location.city').optional().isString().withMessage('City must be a string'),
  body('location.state').optional().isString().withMessage('State must be a string'),
  body('location.pincode').optional().matches(/^\d{6}$/).withMessage('Pincode must be 6 digits'),
  body('image').optional().isString().withMessage('Image must be a string URL or data'),
  body('isAnonymous').optional().isBoolean().withMessage('isAnonymous must be boolean')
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

    const {
      title,
      description,
      category,
      subcategory,
      severity = 'medium',
      location,
      isAnonymous = false
    } = req.body;

    // Validate that user can submit issues in this category
    if (!canUserSubmitCategory(req.user.role, req.user.department, category)) {
      return res.status(403).json({
        success: false,
        message: `You are not authorized to submit issues in the ${category} category. This category is handled by the ${getDepartmentByCategory(category)} department.`
      });
    }

    // Ensure subcategory has a default value
    const finalSubcategory = subcategory || 'General';

    // Build final location from either provided location.coordinates or currentLocation string
    let coordinates = Array.isArray(location?.coordinates) ? location.coordinates : null;
    if (!coordinates) {
      const cl = req.body.currentLocation;
      if (typeof cl === 'string') {
        const parts = cl.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
        if (parts.length === 2) {
          // currentLocation is "lat, lng" -> convert to [lng, lat]
          coordinates = [parts[1], parts[0]];
        }
      }
    }

    if (!coordinates || coordinates.length !== 2) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or missing location. Please provide currentLocation or location.coordinates'
      });
    }

    const finalLocation = {
      type: 'Point',
      coordinates,
      address: location?.address,
      ward: location?.ward,
      city: location?.city,
      state: location?.state,
      pincode: location?.pincode
    };

    // Duplicate detection temporarily disabled to avoid geospatial index requirement
    // TODO: Re-enable after creating proper geospatial index in production

    // Process uploaded files
    const images = [];
    const videos = [];

    // Files via multipart
    console.log('req.files:', req.files);
    console.log('req.files type:', typeof req.files);
    console.log('req.files is array:', Array.isArray(req.files));
    
    if (req.files) {
      // When using array('images'), req.files is an array
      if (Array.isArray(req.files)) {
        req.files.forEach(file => {
          console.log('Processing file:', {
            filename: file.filename,
            originalname: file.originalname,
            path: file.path,
            destination: file.destination,
            mimetype: file.mimetype
          });
          
          let imageUrl;
          if (file.path) {
            // For Cloudinary, use the secure_url if available, otherwise construct URL
            if (file.secure_url) {
              imageUrl = file.secure_url;
            } else {
              // For disk storage, construct the URL
              const baseUrl = `${req.protocol}://${req.get('host')}`;
              imageUrl = `${baseUrl}/${file.path.replace(/\\/g, '/')}`;
            }
          }
          
          if (imageUrl) {
            images.push({ 
              url: imageUrl, 
              publicId: file.public_id || file.filename, 
              caption: file.originalname 
            });
          }
        });
      } else {
        // When using fields(), files would be an object with keys like images/videos
        if (req.files.images) {
          req.files.images.forEach(file => {
            console.log('Processing image file:', {
              filename: file.filename,
              originalname: file.originalname,
              path: file.path,
              destination: file.destination,
              mimetype: file.mimetype
            });
            
            let imageUrl;
            if (file.path) {
              // For Cloudinary, use the secure_url if available, otherwise construct URL
              if (file.secure_url) {
                imageUrl = file.secure_url;
              } else {
                // For disk storage, construct the URL
                const baseUrl = `${req.protocol}://${req.get('host')}`;
                imageUrl = `${baseUrl}/${file.path.replace(/\\/g, '/')}`;
              }
            }
            
            if (imageUrl) {
              images.push({ 
                url: imageUrl, 
                publicId: file.public_id || file.filename, 
                caption: file.originalname 
              });
            }
          });
        }
        if (req.files.videos) {
          req.files.videos.forEach(file => {
            console.log('Processing video file:', {
              filename: file.filename,
              originalname: file.originalname,
              path: file.path,
              destination: file.destination,
              mimetype: file.mimetype
            });
            
            let videoUrl;
            if (file.path) {
              // For Cloudinary, use the secure_url if available, otherwise construct URL
              if (file.secure_url) {
                videoUrl = file.secure_url;
              } else {
                // For disk storage, construct the URL
                const baseUrl = `${req.protocol}://${req.get('host')}`;
                videoUrl = `${baseUrl}/${file.path.replace(/\\/g, '/')}`;
              }
            }
            
            if (videoUrl) {
              videos.push({ 
                url: videoUrl, 
                publicId: file.public_id || file.filename, 
                caption: file.originalname 
              });
            }
          });
        }
      }
    }

    // Image(s) via JSON body
    if (req.body.image && typeof req.body.image === 'string') {
      images.push({ url: req.body.image });
    }
    if (Array.isArray(req.body.images)) {
      req.body.images.forEach(u => {
        if (typeof u === 'string') images.push({ url: u });
      });
    }

    // Get automated routing information
    const [lat, lng] = [coordinates[1], coordinates[0]]; // Convert from [lng, lat] to lat, lng
    const routing = await getAutomatedRouting(category, lat, lng);
    const areaCode = generateAreaCode(lat, lng);

    // Create issue with automated routing and clustering info
    const issueData = {
      title,
      description,
      category,
      subcategory: finalSubcategory,
      severity,
      location: finalLocation,
      images,
      videos,
      reporter: req.user._id,
      reporterName: req.user.name,
      reporterEmail: req.user.email,
      userEmail: req.user.email,
      isAnonymous,
      department: routing.primaryDepartment,
      status: req.body.status || 'reported',
      citizenTicketId: req.body.citizenTicketId,
      issueTicketId: req.body.issueTicketId,
      // Clustering and routing fields
      areaCode: areaCode,
      routingInfo: {
        suggestedDepartment: routing.primaryDepartment,
        routingReason: routing.routingReason,
        isHighVolumeArea: routing.isHighVolumeArea,
        nearbyIssuesCount: routing.nearbyIssuesCount
      }
    };

    console.log('Creating issue with images:', images);
    const issue = await Issue.create(issueData);
    console.log('Created issue with images:', issue.images);

    // AI Analysis
    try {
      const aiAnalysis = await analyzeIssueWithAI({
        title,
        description,
        category,
        images: images.map(img => img.url),
        location
      });

      issue.aiAnalysis = aiAnalysis;
      await issue.save();
    } catch (aiError) {
      console.error('AI analysis failed:', aiError);
      // Continue without AI analysis
    }

    // Add to timeline
    issue.timeline.push({
      status: 'reported',
      description: 'Issue reported',
      updatedBy: req.user._id,
      updatedAt: new Date()
    });

    await issue.save();

    // Award points to reporter
    try {
      await req.user.addPoints(10);
    } catch (pointsError) {
      console.error('Failed to award points:', pointsError);
      // Continue without failing the issue creation
    }

    // Send notifications to relevant staff
    try {
      await sendNotification({
        type: 'new_issue',
        issueId: issue._id,
        department: issue.department,
        severity: issue.severity
      });
    } catch (notificationError) {
      console.error('Failed to send notification:', notificationError);
      // Continue without failing the issue creation
    }

    // Populate the issue for response
    await issue.populate('reporter', 'name avatar');

    res.status(201).json({
      success: true,
      message: 'Issue reported successfully',
      data: {
        issue
      }
    });
  } catch (error) {
    console.error('Create issue error:', error);
    console.error('Error details:', error.message);
    console.error('Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Server error creating issue',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Update issue
// @route   PUT /api/issues/:id
// @access  Private
router.put('/:id', [
  protect,
  checkIssueAccess,
  body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be between 10 and 2000 characters'),
  body('status').optional().isIn(['reported', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected']).withMessage('Invalid status'),
  body('priority').optional().isInt({ min: 1, max: 5 }).withMessage('Priority must be between 1 and 5')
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

    const allowedUpdates = ['title', 'description', 'status', 'priority', 'assignedTo'];
    const updates = {};

    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Check if user can update this field
    if (updates.status && !['super_admin', 'department_head', 'municipal_staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update issue status'
      });
    }

    if (updates.assignedTo && !['super_admin', 'department_head'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to assign issues'
      });
    }

    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('reporter', 'name avatar')
     .populate('assignedTo', 'name avatar');

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: 'Issue not found'
      });
    }

    res.json({
      success: true,
      message: 'Issue updated successfully',
      data: {
        issue
      }
    });
  } catch (error) {
    console.error('Update issue error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating issue'
    });
  }
});

// @desc    Vote on issue
// @route   POST /api/issues/:id/vote
// @access  Private
router.post('/:id/vote', [
  protect,
  body('vote').isIn(['up', 'down']).withMessage('Vote must be up or down')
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

    const { vote } = req.body;
    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: 'Issue not found'
      });
    }

    await issue.addVote(req.user._id, vote);

    // Award points for voting
    await req.user.addPoints(2);

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      data: {
        votes: issue.votes
      }
    });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error recording vote'
    });
  }
});

// @desc    Add comment to issue
// @route   POST /api/issues/:id/comments
// @access  Private
router.post('/:id/comments', [
  protect,
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be between 1 and 1000 characters'),
  body('isOfficial').optional().isBoolean().withMessage('isOfficial must be boolean')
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

    const { content, isOfficial = false } = req.body;

    // Check if user can make official comments
    if (isOfficial && !['super_admin', 'department_head', 'municipal_staff'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to make official comments'
      });
    }

    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({
        success: false,
        message: 'Issue not found'
      });
    }

    await issue.addComment(req.user._id, content, isOfficial);

    // Award points for commenting
    await req.user.addPoints(5);

    // Populate the updated issue
    await issue.populate('comments.user', 'name avatar');

    res.json({
      success: true,
      message: 'Comment added successfully',
      data: {
        comments: issue.comments
      }
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding comment'
    });
  }
});

// @desc    Get issue statistics
// @route   GET /api/issues/stats/overview
// @access  Public
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await Issue.getStats();
    const categoryStats = await Issue.getCategoryStats();

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          total: 0,
          resolved: 0,
          inProgress: 0,
          reported: 0
        },
        categories: categoryStats
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting statistics'
    });
  }
});

// @desc    Get nearby issues
// @route   GET /api/issues/nearby
// @access  Public
router.get('/nearby', [
  query('longitude').isFloat().withMessage('Longitude must be a number'),
  query('latitude').isFloat().withMessage('Latitude must be a number'),
  query('radius').optional().isInt({ min: 100, max: 5000 }).withMessage('Radius must be between 100 and 5000 meters')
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

    const { longitude, latitude, radius = 1000 } = req.query;

    const issues = await Issue.findNearby(parseFloat(longitude), parseFloat(latitude), parseInt(radius));

    res.json({
      success: true,
      data: {
        issues
      }
    });
  } catch (error) {
    console.error('Get nearby issues error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting nearby issues'
    });
  }
});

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

// Helper function to validate if user can submit issues in a category
function canUserSubmitCategory(userRole, userDepartment, category) {
  // Citizens can submit any category
  if (userRole === 'citizen') {
    return true;
  }
  
  // Super admins can submit any category
  if (userRole === 'super_admin') {
    return true;
  }
  
  // Staff and department heads should only submit issues in their department
  if ((userRole === 'municipal_staff' || userRole === 'department_head') && userDepartment) {
    const expectedDepartment = getDepartmentByCategory(category);
    return userDepartment === expectedDepartment;
  }
  
  return false;
}

// Migration route to fix existing issues without departments
router.post('/migrate-departments', protect, authorize('super_admin'), async (req, res) => {
  try {
    console.log('Starting department migration...');
    
    // Find all issues without department
    const issuesWithoutDept = await Issue.find({ 
      $or: [
        { department: { $exists: false } },
        { department: null },
        { department: '' }
      ]
    });
    
    console.log(`Found ${issuesWithoutDept.length} issues without department`);
    
    let updated = 0;
    for (const issue of issuesWithoutDept) {
      const department = getDepartmentByCategory(issue.category);
      await Issue.findByIdAndUpdate(issue._id, { department });
      updated++;
      console.log(`Updated issue "${issue.title}" with department: ${department}`);
    }
    
    res.json({
      success: true,
      message: `Successfully updated ${updated} issues with department information`,
      updated
    });
  } catch (error) {
    console.error('Migration error:', error);
    res.status(500).json({
      success: false,
      message: 'Migration failed',
      error: error.message
    });
  }
});

module.exports = router;
