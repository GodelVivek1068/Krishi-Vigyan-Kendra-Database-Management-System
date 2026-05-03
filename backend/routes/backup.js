// backend/routes/backup.js
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const User = require('../models/User');
const Department = require('../models/Department');
const FarmerRecord = require('../models/FarmerRecord');
const ActivityLog = require('../models/ActivityLog');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { uploadFileToDrive } = require('../utils/googleDrive');

router.post('/database', verifyToken, requireAdmin, async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `kvk_backup_${timestamp}.json`;
    const backupPath = path.join(__dirname, '..', 'backups', backupName);
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });

    // Export all collections
    const dump = {
      users: await User.find().lean(),
      departments: await Department.find().lean(),
      farmer_records: await FarmerRecord.find().lean(),
      activity_logs: await ActivityLog.find().lean()
    };

    fs.writeFileSync(backupPath, JSON.stringify(dump, null, 2));

    let driveUploadMessage = 'Skipped (Google Drive not configured)';
    try {
      const uploadResult = await uploadFileToDrive(backupPath, backupName);
      driveUploadMessage = `Uploaded to Google Drive file id ${uploadResult.id}`;
    } catch (uploadError) {
      console.error('Google Drive upload failed:', uploadError);
      driveUploadMessage = `Google Drive upload failed: ${uploadError.message}`;
    }

    await ActivityLog.create({
      user_id: req.user.id,
      action: 'BACKUP',
      details: `Backed up as ${backupName} | ${driveUploadMessage}`
    });

    res.download(backupPath, backupName, (err) => {
      if (!err) {
        const backupDir = path.dirname(backupPath);
        const files = fs.readdirSync(backupDir).filter(f => f.startsWith('kvk_backup_')).sort().reverse();
        // Keep only last 5 backups
        files.slice(5).forEach(f => {
          try { fs.unlinkSync(path.join(backupDir, f)); } catch(e){}
        });
      }
      if (err) {
        console.error('Backup download error:', err);
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Backup failed: ' + err.message });
  }
});

router.post('/restore', verifyToken, requireAdmin, async (req, res) => {
  try {
    await ActivityLog.create({
      user_id: req.user.id,
      action: 'RESTORE',
      details: 'Restore initiated'
    });
    // Implementation of JSON restore would require a file upload middleware (multer)
    res.json({ success: true, message: 'Upload .json file to /backups folder and implement restore script.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/logs', verifyToken, requireAdmin, async (req, res) => {
  try {
    const logs = await ActivityLog.find()
      .populate('user_id', 'username full_name')
      .sort({ created_at: -1 })
      .limit(100)
      .lean();

    const mappedLogs = logs.map(l => ({
      ...l,
      username: l.user_id ? l.user_id.username : null,
      full_name: l.user_id ? l.user_id.full_name : 'System'
    }));

    res.json({ success: true, data: mappedLogs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
