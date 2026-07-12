import { formatMexicoDateTime, toMexicoDateString } from './timezone';

/**
 * Format date string without timezone conversion (legacy function)
 * @deprecated Use formatMexicoDate or formatMexicoDateTime instead for timezone-aware formatting
 */
export const formatDateWithoutTimezone = (dateString: string): string => {
  if (!dateString) return '';

  const [year, month, day] = dateString.split('T')[0].split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Format date string without timezone conversion (legacy function)
 * @deprecated Use formatMexicoDate or formatMexicoDateTime instead for timezone-aware formatting
 */
export const formatDateLongWithoutTimezone = (dateString: string): string => {
  if (!dateString) return '';

  const [year, month, day] = dateString.split('T')[0].split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

/**
 * Format date-time string without timezone conversion (legacy function)
 * @deprecated Use formatMexicoDateTime instead for timezone-aware formatting
 */
export const formatDateTimeWithoutTimezone = (dateString: string): string => {
  if (!dateString) return '';

  const [year, month, day] = dateString.split('T')[0].split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Format date for CSV export without timezone conversion (legacy function)
 * @deprecated Use formatMexicoDateForCSV instead for timezone-aware formatting
 */
export const formatDateForCSV = (dateString: string): string => {
  if (!dateString) return '';

  const [year, month, day] = dateString.split('T')[0].split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));

  return date.toLocaleDateString('es-ES');
};

// ============================================
// New timezone-aware formatting functions
// ============================================

/**
 * Format date in Mexico City timezone (short format)
 * Example: "20 ene 2025"
 */
export const formatMexicoDate = (dateString: string): string => {
  if (!dateString) return '';

  const date = new Date(dateString);
  return date.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Format date in Mexico City timezone (long format)
 * Example: "20 de enero de 2025"
 */
export const formatMexicoDateLong = (dateString: string): string => {
  if (!dateString) return '';

  return formatMexicoDateTime(dateString, false);
};

/**
 * Format date-time in Mexico City timezone
 * Example: "20 de enero de 2025, 15:30"
 */
export const formatMexicoDateTimeDisplay = (dateString: string): string => {
  if (!dateString) return '';

  return formatMexicoDateTime(dateString, true);
};

/**
 * Format date for CSV export in Mexico City timezone
 * Example: "20/01/2025"
 */
export const formatMexicoDateForCSV = (dateString: string): string => {
  if (!dateString) return '';

  const date = new Date(dateString);
  return date.toLocaleDateString('es-MX', {
    timeZone: 'America/Mexico_City'
  });
};

/**
 * Format date as YYYY-MM-DD in Mexico City timezone
 * Example: "2025-01-20"
 */
export const formatMexicoDateISO = (dateString: string): string => {
  if (!dateString) return '';

  return toMexicoDateString(dateString);
};
