const express = require('express');
const router = express.Router();
const CommunityPost = require('../models/CommunityPost');
const CommunityEvent = require('../models/CommunityEvent');
const User = require('../models/User');
const { protect: auth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/community/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// ============ COMMUNITY POSTS ============

// Get all community posts with pagination and filters
router.get('/posts', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      type,
      tags,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      userId
    } = req.query;

    const query = { isApproved: true };

    // Apply filters
    if (category) query.category = category;
    if (type) query.type = type;
    if (tags) query.tags = { $in: tags.split(',') };
    if (userId) query.author = userId;
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const posts = await CommunityPost.find(query)
      .populate('author', 'name email avatar')
      .populate('comments.author', 'name avatar')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await CommunityPost.countDocuments(query);

    // Add computed fields
    const postsWithStats = posts.map(post => ({
      ...post,
      likeCount: post.likes.length,
      commentCount: post.comments.length,
      shareCount: post.shares.length,
      isLiked: req.user ? post.likes.some(like => like.user.toString() === req.user.id) : false,
      userReaction: req.user ? post.likes.find(like => like.user.toString() === req.user.id)?.reaction : null
    }));

    res.json({
      success: true,
      posts: postsWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalPosts: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching community posts:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get single post by ID
router.get('/posts/:id', async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id)
      .populate('author', 'name email avatar')
      .populate('comments.author', 'name avatar')
      .populate('comments.replies.author', 'name avatar');

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Increment view count
    post.views += 1;
    await post.save();

    const postWithStats = {
      ...post.toObject(),
      likeCount: post.likes.length,
      commentCount: post.comments.length,
      shareCount: post.shares.length,
      isLiked: req.user ? post.isLikedBy(req.user.id) : false,
      userReaction: req.user ? post.getUserReaction(req.user.id) : null
    };

    res.json({ success: true, post: postWithStats });
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create new community post
router.post('/posts', auth, async (req, res) => {
  try {
    const {
      title,
      content,
      type,
      category,
      tags,
      location,
      metadata
    } = req.body;

    const images = req.files ? req.files.map(file => ({
      url: `/uploads/community/${file.filename}`,
      caption: ''
    })) : [];

    const post = new CommunityPost({
      title,
      content,
      author: req.user.id,
      type,
      category,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      images,
      location: location ? JSON.parse(location) : undefined,
      metadata: metadata ? JSON.parse(metadata) : undefined
    });

    await post.save();
    await post.populate('author', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update post
router.put('/posts/:id', auth, upload.array('images', 5), async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const {
      title,
      content,
      type,
      category,
      tags,
      location,
      metadata
    } = req.body;

    // Update fields
    if (title) post.title = title;
    if (content) post.content = content;
    if (type) post.type = type;
    if (category) post.category = category;
    if (tags) post.tags = tags.split(',').map(tag => tag.trim());
    if (location) post.location = JSON.parse(location);
    if (metadata) post.metadata = JSON.parse(metadata);

    // Handle new images
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => ({
        url: `/uploads/community/${file.filename}`,
        caption: ''
      }));
      post.images = [...post.images, ...newImages];
    }

    await post.save();
    await post.populate('author', 'name email avatar');

    res.json({
      success: true,
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete post
router.delete('/posts/:id', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await CommunityPost.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Like/Unlike post
router.post('/posts/:id/like', auth, async (req, res) => {
  try {
    const { reaction = 'like' } = req.body;
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const existingLikeIndex = post.likes.findIndex(
      like => like.user.toString() === req.user.id
    );

    if (existingLikeIndex > -1) {
      // Update existing reaction or remove if same
      if (post.likes[existingLikeIndex].reaction === reaction) {
        post.likes.splice(existingLikeIndex, 1);
      } else {
        post.likes[existingLikeIndex].reaction = reaction;
      }
    } else {
      // Add new like
      post.likes.push({ user: req.user.id, reaction });
    }

    await post.save();

    res.json({
      success: true,
      likeCount: post.likes.length,
      isLiked: post.isLikedBy(req.user.id),
      userReaction: post.getUserReaction(req.user.id)
    });
  } catch (error) {
    console.error('Error liking post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Add comment to post
router.post('/posts/:id/comments', auth, async (req, res) => {
  try {
    const { content } = req.body;
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const comment = {
      author: req.user.id,
      content,
      likes: [],
      replies: []
    };

    post.comments.push(comment);
    await post.save();
    await post.populate('comments.author', 'name avatar');

    const newComment = post.comments[post.comments.length - 1];

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment: newComment
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Reply to comment
router.post('/posts/:postId/comments/:commentId/reply', auth, async (req, res) => {
  try {
    const { content } = req.body;
    const post = await CommunityPost.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    const reply = {
      author: req.user.id,
      content,
      likes: []
    };

    comment.replies.push(reply);
    await post.save();
    await post.populate('comments.replies.author', 'name avatar');

    const newReply = comment.replies[comment.replies.length - 1];

    res.status(201).json({
      success: true,
      message: 'Reply added successfully',
      reply: newReply
    });
  } catch (error) {
    console.error('Error adding reply:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Share post
router.post('/posts/:id/share', auth, async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    // Check if user already shared
    const existingShare = post.shares.find(
      share => share.user.toString() === req.user.id
    );

    if (!existingShare) {
      post.shares.push({ user: req.user.id });
      await post.save();
    }

    res.json({
      success: true,
      shareCount: post.shares.length,
      message: 'Post shared successfully'
    });
  } catch (error) {
    console.error('Error sharing post:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ============ COMMUNITY EVENTS ============

// Get all events
router.get('/events', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      type,
      status = 'published',
      upcoming = false,
      location,
      search
    } = req.query;

    const query = { status };

    if (category) query.category = category;
    if (type) query.type = type;
    
    if (upcoming === 'true') {
      query.startDate = { $gte: new Date() };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Location-based search (within radius)
    if (location) {
      const [lng, lat, radius = 10] = location.split(',').map(Number);
      query['location.coordinates'] = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      };
    }

    const events = await CommunityEvent.find(query)
      .populate('organizer', 'name email avatar')
      .populate('participants.user', 'name avatar')
      .sort({ startDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    const total = await CommunityEvent.countDocuments(query);

    const eventsWithStats = events.map(event => {
      // Convert to Mongoose document to access methods
      const eventDoc = new CommunityEvent(event);
      
      const participantCount = event.participants.filter(p => p.status !== 'cancelled').length;
      const availableSpots = event.maxParticipants - participantCount;
      const isParticipant = req.user ? event.participants.some(p => 
        p.user.toString() === req.user.id && p.status !== 'cancelled'
      ) : false;
      
      // Use the model's canJoin method and check if user is not already a participant
      const canJoin = !isParticipant && eventDoc.canJoin();
      
      return {
        ...event,
        participantCount,
        availableSpots,
        isParticipant,
        canJoin
      };
    });

    res.json({
      success: true,
      events: eventsWithStats,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalEvents: total
      }
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get single event
router.get('/events/:id', async (req, res) => {
  try {
    const event = await CommunityEvent.findById(req.params.id)
      .populate('organizer', 'name email avatar')
      .populate('coOrganizers', 'name email avatar')
      .populate('participants.user', 'name avatar')
      .populate('feedback.user', 'name avatar');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const eventWithStats = {
      ...event.toObject(),
      participantCount: event.participantCount,
      availableSpots: event.availableSpots,
      isFull: event.isFull,
      averageRating: event.averageRating,
      isParticipant: req.user ? event.isParticipant(req.user.id) : false,
      isOrganizer: req.user ? event.isOrganizer(req.user.id) : false,
      canJoin: event.canJoin()
    };

    res.json({ success: true, event: eventWithStats });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Create new event
router.post('/events', auth, upload.array('images', 5), async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      type,
      startDate,
      endDate,
      location,
      maxParticipants,
      requirements,
      rewards,
      contactInfo,
      tags
    } = req.body;

    const images = req.files ? req.files.map((file, index) => ({
      url: `/uploads/community/${file.filename}`,
      caption: '',
      isPrimary: index === 0
    })) : [];

    const event = new CommunityEvent({
      title,
      description,
      organizer: req.user.id,
      category,
      type,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      location: JSON.parse(location),
      maxParticipants: parseInt(maxParticipants),
      requirements: requirements ? JSON.parse(requirements) : {},
      rewards: rewards ? JSON.parse(rewards) : {},
      contactInfo: contactInfo ? JSON.parse(contactInfo) : {},
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      images,
      status: 'published'
    });

    await event.save();
    await event.populate('organizer', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      event
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Join event
router.post('/events/:id/join', auth, async (req, res) => {
  try {
    const { role = 'participant' } = req.body;
    const event = await CommunityEvent.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (!event.canJoin()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot join this event (full, expired, or not published)' 
      });
    }

    if (event.isParticipant(req.user.id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Already registered for this event' 
      });
    }

    if (event.isFull) {
      // Add to waiting list
      event.waitingList.push({ user: req.user.id });
      await event.save();
      
      return res.json({
        success: true,
        message: 'Added to waiting list',
        onWaitingList: true
      });
    }

    event.participants.push({
      user: req.user.id,
      role,
      status: 'registered'
    });

    await event.save();

    res.json({
      success: true,
      message: 'Successfully joined the event',
      participantCount: event.participantCount + 1
    });
  } catch (error) {
    console.error('Error joining event:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Leave event
router.post('/events/:id/leave', auth, async (req, res) => {
  try {
    const event = await CommunityEvent.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const participantIndex = event.participants.findIndex(
      p => p.user.toString() === req.user.id && p.status !== 'cancelled'
    );

    if (participantIndex === -1) {
      return res.status(400).json({ 
        success: false, 
        message: 'Not registered for this event' 
      });
    }

    event.participants[participantIndex].status = 'cancelled';
    
    // Move someone from waiting list if available
    if (event.waitingList.length > 0) {
      const waitingUser = event.waitingList.shift();
      event.participants.push({
        user: waitingUser.user,
        role: 'participant',
        status: 'registered'
      });
    }

    await event.save();

    res.json({
      success: true,
      message: 'Successfully left the event',
      participantCount: event.participantCount
    });
  } catch (error) {
    console.error('Error leaving event:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get community statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalPosts,
      totalEvents,
      totalUsers,
      activeEvents,
      postsThisMonth,
      eventsThisMonth
    ] = await Promise.all([
      CommunityPost.countDocuments({ isApproved: true }),
      CommunityEvent.countDocuments({ status: 'published' }),
      User.countDocuments(),
      CommunityEvent.countDocuments({ 
        status: 'published', 
        startDate: { $gte: new Date() } 
      }),
      CommunityPost.countDocuments({
        isApproved: true,
        createdAt: { 
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) 
        }
      }),
      CommunityEvent.countDocuments({
        status: 'published',
        createdAt: { 
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) 
        }
      })
    ]);

    res.json({
      success: true,
      stats: {
        totalPosts,
        totalEvents,
        totalUsers,
        activeEvents,
        postsThisMonth,
        eventsThisMonth
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
