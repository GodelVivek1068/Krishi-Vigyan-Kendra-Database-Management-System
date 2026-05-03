// backend/database.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Department = require('./models/Department');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/kvk-system';

async function initDatabase() {
  try {
    // Establish connection to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connected successfully');

    // Seed default departments
    const defaultDeps = [
      'Agricultural Extension', 'Agronomy', 'Horticulture',
      'Animal Husbandry', 'Fisheries', 'Home Science', 'Plant Protection'
    ];
    for (const name of defaultDeps) {
      await Department.updateOne(
        { name },
        { $setOnInsert: { name, is_active: true } },
        { upsert: true }
      );
    }

    // Seed default Admin User
    const existingAdmin = await User.findOne({ username: 'admin' });
    if (!existingAdmin) {
      const hashedAdmin = await bcrypt.hash('Admin@123', 12);
      await User.create({
        username: 'admin',
        password: hashedAdmin,
        full_name: 'System Administrator',
        role: 'admin',
        department: 'All Departments',
      });
      console.log('🌱 Seeded default admin user');
    }

    // Seed default Viewer User
    const existingViewer = await User.findOne({ username: 'viewer' });
    if (!existingViewer) {
      const hashedViewer = await bcrypt.hash('Viewer@123', 12);
      await User.create({
        username: 'viewer',
        password: hashedViewer,
        full_name: 'Field Viewer',
        role: 'viewer',
        department: 'Agronomy',
      });
      console.log('🌱 Seeded default viewer user');
    }

    console.log('✅ Default seed data verified');
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error);
    process.exit(1); // Exit process with failure
  }
}

// Stub getDB for backwards compatibility with parts of the code yet to be refactored
function getDB() {
  // It won't return better-sqlite3 instance anymore.
  // We throw an error to easily identify places where it is still used
  throw new Error("getDB() is deprecated. Uses Mongoose models directly instead.");
}

module.exports = { initDatabase, getDB };
