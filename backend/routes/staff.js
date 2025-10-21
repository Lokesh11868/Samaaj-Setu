const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const Issue = require('../models/Issue');

const router = express.Router();

// All staff endpoints require authentication and staff/admin roles
router.use(protect, authorize('municipal_staff', 'department_head', 'super_admin'));

// GET /api/staff/assignments - mocked list for now
router.get('/assignments', async (req, res) => {
  const department = req.user.department || null;
  return res.json({
    success: true,
    data: {
      department,
      assignments: [
        { id: 'ISS-1023', title: 'Streetlight outage at Sector 12', priority: 'High', ward: 'W-12', status: 'Assigned' },
        { id: 'ISS-1011', title: 'Overflowing smart bin at MG Road', priority: 'Medium', ward: 'W-07', status: 'In Progress' },
        { id: 'ISS-1009', title: 'Pothole near City Mall', priority: 'Low', ward: 'W-03', status: 'Pending' },
      ],
    },
  });
});

// GET /api/staff/assignments/:id - detail
router.get('/assignments/:id', async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('reporter', 'name email')
      .lean();
    if (!issue) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const isDeptHead = ['department_head', 'super_admin'].includes(req.user.role);
    const sameDept = issue.department === req.user.department;
    if (!isDeptHead && !sameDept) {
      return res.status(403).json({ success: false, message: 'Not permitted to view this assignment' });
    }

    return res.json({ success: true, data: { assignment: issue } });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Server error fetching assignment' });
  }
});

// PATCH /api/staff/assignments/:id - update status/assignee/note
router.patch('/assignments/:id', async (req, res) => {
  try {
    const { status, assignedTo, note } = req.body || {};
    const issue = await Issue.findById(req.params.id);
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
    return res.status(500).json({ success: false, message: 'Server error updating assignment' });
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
