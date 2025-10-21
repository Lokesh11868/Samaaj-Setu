const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const Issue = require('../models/Issue');

const router = express.Router();

// All staff endpoints require authentication and staff/admin roles
router.use(protect, authorize('municipal_staff', 'department_head', 'super_admin'));

// helper: ward centers around Pune
const wardCenters = {
  'W-01': [73.856, 18.534],
  'W-02': [73.862, 18.528],
  'W-03': [73.848, 18.522],
  'W-04': [73.858, 18.516],
  'W-05': [73.842, 18.514],
  'W-06': [73.854, 18.507],
  'W-07': [73.868, 18.512],
  'W-08': [73.874, 18.526],
  'W-09': [73.870, 18.538],
  'W-10': [73.860, 18.545],
  'W-11': [73.846, 18.531],
  'W-12': [73.840, 18.518],
};

// helper: build mock assignments (with coordinates)
function buildMockAssignments(department) {
  const list = [
    { id: 'ISS-1001', title: 'Pothole near City Mall', priority: 'High', ward: 'W-03', status: 'reported', category: 'Road Infrastructure', severity: 'high', department, description: 'Large pothole causing traffic slowdown', location: { address: 'City Mall Rd, Ward 03' } },
    { id: 'ISS-1002', title: 'Streetlight outage at Sector 12', priority: 'Medium', ward: 'W-12', status: 'assigned', category: 'Street Lighting', severity: 'medium', department, description: 'Multiple poles not working for 2 days', location: { address: 'Sector 12 Main Ave' } },
    { id: 'ISS-1003', title: 'Overflowing smart bin at MG Road', priority: 'High', ward: 'W-07', status: 'in_progress', category: 'Waste Management', severity: 'high', department, description: 'Bin 7A overflowing, requires pickup', location: { address: 'MG Road Junction' } },
    { id: 'ISS-1004', title: 'Water leakage near Park Street', priority: 'Medium', ward: 'W-05', status: 'assigned', category: 'Water Supply', severity: 'medium', department, description: 'Leak detected near park entrance', location: { address: 'Park Street, Gate 2' } },
    { id: 'ISS-1005', title: 'Tree fallen blocking sidewalk', priority: 'Low', ward: 'W-02', status: 'reported', category: 'Environmental', severity: 'low', department, description: 'Small tree branch blocking footpath', location: { address: 'Willow Lane' } },
    { id: 'ISS-1006', title: 'Manhole cover missing', priority: 'High', ward: 'W-09', status: 'assigned', category: 'Public Safety', severity: 'high', department, description: 'Open manhole poses safety risk', location: { address: 'Near Bus Depot' } },
    { id: 'ISS-1007', title: 'Illegal dumping reported', priority: 'Low', ward: 'W-11', status: 'rejected', category: 'Waste Management', severity: 'low', department, description: 'Dumping reported behind market', location: { address: 'Back of Central Market' } },
    { id: 'ISS-1008', title: 'Broken traffic signal', priority: 'Medium', ward: 'W-04', status: 'reported', category: 'Transportation', severity: 'medium', department, description: 'Signal not cycling properly', location: { address: 'Crossing at 4th Ave' } },
    { id: 'ISS-1009', title: 'Road markings faded', priority: 'Low', ward: 'W-06', status: 'assigned', category: 'Road Infrastructure', severity: 'low', department, description: 'Zebra crossing repaint needed', location: { address: 'School Rd, Ward 06' } },
    { id: 'ISS-1010', title: 'Street vendor blocking drain', priority: 'Low', ward: 'W-03', status: 'reported', category: 'Public Safety', severity: 'low', department, description: 'Drain access blocked by cart', location: { address: 'Market Lane' } },
    { id: 'ISS-1011', title: 'Garbage not collected', priority: 'Medium', ward: 'W-07', status: 'in_progress', category: 'Waste Management', severity: 'medium', department, description: 'Missed pickup for 2 days', location: { address: 'MG Road, Block B' } },
    { id: 'ISS-1012', title: 'Loose hanging cable', priority: 'Medium', ward: 'W-10', status: 'assigned', category: 'Public Safety', severity: 'medium', department, description: 'Cable hanging near footpath', location: { address: 'Tech Park Rd' } },
    { id: 'ISS-1013', title: 'Public toilet maintenance', priority: 'Low', ward: 'W-02', status: 'reported', category: 'Healthcare', severity: 'low', department, description: 'Broken tap and no light', location: { address: 'Community Toilet, W-02' } },
    { id: 'ISS-1014', title: 'Street flood after rain', priority: 'High', ward: 'W-08', status: 'reported', category: 'Water Supply', severity: 'high', department, description: 'Drainage blocked, ankle-deep water', location: { address: '8th Main Rd' } },
    { id: 'ISS-1015', title: 'Noise complaint near plaza', priority: 'Low', ward: 'W-05', status: 'closed', category: 'Environmental', severity: 'low', department, description: 'Loud music late night', location: { address: 'Central Plaza' } },
    { id: 'ISS-1016', title: 'Playground equipment broken', priority: 'Medium', ward: 'W-11', status: 'assigned', category: 'Education', severity: 'medium', department, description: 'Broken swing needs repair', location: { address: 'Green Park' } },
    { id: 'ISS-1017', title: 'Streetlight flickering', priority: 'Low', ward: 'W-01', status: 'assigned', category: 'Street Lighting', severity: 'low', department, description: 'Intermittent light failure', location: { address: '1st Cross St' } },
    { id: 'ISS-1018', title: 'Air quality sensor offline', priority: 'Medium', ward: 'W-12', status: 'reported', category: 'Environmental', severity: 'medium', department, description: 'Device not reporting for 6 hours', location: { address: 'Ward Office' } },
    { id: 'ISS-1019', title: 'Footpath tiles broken', priority: 'Low', ward: 'W-04', status: 'assigned', category: 'Road Infrastructure', severity: 'low', department, description: 'Trip hazard near shop 23', location: { address: 'Bazaar St' } },
    { id: 'ISS-1020', title: 'Smart bin sensor error', priority: 'Medium', ward: 'W-09', status: 'resolved', category: 'Waste Management', severity: 'medium', department, description: 'Sensor false positive alerts', location: { address: 'Ward 09 Circle' } },
    { id: 'ISS-1021', title: 'Storm drain clogged', priority: 'High', ward: 'W-06', status: 'in_progress', category: 'Water Supply', severity: 'high', department, description: 'Leaves blocking grates', location: { address: 'Oak Street' } },
    { id: 'ISS-1022', title: 'Bus stop shelter damaged', priority: 'Low', ward: 'W-10', status: 'reported', category: 'Transportation', severity: 'low', department, description: 'Panel cracked', location: { address: 'IT Park Stop' } },
    { id: 'ISS-1023', title: 'Traffic signage missing', priority: 'Medium', ward: 'W-08', status: 'assigned', category: 'Transportation', severity: 'medium', department, description: 'Stop sign stolen', location: { address: '8th Circle' } },
    { id: 'ISS-1024', title: 'Broken water valve cover', priority: 'Medium', ward: 'W-05', status: 'assigned', category: 'Water Supply', severity: 'medium', department, description: 'Exposed valve, needs cover', location: { address: 'Park Rd, Gate 1' } },
  ];

  // attach coordinates using ward center plus small offset
  return list.map((a, idx) => {
    const center = wardCenters[a.ward] || [73.8567, 18.5204];
    const jitterLng = (idx % 5) * 0.001 - 0.002; // -0.002..0.002
    const jitterLat = ((idx * 2) % 5) * 0.001 - 0.002;
    const lng = center[0] + jitterLng;
    const lat = center[1] + jitterLat;
    return {
      ...a,
      location: {
        ...(a.location || {}),
        coordinates: [lng, lat],
      },
    };
  });
}

