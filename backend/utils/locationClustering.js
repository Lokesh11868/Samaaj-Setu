const Issue = require('../models/Issue');

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in kilometers
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

/**
 * Generate a location-based area code from coordinates
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {string} Area code like "HYD-17385-78486"
 */
const generateAreaCode = (lat, lng) => {
  // Round coordinates to create consistent area codes for nearby locations
  const roundedLat = Math.round(lat * 1000); // 3 decimal places
  const roundedLng = Math.round(lng * 1000);
  
  // Determine city code based on coordinates (can be expanded)
  let cityCode = 'UNK';
  if (lat >= 17.2 && lat <= 17.6 && lng >= 78.2 && lng <= 78.7) {
    cityCode = 'HYD'; // Hyderabad
  } else if (lat >= 12.8 && lat <= 13.2 && lng >= 77.4 && lng <= 77.8) {
    cityCode = 'BLR'; // Bangalore
  } else if (lat >= 19.0 && lat <= 19.3 && lng >= 72.7 && lng <= 73.1) {
    cityCode = 'MUM'; // Mumbai
  }
  
  return `${cityCode}-${Math.abs(roundedLat)}-${Math.abs(roundedLng)}`;
};

/**
 * Generate volume token for a cluster
 * @param {string} areaCode - Area code
 * @param {number} count - Number of issues in cluster
 * @param {string} category - Primary category in cluster
 * @returns {string} Volume token like "VOL-HYD-17385-78486-WASTE-05"
 */
const generateVolumeToken = (areaCode, count, category) => {
  const categoryCode = category.replace(/\s+/g, '').substring(0, 5).toUpperCase();
  const paddedCount = count.toString().padStart(2, '0');
  return `VOL-${areaCode}-${categoryCode}-${paddedCount}`;
};

/**
 * Find all issues within radius of a given point
 * @param {number} centerLat - Center latitude
 * @param {number} centerLng - Center longitude
 * @param {number} radiusKm - Radius in kilometers (default 4)
 * @returns {Promise<Array>} Array of issues within radius
 */
const findIssuesInRadius = async (centerLat, centerLng, radiusKm = 4) => {
  try {
    // Get all issues with location data
    const allIssues = await Issue.find({
      'location.coordinates': { $exists: true, $ne: null },
      'location.type': 'Point'
    }).select('_id title category severity status location createdAt department');

    const issuesInRadius = [];
    
    for (const issue of allIssues) {
      if (issue.location && issue.location.coordinates && issue.location.coordinates.length === 2) {
        const [issueLng, issueLat] = issue.location.coordinates;
        const distance = calculateDistance(centerLat, centerLng, issueLat, issueLng);
        
        if (distance <= radiusKm) {
          issuesInRadius.push({
            ...issue.toObject(),
            distanceFromCenter: distance
          });
        }
      }
    }
    
    return issuesInRadius;
  } catch (error) {
    console.error('Error finding issues in radius:', error);
    return [];
  }
};

/**
 * Create clusters of issues based on location proximity
 * @param {number} radiusKm - Clustering radius in kilometers (default 4)
 * @returns {Promise<Array>} Array of issue clusters
 */
