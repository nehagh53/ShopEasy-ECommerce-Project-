// Tiny declarative validator. Usage: validate({ email: { required: true, pattern: /.../ } })
// Rule options: required, type ('string'|'number'|'boolean'), min, max (length for strings, value for numbers),
// integer, pattern, oneOf, label, message.
function validate(rules) {
  return (req, res, next) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const errors = {};

    for (const [field, rule] of Object.entries(rules)) {
      const label = rule.label || field;
      let value = body[field];
      if (typeof value === 'string') {
        value = value.trim();
        body[field] = value;
      }
      if (value === undefined || value === null || value === '') {
        if (rule.required) errors[field] = `${label} is required`;
        continue;
      }

      if (rule.type === 'number') {
        const n = typeof value === 'number' ? value : Number(value);
        if (!Number.isFinite(n)) { errors[field] = `${label} must be a number`; continue; }
        if (rule.integer && !Number.isInteger(n)) { errors[field] = `${label} must be a whole number`; continue; }
        if (rule.min !== undefined && n < rule.min) { errors[field] = `${label} must be at least ${rule.min}`; continue; }
        if (rule.max !== undefined && n > rule.max) { errors[field] = `${label} must be at most ${rule.max}`; continue; }
        body[field] = n;
      } else if (rule.type === 'boolean') {
        if (![true, false, 0, 1].includes(value)) { errors[field] = `${label} must be true or false`; continue; }
        body[field] = value === true || value === 1;
      } else {
        if (typeof value !== 'string') { errors[field] = `${label} must be text`; continue; }
        if (rule.min !== undefined && value.length < rule.min) { errors[field] = `${label} must be at least ${rule.min} characters`; continue; }
        if (rule.max !== undefined && value.length > rule.max) { errors[field] = `${label} must be at most ${rule.max} characters`; continue; }
        if (rule.pattern && !rule.pattern.test(value)) { errors[field] = rule.message || `${label} is invalid`; continue; }
        if (rule.oneOf && !rule.oneOf.includes(value)) { errors[field] = `${label} must be one of: ${rule.oneOf.join(', ')}`; continue; }
      }
    }

    const keys = Object.keys(errors);
    if (keys.length) return res.status(400).json({ error: errors[keys[0]], details: errors });
    req.body = body;
    next();
  };
}

module.exports = validate;
