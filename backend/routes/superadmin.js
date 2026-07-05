const express = require('express');
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const { authenticate, requireRole } = require('../middleware/auth');
const { isNonEmptyString } = require('../utils/validators');

const router = express.Router();

// POST /api/superadmin/login
// Compares against static env-based credentials — per assignment spec,
// there is no signup and no DB record for the Super Admin.
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const validEmail = email === process.env.SUPERADMIN_EMAIL;
  const validPassword = password === process.env.SUPERADMIN_PASSWORD;

  if (!validEmail || !validPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { role: 'superadmin', email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  res.json({ token });
});

// POST /api/superadmin/organizations  (protected: superadmin only)
router.post('/organizations', authenticate, requireRole('superadmin'), async (req, res) => {
  try {
    const { name } = req.body;
    if (!isNonEmptyString(name, 100)) {
      return res.status(400).json({ error: 'Organization name is required and must be under 100 characters' });
    }

    const existing = await Organization.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ error: 'An organization with this name already exists' });
    }

    const org = await Organization.create({ name: name.trim() });
    res.status(201).json(org);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create organization' });
  }
});

// GET /api/superadmin/organizations  (protected: superadmin only)
router.get('/organizations', authenticate, requireRole('superadmin'), async (req, res) => {
  try {
    const orgs = await Organization.find().sort({ createdAt: -1 });
    res.json(orgs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

module.exports = router;
