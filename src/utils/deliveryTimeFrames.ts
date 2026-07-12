const BASE_START_MINUTES = 19 * 60 + 15; // 7:15 PM in minutes
const WINDOW_DURATION = 45; // 45-minute delivery window
const STAGGER_INTERVAL = 10; // 10-minute delay between consecutive orders
const LATE_WARNING_MINUTES = 22 * 60 + 15; // 10:15 PM

export interface TimeFrame {
  start: string; // "19:15" format (24h for storage)
  end: string;
}

export interface TimeFrameDisplay {
  startFormatted: string; // "7:15 PM" format
  endFormatted: string;
  isLate: boolean;
}

function minutesToTime24(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function time24ToMinutes(time24: string): number {
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}

function minutesToDisplay(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function addMinutesToTime24(time24: string, minutes: number): string {
  return minutesToTime24(time24ToMinutes(time24) + minutes);
}

export function calculateTimeFrame(index: number): TimeFrame {
  const startMinutes = BASE_START_MINUTES + index * STAGGER_INTERVAL;
  const endMinutes = startMinutes + WINDOW_DURATION;
  return {
    start: minutesToTime24(startMinutes),
    end: minutesToTime24(endMinutes),
  };
}

export function formatTimeFrame(timeFrame: TimeFrame): TimeFrameDisplay {
  const startMinutes = time24ToMinutes(timeFrame.start);
  const endMinutes = time24ToMinutes(timeFrame.end);
  return {
    startFormatted: minutesToDisplay(startMinutes),
    endFormatted: minutesToDisplay(endMinutes),
    isLate: endMinutes > LATE_WARNING_MINUTES,
  };
}

export function parseTimeInput(value: string): string | null {
  if (!value || !value.includes(':')) return null;
  const [h, m] = value.split(':').map(Number);
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