const createIssueClusters = async (radiusKm = 4) => {
  try {
    // Get all issues with location data
    const allIssues = await Issue.find({
      'location.coordinates': { $exists: true, $ne: null },
      'location.type': 'Point'
    }).select('_id title category severity status location createdAt department');

    console.log(`Found ${allIssues.length} issues with location data`);

    const clusters = [];
    const processedIssues = new Set();

    for (const issue of allIssues) {
      if (processedIssues.has(issue._id.toString())) {
        continue; // Skip if already processed
      }

      if (!issue.location || !issue.location.coordinates || issue.location.coordinates.length !== 2) {
        continue; // Skip issues without proper coordinates
      }

      const [issueLng, issueLat] = issue.location.coordinates;
      
      // Find all issues within radius of this issue
      const nearbyIssues = await findIssuesInRadius(issueLat, issueLng, radiusKm);
      
      if (nearbyIssues.length > 0) {
        // Mark all nearby issues as processed
        nearbyIssues.forEach(nearbyIssue => {
          processedIssues.add(nearbyIssue._id.toString());
        });

        // Calculate cluster center (centroid)
        const centerLat = nearbyIssues.reduce((sum, issue) => sum + issue.location.coordinates[1], 0) / nearbyIssues.length;
        const centerLng = nearbyIssues.reduce((sum, issue) => sum + issue.location.coordinates[0], 0) / nearbyIssues.length;

        // Generate area code and volume token
        const areaCode = generateAreaCode(centerLat, centerLng);
        
        // Group by category to find dominant category
        const categoryCount = {};
        nearbyIssues.forEach(issue => {
          categoryCount[issue.category] = (categoryCount[issue.category] || 0) + 1;
        });
        
        const dominantCategory = Object.keys(categoryCount).reduce((a, b) => 
          categoryCount[a] > categoryCount[b] ? a : b
        );

        const volumeToken = generateVolumeToken(areaCode, nearbyIssues.length, dominantCategory);

        // Calculate priority score based on volume, severity, and age
        const priorityScore = calculatePriorityScore(nearbyIssues);

        // Group issues by department for routing
        const departmentGroups = {};
        nearbyIssues.forEach(issue => {
          const dept = issue.department || 'General Administration';
          if (!departmentGroups[dept]) {
            departmentGroups[dept] = [];
          }
          departmentGroups[dept].push(issue);
        });

        const cluster = {
          clusterId: `CLUSTER-${areaCode}`,
          volumeToken,
          areaCode,
          center: {
            type: 'Point',
            coordinates: [centerLng, centerLat]
          },
          radius: radiusKm,
          issueCount: nearbyIssues.length,
          issues: nearbyIssues,
          dominantCategory,
          categoryBreakdown: categoryCount,
          departmentGroups,
          priorityScore,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        clusters.push(cluster);
      }
    }

    console.log(`Created ${clusters.length} clusters from ${allIssues.length} issues`);
    return clusters.sort((a, b) => b.priorityScore - a.priorityScore); // Sort by priority
    
  } catch (error) {
    console.error('Error creating issue clusters:', error);
    return [];
  }
};

/**
 * Calculate priority score for a cluster based on multiple factors
 * @param {Array} issues - Array of issues in the cluster
 * @returns {number} Priority score (higher = more urgent)
 */
const calculatePriorityScore = (issues) => {
  let score = 0;
  
  // Volume factor (more issues = higher priority)
  score += issues.length * 10;
  
  // Severity factor
  issues.forEach(issue => {
    switch (issue.severity) {
      case 'critical': score += 50; break;
      case 'high': score += 30; break;
      case 'medium': score += 15; break;
      case 'low': score += 5; break;
      default: score += 10; break;
    }
  });
  
  // Age factor (older unresolved issues get higher priority)
  const now = new Date();
  issues.forEach(issue => {
    const ageInDays = (now - new Date(issue.createdAt)) / (1000 * 60 * 60 * 24);
    if (issue.status === 'reported' || issue.status === 'assigned') {
      score += ageInDays * 2; // 2 points per day for unresolved issues
    }
  });
  
  // Status factor (unresolved issues get higher priority)
  const unresolvedCount = issues.filter(issue => 
    ['reported', 'assigned', 'in_progress'].includes(issue.status)
  ).length;
  score += unresolvedCount * 5;
  
  return Math.round(score);
};

/**
 * Get automated department routing suggestions for an issue
 * @param {string} category - Issue category
 * @param {number} lat - Issue latitude
 * @param {number} lng - Issue longitude
 * @returns {Object} Routing information
 */
const getAutomatedRouting = async (category, lat, lng) => {
  // Department mapping based on category
  const categoryToDepartment = {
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

  const primaryDepartment = categoryToDepartment[category] || 'General Administration';
  
  // Check for nearby clusters to determine if this is a high-volume area
  const nearbyIssues = await findIssuesInRadius(lat, lng, 4);
  const areaCode = generateAreaCode(lat, lng);
  
  return {
    primaryDepartment,
    areaCode,
    nearbyIssuesCount: nearbyIssues.length,
    isHighVolumeArea: nearbyIssues.length >= 3,
    suggestedPriority: nearbyIssues.length >= 5 ? 'high' : nearbyIssues.length >= 3 ? 'medium' : 'normal',
    routingReason: `Automated routing based on category "${category}" and location analysis`
  };
};

module.exports = {
  calculateDistance,
  generateAreaCode,
  generateVolumeToken,
  findIssuesInRadius,
  createIssueClusters,
  calculatePriorityScore,
  getAutomatedRouting
};
