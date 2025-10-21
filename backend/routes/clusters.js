const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const IssueCluster = require('../models/IssueCluster');
const Issue = require('../models/Issue');
const { 
  createIssueClusters, 
  findIssuesInRadius, 
  getAutomatedRouting,
  calculatePriorityScore 
} = require('../utils/locationClustering');

const router = express.Router();

// @desc    Generate clusters from existing issues
// @route   POST /api/clusters/generate
// @access  Private (department_head, super_admin)
router.post('/generate', protect, authorize('department_head', 'super_admin'), async (req, res) => {
  try {
    const { radiusKm = 4, forceRegenerate = false } = req.body;
    
    console.log(`Generating clusters with ${radiusKm}km radius...`);
    
    // Clear existing clusters if force regenerate
    if (forceRegenerate) {
      await IssueCluster.deleteMany({});
      console.log('Cleared existing clusters');
    }
    
    // Generate new clusters
    const clusters = await createIssueClusters(radiusKm);
    
    // Save clusters to database
    const savedClusters = [];
    for (const clusterData of clusters) {
      try {
        // Check if cluster already exists
        const existingCluster = await IssueCluster.findOne({ 
          clusterId: clusterData.clusterId 
        });
        
        if (existingCluster && !forceRegenerate) {
          // Update existing cluster
          existingCluster.issueCount = clusterData.issueCount;
          existingCluster.issues = clusterData.issues.map(issue => ({
            issueId: issue._id,
            distanceFromCenter: issue.distanceFromCenter
          }));
          existingCluster.priorityScore = clusterData.priorityScore;
          existingCluster.categoryBreakdown = clusterData.categoryBreakdown;
          existingCluster.updatedAt = new Date();
          
          await existingCluster.updateMetadata();
          savedClusters.push(existingCluster);
        } else {
          // Create new cluster
          const newCluster = new IssueCluster({
            ...clusterData,
            issues: clusterData.issues.map(issue => ({
              issueId: issue._id,
              distanceFromCenter: issue.distanceFromCenter
            }))
          });
          
          await newCluster.updateMetadata();
          savedClusters.push(await newCluster.save());
        }
        
        // Update issues with cluster information
        const issueIds = clusterData.issues.map(issue => issue._id);
        await Issue.updateMany(
          { _id: { $in: issueIds } },
          {
            $set: {
              clusterId: clusterData.clusterId,
              volumeToken: clusterData.volumeToken,
              areaCode: clusterData.areaCode,
              priorityScore: clusterData.priorityScore
            }
          }
        );
        
      } catch (error) {
        console.error(`Error saving cluster ${clusterData.clusterId}:`, error);
      }
    }
    
    console.log(`Successfully generated ${savedClusters.length} clusters`);
    
    res.json({
      success: true,
      message: `Generated ${savedClusters.length} clusters`,
      data: {
        clusters: savedClusters,
        totalIssuesClustered: savedClusters.reduce((sum, cluster) => sum + cluster.issueCount, 0)
      }
    });
    
  } catch (error) {
    console.error('Error generating clusters:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate clusters',
      error: error.message
    });
  }
});

// @desc    Get all clusters with filtering and sorting
// @route   GET /api/clusters
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const {
      status = 'active',
      category,
      department,
      minPriority,
      maxDistance,
      lat,
      lng,
      sortBy = 'priorityScore',
      sortOrder = 'desc',
      page = 1,
      limit = 20
    } = req.query;

    // Build filter
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.dominantCategory = category;
    if (minPriority) filter.priorityScore = { $gte: parseInt(minPriority) };

    // Location-based filtering
    if (lat && lng && maxDistance) {
      filter.center = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(maxDistance) * 1000 // Convert km to meters
        }
      };
    }

    // Department filtering (check if any issues in cluster belong to department)
    if (department) {
      filter[`departmentGroups.${department}`] = { $exists: true };
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const clusters = await IssueCluster.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('issues.issueId', 'title category severity status createdAt');

    const total = await IssueCluster.countDocuments(filter);

    res.json({
      success: true,
      data: {
        clusters,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Error fetching clusters:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch clusters',
      error: error.message
    });
  }
});