// GET /api/staff/assignments - mocked list for now
router.get('/assignments', async (req, res) => {
  const department = req.user.department || 'Sanitation';
  const assignments = buildMockAssignments(department);
  return res.json({ success: true, data: { department, assignments } });
});

// GET /api/staff/assignments/:id - detail
router.get('/assignments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const department = req.user.department || 'Sanitation';
    if (id && id.startsWith('ISS-')) {
      const mock = buildMockAssignments(department).find(a => a.id === id);
      if (!mock) return res.status(404).json({ success: false, message: 'Assignment not found' });
      return res.json({ success: true, data: { assignment: mock } });
    }

    const issue = await Issue.findById(id).populate('reporter', 'name email').lean();
    if (!issue) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const isDeptHead = ['department_head', 'super_admin'].includes(req.user.role);
    const sameDept = issue.department === req.user.department;
    if (!isDeptHead && !sameDept) {
      return res.status(403).json({ success: false, message: 'Not permitted to view this assignment' });
    }

    return res.json({ success: true, data: { assignment: issue } });
  } catch (e) {
    return res.status(404).json({ success: false, message: 'Assignment not found' });
  }
});

// PATCH /api/staff/assignments/:id - update status/assignee/note
router.patch('/assignments/:id', async (req, res) => {
  try {
    const { status, assignedTo, note } = req.body || {};
    const { id } = req.params;
    // For mocked IDs, simulate update success
    if (id && id.startsWith('ISS-')) {
      const department = req.user.department || 'Sanitation';
      const mock = buildMockAssignments(department).find(a => a.id === id);
      if (!mock) return res.status(404).json({ success: false, message: 'Assignment not found' });
      const updated = { ...mock, status: status || mock.status };
      return res.json({ success: true, message: 'Assignment updated', data: { assignment: updated } });
    }

    const issue = await Issue.findById(id);
    if (!issue) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const isDeptHead = ['department_head', 'super_admin'].includes(req.user.role);
    const sameDept = issue.department === req.user.department;
    if (!isDeptHead && !sameDept) {
      return res.status(403).json({ success: false, message: 'Not permitted to update this assignment' });
    }

    if (status) {
      await issue.updateStatus(status, req.user._id, note);
    }
    if (assignedTo) {
      issue.assignedTo = assignedTo;
    }
    await issue.save();

    return res.json({ success: true, message: 'Assignment updated', data: { assignment: issue } });
  } catch (e) {
    return res.status(404).json({ success: false, message: 'Assignment not found' });
  }
});

