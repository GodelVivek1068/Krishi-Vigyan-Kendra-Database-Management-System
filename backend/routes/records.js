// backend/routes/records.js
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const FarmerRecord = require('../models/FarmerRecord');
const ActivityLog = require('../models/ActivityLog');
const { verifyToken, requireWrite } = require('../middleware/auth');

const VALID_MODULES = [
  'visitor_farmers', 'on_farm_testing', 'front_line_demonstrations',
  'training_programmes', 'vocational_training', 'extension_activities', 'other_extension'
];

// Activity types per module
const ACTIVITY_TYPES = {
  visitor_farmers: ['Visitor Entry', 'Consultation', 'Inquiry', 'Complaint', 'Other'],
  on_farm_testing: ['General OFT', 'Assessment', 'Refinement', 'Not Applicable'],
  front_line_demonstrations: ['FLD Entry', 'Not Applicable'],
  training_programmes: ['Training Entry', 'Not Applicable'],
  vocational_training: ['Vocational Entry', 'Not Applicable'],
  extension_activities: [
    'Scientists Visit To Farmers Field', 'Group Meeting', 'Diagnostic Visit',
    'Lecture Delivered As Resource Person', 'Field Day', 'Method Demonstration',
    'Participated In Meeting', 'Exposure Visit', 'Kisan Mela', 'Mahila Melava'
  ],
  other_extension: ['Radio Talk', 'News Paper Coverage', 'Popular Article', 'Extension Literature', 'TV Shows']
};

const SEASONS = ['Kharif', 'Rabi', 'Zaid', 'N/A', 'Not Required'];

// GET /api/records/:module
router.get('/:module', verifyToken, async (req, res) => {
  const { module } = req.params;
  if (!VALID_MODULES.includes(module)) {
    return res.status(400).json({ success: false, message: 'Invalid module' });
  }

  const {
    search = '', department = '', season = '',
    dateFrom = '', dateTo = '',
    page = 1, limit = 50
  } = req.query;

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const query = { module };

  if (search) {
    query.$or = [
      { farmer_name: { $regex: search, $options: 'i' } },
      { village: { $regex: search, $options: 'i' } },
      { contact_number: { $regex: search, $options: 'i' } },
      { activity_type: { $regex: search, $options: 'i' } }
    ];
  }
  if (department && department !== 'All Departments') {
    query.department = department;
  }
  if (season && season !== 'All') {
    query.season = season;
  }
  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = dateFrom;
    if (dateTo) query.date.$lte = dateTo;
  }

  try {
    const total = await FarmerRecord.countDocuments(query);
    const records = await FarmerRecord.find(query)
      .populate('created_by', 'full_name username') // Fetch full_name to map to created_by_name
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Mapping required for backwards frontend compatibility (e.g., id vs _id, created_by_name)
    const mappedRecords = records.map(r => ({
      ...r,
      id: r._id,
      created_by_name: r.created_by ? r.created_by.full_name : 'Unknown'
    }));

    res.json({
      success: true,
      data: mappedRecords,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// GET /api/records/:module/:id - single record
router.get('/:module/:id', verifyToken, async (req, res) => {
  try {
    const record = await FarmerRecord.findOne({ _id: req.params.id, module: req.params.module });
    if (!record) return res.status(404).json({ success: false, message: 'Record not found' });
    
    // map _id to id
    const data = record.toObject();
    data.id = data._id;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// POST /api/records/:module - create
router.post('/:module', verifyToken, requireWrite, [
  body('farmerName').trim().notEmpty().withMessage('Farmer name is required'),
  body('village').trim().notEmpty().withMessage('Village is required'),
  body('contactNumber').trim().notEmpty().withMessage('Contact number is required'),
  body('date').notEmpty().withMessage('Date is required'),
  body('department').notEmpty().withMessage('Department is required')
], async (req, res) => {
  const { module } = req.params;
  if (!VALID_MODULES.includes(module)) {
    return res.status(400).json({ success: false, message: 'Invalid module' });
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { farmerName, village, contactNumber, date, department, season, activityType, description, remarks } = req.body;

  try {
    const newRecord = await FarmerRecord.create({
      module,
      farmer_name: farmerName,
      village,
      contact_number: contactNumber,
      date,
      department,
      season: season || 'N/A',
      activity_type: activityType || 'N/A',
      description: description || '',
      remarks: remarks || '',
      created_by: req.user.id
    });

    await ActivityLog.create({
      user_id: req.user.id,
      action: 'CREATE',
      module,
      record_id: newRecord._id,
      details: `Created record for ${farmerName}`
    });

    res.status(201).json({ success: true, message: 'Record saved successfully', id: newRecord._id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// PUT /api/records/:module/:id - update
router.put('/:module/:id', verifyToken, requireWrite, async (req, res) => {
  const { module, id } = req.params;
  
  try {
    const existing = await FarmerRecord.findOne({ _id: id, module });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    const { farmerName, village, contactNumber, date, department, season, activityType, description, remarks } = req.body;

    existing.farmer_name = farmerName || existing.farmer_name;
    existing.village = village || existing.village;
    existing.contact_number = contactNumber || existing.contact_number;
    existing.date = date || existing.date;
    existing.department = department || existing.department;
    existing.season = season || existing.season;
    existing.activity_type = activityType || existing.activity_type;
    existing.description = description !== undefined ? description : existing.description;
    existing.remarks = remarks !== undefined ? remarks : existing.remarks;
    existing.updated_by = req.user.id;

    await existing.save();

    await ActivityLog.create({
      user_id: req.user.id,
      action: 'UPDATE',
      module,
      record_id: id,
      details: `Updated record ID ${id}`
    });

    res.json({ success: true, message: 'Record updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// DELETE /api/records/:module/:id
router.delete('/:module/:id', verifyToken, requireWrite, async (req, res) => {
  const { module, id } = req.params;

  try {
    const existing = await FarmerRecord.findOneAndDelete({ _id: id, module });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });

    await ActivityLog.create({
      user_id: req.user.id,
      action: 'DELETE',
      module,
      record_id: id,
      details: `Deleted record for ${existing.farmer_name}`
    });

    res.json({ success: true, message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// GET /api/records/meta/activity-types
router.get('/meta/activity-types', verifyToken, (req, res) => {
  res.json({ success: true, data: ACTIVITY_TYPES });
});

// GET /api/records/meta/seasons
router.get('/meta/seasons', verifyToken, (req, res) => {
  res.json({ success: true, data: SEASONS });
});

module.exports = router;