// @desc    Get cluster by ID
// @route   GET /api/clusters/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const cluster = await IssueCluster.findById(req.params.id)
      .populate('issues.issueId', 'title category severity status createdAt location reporter assignedTo')
      .populate('issues.issueId.reporter', 'name email')
      .populate('issues.issueId.assignedTo', 'name email');

    if (!cluster) {
      return res.status(404).json({
        success: false,
        message: 'Cluster not found'
      });
    }

    res.json({
      success: true,
      data: { cluster }
    });

  } catch (error) {
    console.error('Error fetching cluster:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cluster',
      error: error.message
    });
  }
});

// @desc    Get high priority clusters dashboard
// @route   GET /api/clusters/dashboard/priority
// @access  Private (municipal_staff, department_head, super_admin)
router.get('/dashboard/priority', protect, authorize('municipal_staff', 'department_head', 'super_admin'), async (req, res) => {
  try {
    const { limit = 10, department } = req.query;

    let filter = { status: 'active' };
    
    // Filter by department if user is municipal staff
    if (req.user.role === 'municipal_staff' && req.user.department) {
      filter[`departmentGroups.${req.user.department}`] = { $exists: true };
    } else if (department) {
      filter[`departmentGroups.${department}`] = { $exists: true };
    }

    const highPriorityClusters = await IssueCluster.find(filter)
      .sort({ priorityScore: -1 })
      .limit(parseInt(limit))
      .populate('issues.issueId', 'title category severity status');

    // Get statistics
    const stats = await IssueCluster.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalClusters: { $sum: 1 },
          totalIssues: { $sum: '$issueCount' },
          avgPriorityScore: { $avg: '$priorityScore' },
          criticalClusters: {
            $sum: { $cond: [{ $gte: ['$priorityScore', 200] }, 1, 0] }
          },
          highPriorityClusters: {
            $sum: { $cond: [{ $gte: ['$priorityScore', 100] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        clusters: highPriorityClusters,
        statistics: stats[0] || {
          totalClusters: 0,
          totalIssues: 0,
          avgPriorityScore: 0,
          criticalClusters: 0,
          highPriorityClusters: 0
        }
      }
    });

  } catch (error) {
    console.error('Error fetching priority dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch priority dashboard',
      error: error.message
    });
  }
});

// @desc    Get automated routing suggestion for coordinates
// @route   POST /api/clusters/routing/suggest
// @access  Private
router.post('/routing/suggest', protect, async (req, res) => {
  try {
    const { category, lat, lng } = req.body;

    if (!category || !lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Category, latitude, and longitude are required'
      });
    }

    const routing = await getAutomatedRouting(category, lat, lng);

    res.json({
      success: true,
      data: { routing }
    });

  } catch (error) {
    console.error('Error getting routing suggestion:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get routing suggestion',
      error: error.message
    });
  }
});

// @desc    Assign cluster to department
// @route   POST /api/clusters/:id/assign
// @access  Private (department_head, super_admin)
router.post('/:id/assign', protect, authorize('department_head', 'super_admin'), async (req, res) => {
  try {
    const { department } = req.body;

    if (!department) {
      return res.status(400).json({
        success: false,
        message: 'Department is required'
      });
    }

    const cluster = await IssueCluster.findById(req.params.id);
    if (!cluster) {
      return res.status(404).json({
        success: false,
        message: 'Cluster not found'
      });
    }

    // Add assignment
    cluster.assignedDepartments.push({
      department,
      assignedBy: req.user._id
    });

    await cluster.save();

    res.json({
      success: true,
      message: `Cluster assigned to ${department}`,
      data: { cluster }
    });

  } catch (error) {
    console.error('Error assigning cluster:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign cluster',
      error: error.message
    });
  }
});

module.exports = router;
