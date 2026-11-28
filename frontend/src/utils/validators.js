export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function passwordStrength(password) {
  if (!password) return { score: 0, label: 'None', color: 'bg-gray-200' };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score, label: 'Weak', color: 'bg-red-400' };
  if (score <= 4) return { score, label: 'Fair', color: 'bg-yellow-400' };
  if (score <= 5) return { score, label: 'Strong', color: 'bg-blue-500' };
  return { score, label: 'Very Strong', color: 'bg-green-500' };
}

export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function isRequired(value) {
  return value !== null && value !== undefined && String(value).trim().length > 0;
}

export function minLength(value, min) {
  return String(value || '').length >= min;
}

export function maxLength(value, max) {
  return String(value || '').length <= max;
}

export function validateRegister({ full_name, email, password }) {
  const errors = {};
  if (!isRequired(full_name)) errors.full_name = 'Full name is required';
  if (!isRequired(email)) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!isRequired(password)) errors.password = 'Password is required';
  else if (!minLength(password, 8)) errors.password = 'Password must be at least 8 characters';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!isRequired(email)) errors.email = 'Email is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!isRequired(password)) errors.password = 'Password is required';
  return errors;
}
