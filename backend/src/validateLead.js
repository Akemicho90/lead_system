const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLeadPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: { form: 'Request body must be a JSON object.' } };
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';
  const websiteUrlRaw = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : '';

  const errors = {};

  if (!name || name.length < 2 || name.length > 120) {
    errors.name = 'Please enter your full name (2–120 characters).';
  }

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!businessName || businessName.length < 2 || businessName.length > 160) {
    errors.businessName = 'Please enter your business name (2–160 characters).';
  }

  let normalizedUrl = websiteUrlRaw;
  if (!websiteUrlRaw) {
    errors.websiteUrl = 'Please enter your website URL.';
  } else {
    try {
      const parsed = new URL(websiteUrlRaw);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.websiteUrl = 'Website URL must start with http:// or https://.';
      } else {
        normalizedUrl = parsed.toString();
      }
    } catch {
      errors.websiteUrl = 'Please enter a valid website URL (e.g., https://example.com).';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name,
      email,
      businessName,
      websiteUrl: normalizedUrl,
    },
  };
}
