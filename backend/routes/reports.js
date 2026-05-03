// backend/routes/reports.js
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const FarmerRecord = require('../models/FarmerRecord');
const Department = require('../models/Department');
const ActivityLog = require('../models/ActivityLog');
const { verifyToken, requireAdmin } = require('../middleware/auth');

// GET /api/reports - cross-module report
router.get('/', verifyToken, async (req, res) => {
  const { dateFrom, dateTo, department, module: mod, page = 1, limit = 100 } = req.query;
  
  const query = {};
  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = dateFrom;
    if (dateTo) query.date.$lte = dateTo;
  }
  if (department && department !== 'All') query.department = department;
  if (mod && mod !== 'All') query.module = mod;
  
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  try {
    const total = await FarmerRecord.countDocuments(query);
    const records = await FarmerRecord.find(query)
      .populate('created_by', 'full_name')
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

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
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// GET /api/reports/summary
router.get('/summary', verifyToken, async (req, res) => {
  try {
    const totalRecords = await FarmerRecord.countDocuments();
    
    const byModuleAgg = await FarmerRecord.aggregate([
      { $group: { _id: '$module', count: { $sum: 1 } } }
    ]);
    const byModule = byModuleAgg.map(m => ({ module: m._id, count: m.count }));

    const byDeptAgg = await FarmerRecord.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    const byDept = byDeptAgg.map(d => ({ department: d._id, count: d.count }));

    const logs = await ActivityLog.find()
      .populate('user_id', 'full_name')
      .sort({ created_at: -1 })
      .limit(10)
      .lean();
      
    const recentActivity = logs.map(l => ({
      action: l.action,
      module: l.module,
      created_at: l.created_at,
      full_name: l.user_id ? l.user_id.full_name : 'System'
    }));

    res.json({ success: true, data: { totalRecords, byModule, byDept, recentActivity } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// GET /api/reports/export/csv
router.get('/export/csv', verifyToken, async (req, res) => {
  const { dateFrom, dateTo, department, module: mod } = req.query;
  
  const query = {};
  if (dateFrom || dateTo) {
    query.date = {};
    if (dateFrom) query.date.$gte = dateFrom;
    if (dateTo) query.date.$lte = dateTo;
  }
  if (department && department !== 'All') query.department = department;
  if (mod && mod !== 'All') query.module = mod;

  try {
    const records = await FarmerRecord.find(query).sort({ _id: -1 }).lean();
    
    const headers = ['ID','Module','Farmer Name','Village','Contact','Date','Department','Season','Activity Type','Description','Remarks'];
    const rows = records.map(r => [
      r._id.toString(), r.module, r.farmer_name, r.village, r.contact_number, r.date,
      r.department, r.season, r.activity_type, r.description, r.remarks
    ].map(v => `"${(v||'').toString().replace(/"/g,'""')}"`).join(','));
    
    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="kvk_report_${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// POST /api/reports/backup
router.post('/backup', verifyToken, requireAdmin, async (req, res) => {
  // Creating a JSON dump for MongoDB backup
  const backupDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
  
  const backupName = `kvk_backup_${Date.now()}.json`;
  const backupPath = path.join(backupDir, backupName);
  
  try {
    const records = await FarmerRecord.find().lean();
    const departments = await Department.find().lean();
    
    const dump = {
      timestamp: new Date().toISOString(),
      farmer_records: records,
      departments: departments
    };
    
    fs.writeFileSync(backupPath, JSON.stringify(dump, null, 2));

    await ActivityLog.create({
      user_id: req.user.id,
      action: 'BACKUP',
      details: 'Database backed up as JSON dump'
    });

    res.download(backupPath, backupName, (err) => {
      if (!err) {
        try { fs.unlinkSync(backupPath); } catch(e){}
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Backup failed: ' + err.message });
  }
});

// GET /api/reports/departments
router.get('/departments', verifyToken, async (req, res) => {
  try {
    const depts = await Department.find({ is_active: true }).sort('name');
    res.json({ success: true, data: depts.map(d => d.name) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

module.exports = router;
