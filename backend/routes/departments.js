// backend/routes/departments.js
const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const { verifyToken, requireAdmin } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const rows = await Department.find({ is_active: true }).sort('name');
    
    // Map _id to id
    const mappedRows = rows.map(r => ({
      id: r._id,
      name: r.name,
      is_active: r.is_active
    }));
    
    res.json({ success: true, data: mappedRows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/', verifyToken, requireAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Name required' });
  
  try {
    const newDept = await Department.create({ name: name.trim() });
    res.status(201).json({ success: true, id: newDept._id });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409).json({ success: false, message: 'Department already exists' });
    } else {
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
});

router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    await Department.findByIdAndUpdate(req.params.id, { is_active: false });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
