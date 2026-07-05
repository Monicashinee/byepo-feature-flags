const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
  },
  { timestamps: true }
);

// A feature key must be unique WITHIN an organization, but the same key
// (e.g. "dark_mode") can exist independently across different orgs.
// This compound index is the crux of the multi-tenancy data model.
featureFlagSchema.index({ organization: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('FeatureFlag', featureFlagSchema);
