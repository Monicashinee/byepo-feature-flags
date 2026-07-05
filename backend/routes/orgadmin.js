const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Organization = require('../models/Organization');
const FeatureFlag = require('../models/FeatureFlag');
const { authenticate, requireRole } = require('../middleware/auth');
const { isValidEmail, isValidFeatureKey } = require('../utils/validators');

const router = express.Router();

// POST /api/orgadmin/signup
// Org admin must belong to an org that a Super Admin already created.
router.post('/signup', async (req, res) => {
  try {
    const { email, password, organizationId } = req.body;

    if (!email || !password || !organizationId) {
      return res.status(400).json({ error: 'email, password, and organizationId are required' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const org = await Organization.findById(organizationId);
    if (!org) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      organization: org._id,
      role: 'orgadmin',
    });

    res.status(201).json({
      id: user._id,
      email: user.email,
      organization: { id: org._id, name: org.name },
    });
  } catch (err) {
    res.status(500).json({ error: 'Signup failed' });
  }
});

// POST /api/orgadmin/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { role: 'orgadmin', userId: user._id, organizationId: user.organization, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// --- Feature flag CRUD — all scoped to req.user.organizationId from the JWT ---
// This is the key tenancy guard: we never trust an org id from the request
// body/params for these routes, only the one embedded in the admin's token.

// GET /api/orgadmin/flags
router.get('/flags', authenticate, requireRole('orgadmin'), async (req, res) => {
  try {
    const flags = await FeatureFlag.find({ organization: req.user.organizationId }).sort({ createdAt: -1 });
    res.json(flags);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch feature flags' });
  }
});

// POST /api/orgadmin/flags
router.post('/flags', authenticate, requireRole('orgadmin'), async (req, res) => {
  try {
    const { key, enabled } = req.body;
    if (!isValidFeatureKey(key)) {
      return res.status(400).json({ error: 'Feature key must be lowercase letters, numbers, and underscores only (max 100 chars)' });
    }

    const flag = await FeatureFlag.create({
      key: key.trim(),
      enabled: Boolean(enabled),
      organization: req.user.organizationId,
    });
    res.status(201).json(flag);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'A flag with this key already exists for your organization' });
    }
    res.status(500).json({ error: 'Failed to create feature flag' });
  }
});

// PUT /api/orgadmin/flags/:id
router.put('/flags/:id', authenticate, requireRole('orgadmin'), async (req, res) => {
  try {
    const { key, enabled } = req.body;

    // Scope the query by organization too, not just _id — prevents an org
    // admin from editing another org's flag by guessing/reusing an id.
    const flag = await FeatureFlag.findOne({ _id: req.params.id, organization: req.user.organizationId });
    if (!flag) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    if (key !== undefined) {
      if (!isValidFeatureKey(key)) {
        return res.status(400).json({ error: 'Feature key must be lowercase letters, numbers, and underscores only (max 100 chars)' });
      }
      flag.key = key.trim();
    }
    if (enabled !== undefined) flag.enabled = Boolean(enabled);
    await flag.save();

    res.json(flag);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update feature flag' });
  }
});

// DELETE /api/orgadmin/flags/:id
router.delete('/flags/:id', authenticate, requireRole('orgadmin'), async (req, res) => {
  try {
    const flag = await FeatureFlag.findOneAndDelete({ _id: req.params.id, organization: req.user.organizationId });
    if (!flag) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }
    res.json({ message: 'Feature flag deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete feature flag' });
  }
});

module.exports = router;