// GET /api/staff/wards - list wards (mock)
router.get('/wards', async (req, res) => {
  const wards = [
    { code: 'W-01', name: 'Ward 01' },
    { code: 'W-07', name: 'Ward 07' },
    { code: 'W-12', name: 'Ward 12' },
  ];
  return res.json({ success: true, data: { wards } });
});

// GET /api/staff/notifications - staff notifications (mock)
router.get('/notifications', async (_req, res) => {
  const notifications = [
    { id: 'N-1', type: 'assignment', message: 'New assignment: Smart bin overflow (W-07)', createdAt: new Date() },
    { id: 'N-2', type: 'alert', message: 'Critical IoT alert in W-12', createdAt: new Date() },
  ];
  return res.json({ success: true, data: { notifications } });
});

// POST /api/staff/notifications/:id/read - acknowledge read (mock)
router.post('/notifications/:id/read', async (req, res) => {
  return res.json({ success: true, message: 'Notification marked as read', data: { id: req.params.id } });
});

// GET /api/staff/sla - SLA dashboard metrics (mock)
router.get('/sla', async (_req, res) => {
  const metrics = {
    avgResponseHours: 6.4,
    avgResolutionHours: 36.7,
    onTimePercentage: 82,
    breachesThisWeek: 3,
  };
  return res.json({ success: true, data: { metrics } });
});

module.exports = router;
