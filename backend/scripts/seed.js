// Usage: npm run seed   (run from backend/)

require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const mongoose = require('mongoose');
const Organization = require('../models/Organization');
const User = require('../models/User');
const FeatureFlag = require('../models/FeatureFlag');

const DEMO_ORG_NAME = 'Acme Corp';
const DEMO_ADMIN_EMAIL = 'admin@acme.com';
const DEMO_ADMIN_PASSWORD = 'DemoPass123!';

async function seed() {
  await connectDB();

  let org = await Organization.findOne({ name: DEMO_ORG_NAME });
  if (!org) {
    org = await Organization.create({ name: DEMO_ORG_NAME });
    console.log(`Created organization: ${org.name}`);
  } else {
    console.log(`Organization already exists: ${org.name}`);
  }

  let admin = await User.findOne({ email: DEMO_ADMIN_EMAIL });
  if (!admin) {
    const passwordHash = await bcrypt.hash(DEMO_ADMIN_PASSWORD, 10);
    admin = await User.create({
      email: DEMO_ADMIN_EMAIL,
      passwordHash,
      organization: org._id,
      role: 'orgadmin',
    });
    console.log(`Created org admin: ${admin.email} / ${DEMO_ADMIN_PASSWORD}`);
  } else {
    console.log(`Org admin already exists: ${admin.email}`);
  }

  const demoFlags = [
    { key: 'dark_mode', enabled: true },     
    { key: 'new_checkout_flow', enabled: false },
    { key: 'beta_dashboard', enabled: true },
    { key: 'analytics_dashboard' , enabled: true},
    { key: 'ai_assistant' , enabled: false},
    { key: 'advanced_search' , enabled: true},
    { key: 'notifications' , enabled: true},
    { key: 'voice_search' , enabled: false},
    { key: 'wishlist' , enabled: false},
    { key: 'export_reports' , enabled: true},

  ];

  for (const flag of demoFlags) {
    const exists = await FeatureFlag.findOne({ organization: org._id, key: flag.key });
    if (!exists) {
      await FeatureFlag.create({ ...flag, organization: org._id });
      console.log(`Created flag: ${flag.key} (${flag.enabled ? 'enabled' : 'disabled'})`);
    }
  }

  console.log('\nSeed complete. Log in to the Org Admin app with:');
  console.log(`  Email:    ${DEMO_ADMIN_EMAIL}`);
  console.log(`  Password: ${DEMO_ADMIN_PASSWORD}`);
  console.log(`\nSuper Admin credentials come from your .env (SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD).`);

  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
