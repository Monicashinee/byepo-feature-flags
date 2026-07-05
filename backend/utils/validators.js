const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Feature keys are used as identifiers (e.g. in code as `isFeatureEnabled('dark_mode')`),
// so we constrain them to a safe, predictable format rather than allowing any string.
const FEATURE_KEY_RE = /^[a-z0-9_]+$/;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}

function isValidFeatureKey(key) {
  return typeof key === 'string' && FEATURE_KEY_RE.test(key.trim()) && key.trim().length <= 100;
}

function isNonEmptyString(value, maxLength = 200) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

module.exports = { isValidEmail, isValidFeatureKey, isNonEmptyString };
