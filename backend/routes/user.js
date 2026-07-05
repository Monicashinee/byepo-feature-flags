const express = require('express');
const Organization = require('../models/Organization');
const FeatureFlag = require('../models/FeatureFlag');

const router = express.Router();

// GET /api/public/organizations
router.get('/organizations', async (req, res) => {
  try {
    const orgs = await Organization.find().select('_id name').sort({ name: 1 });
    res.json(orgs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

// POST /api/public/check-flag
// End users are NOT authenticated per the spec — they just pick their org
// and a feature key, and get back whether it's enabled.
router.post('/check-flag', async (req, res) => {
  try {
    const { organizationId, featureKey } = req.body;

    if (!organizationId || !featureKey) {
      return res.status(400).json({ error: 'organizationId and featureKey are required' });
    }

    const flag = await FeatureFlag.findOne({ organization: organizationId, key: featureKey.trim() });

    if (!flag) {
      return res.json({ key: featureKey.trim(), enabled: false, found: false });
    }

    res.json({ key: flag.key, enabled: flag.enabled, found: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check feature flag' });
  }
});

module.exports = router;
