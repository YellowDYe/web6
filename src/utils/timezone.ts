/**
 * Timezone Utilities for Mexico City Time (America/Mexico_City)
 *
 * Mexico City is in Central Standard Time (CST) UTC-6:00
 *
 * These utilities ensure consistent date/time handling across the application,
 * particularly important for invoice generation, order processing, and delivery scheduling.
 */

const MEXICO_CITY_TIMEZONE = 'America/Mexico_City';
const MEXICO_CITY_OFFSET_HOURS = -6; // UTC-6

/**
 * Get the current date and time in Mexico City timezone
 * @returns Date object representing current Mexico City time
 */
export function getCurrentMexicoDate(): Date {
  // Get current time in Mexico City timezone
  const now = new Date();
  const mexicoTimeString = now.toLocaleString('en-US', {
    timeZone: MEXICO_CITY_TIMEZONE
  });
  return new Date(mexicoTimeString);
}

/**
 * Get the current date in Mexico City timezone formatted as YYYY-MM-DD
 * @returns Date string in YYYY-MM-DD format
 */
export function getCurrentMexicoDateString(): string {
  const mexicoDate = getCurrentMexicoDate();
  return formatDateToYYYYMMDD(mexicoDate);
}

/**
 * Format a Date object to YYYY-MM-DD string
 * @param date Date object to format
 * @returns Date string in YYYY-MM-DD format
 */
export function formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Convert a date to Mexico City timezone and format as YYYY-MM-DD
 * @param date Date object or ISO string to convert
 * @returns Date string in YYYY-MM-DD format in Mexico City timezone
 */
export function toMexicoDateString(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const mexicoTimeString = dateObj.toLocaleString('en-US', {
    timeZone: MEXICO_CITY_TIMEZONE
  });
  const mexicoDate = new Date(mexicoTimeString);
  return formatDateToYYYYMMDD(mexicoDate);
}

/**
 * Add days to current Mexico City date
 * @param days Number of days to add (can be negative)
 * @returns Date object representing the new date in Mexico City timezone
 */
export function addDaysToMexicoDate(days: number): Date {
  const mexicoDate = getCurrentMexicoDate();
  mexicoDate.setDate(mexicoDate.getDate() + days);
  return mexicoDate;
}

/**
 * Get date string in Mexico City timezone with specified days offset
 * @param days Number of days to add to current date
 * @returns Date string in YYYY-MM-DD format
 */
export function getMexicoDateStringWithOffset(days: number): string {
  const date = addDaysToMexicoDate(days);
  return formatDateToYYYYMMDD(date);
}

/**
 * Create a Date object from YYYY-MM-DD string in Mexico City timezone
 * @param dateString Date string in YYYY-MM-DD format
 * @returns Date object representing the date in Mexico City timezone
 */
export function parseMexicoDateString(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);
  // Create date at noon Mexico City time to avoid DST issues
  const dateString12Noon = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T12:00:00`;
  const date = new Date(dateString12Noon);
  const mexicoTimeString = date.toLocaleString('en-US', {
    timeZone: MEXICO_CITY_TIMEZONE
  });
  return new Date(mexicoTimeString);
}

/**
 * Format a date for display in Mexico City timezone
 * @param date Date object or ISO string
 * @param includeTime Whether to include time in the output
 * @returns Formatted date string in Spanish
 */
export function formatMexicoDateTime(date: Date | string, includeTime: boolean = false): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;

  const options: Intl.DateTimeFormatOptions = {
    timeZone: MEXICO_CITY_TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };

  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }

  return dateObj.toLocaleString('es-MX', options);
}

/**
 * Check if two dates are the same day in Mexico City timezone
 * @param date1 First date
 * @param date2 Second date
 * @returns True if both dates are the same day in Mexico City
 */
export function isSameMexicoDay(date1: Date | string, date2: Date | string): boolean {
  const dateString1 = toMexicoDateString(date1);
  const dateString2 = toMexicoDateString(date2);
  return dateString1 === dateString2;
}

/**
 * Get the start of day (midnight) in Mexico City timezone
 * @param date Optional date, defaults to current date
 * @returns Date object representing midnight in Mexico City
 */
export function getMexicoStartOfDay(date?: Date | string): Date {
  const targetDate = date ? (typeof date === 'string' ? new Date(date) : date) : getCurrentMexicoDate();
  const dateString = toMexicoDateString(targetDate);
  const [year, month, day] = dateString.split('-').map(Number);

  // Create a date string for midnight Mexico City time
  const midnightString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00`;
  const date00 = new Date(midnightString);
  const mexicoTimeString = date00.toLocaleString('en-US', {
    timeZone: MEXICO_CITY_TIMEZONE
  });
  return new Date(mexicoTimeString);
}

/**
 * Get the end of day (23:59:59) in Mexico City timezone
 * @param date Optional date, defaults to current date
 * @returns Date object representing end of day in Mexico City
 */
export function getMexicoEndOfDay(date?: Date | string): Date {
  const startOfDay = getMexicoStartOfDay(date);
  startOfDay.setHours(23, 59, 59, 999);
  return startOfDay;
}

/**
 * Convert UTC timestamp to Mexico City timezone
 * @param utcDate Date in UTC
 * @returns Date object in Mexico City timezone
 */
export function utcToMexicoCity(utcDate: Date | string): Date {
  const dateObj = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
  const mexicoTimeString = dateObj.toLocaleString('en-US', {
    timeZone: MEXICO_CITY_TIMEZONE
  });
  return new Date(mexicoTimeString);
}

/**
 * Get timezone offset for Mexico City (in hours)
 * @returns Number of hours offset from UTC (typically -6)
 */
export function getMexicoCityOffsetHours(): number {
  return MEXICO_CITY_OFFSET_HOURS;
}

/**
 * Get timezone name
 * @returns Timezone identifier string
 */
export function getMexicoCityTimezone(): string {
  return MEXICO_CITY_TIMEZONE;
}

/**
 * Get the current timestamp in ISO format for Mexico City timezone
 * This is suitable for timestamptz database columns
 * @returns ISO timestamp string (e.g., "2026-01-17T15:30:00.000Z")
 */
export function getCurrentMexicoTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Convert a date/time to ISO timestamp string for database storage
 * @param date Date object, ISO string, or date string to convert
 * @returns ISO timestamp string suitable for timestamptz columns
 */
export function toISOTimestamp(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toISOString();
}
