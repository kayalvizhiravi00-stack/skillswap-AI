import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';

function parseDate(d) {
  if (!d) return null;
  if (d instanceof Date) return isValid(d) ? d : null;
  const parsed = typeof d === 'string' ? parseISO(d) : new Date(d);
  return isValid(parsed) ? parsed : null;
}

export function formatDate(d, pattern = 'MMM d, yyyy') {
  const date = parseDate(d);
  if (!date) return '—';
  return format(date, pattern);
}

export function formatDateTime(d) {
  const date = parseDate(d);
  if (!date) return '—';
  return format(date, 'MMM d, yyyy h:mm a');
}

export function formatTime(d) {
  const date = parseDate(d);
  if (!date) return '—';
  return format(date, 'h:mm a');
}

export function formatRelative(d) {
  const date = parseDate(d);
  if (!date) return '—';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function formatShortDate(d) {
  const date = parseDate(d);
  if (!date) return '—';
  return format(date, 'MMM d');
}

export function isFuture(d) {
  const date = parseDate(d);
  if (!date) return false;
  return date > new Date();
}

export function isPast(d) {
  const date = parseDate(d);
  if (!date) return false;
  return date < new Date();
}

export function minutesBetween(start, end) {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e) return 0;
  return Math.round((e - s) / 60000);
}
