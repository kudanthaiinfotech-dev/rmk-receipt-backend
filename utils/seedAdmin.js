require('dotenv').config();
const connectDB = require('../config/db');
const Admin = require('../models/Admin');

const ensureSingleAdmin = async ({ updateIfExists = false } = {}) => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.warn('ADMIN_EMAIL or ADMIN_PASSWORD not set. Skipping admin initialization.');
    return null;
  }

  const existingAdmins = await Admin.find({});

  if (existingAdmins.length === 0) {
    const admin = await Admin.create({ email, password, role: 'admin' });
    console.log(`Single admin account initialized: ${admin.email}`);
    return admin;
  }

  const primaryAdmin = existingAdmins[0];
  if (updateIfExists) {
    primaryAdmin.email = email;
    primaryAdmin.password = password;
    await primaryAdmin.save();
    console.log(`Single admin account updated: ${primaryAdmin.email}`);
  }

  return primaryAdmin;
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await ensureSingleAdmin({ updateIfExists: true });
      process.exit(0);
    } catch (error) {
      console.error('Failed to seed admin:', error.message);
      process.exit(1);
    }
  })();
}

module.exports = { ensureSingleAdmin };
