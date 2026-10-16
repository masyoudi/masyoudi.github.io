export type TimestampUnit = 'seconds' | 'milliseconds' | 'microseconds' | 'nanoseconds';

export interface TimestampDetails {
  date: Date;
  unit: TimestampUnit;
  epochSeconds: number;
  epochMilliseconds: number;
  epochMicroseconds: string;
  epochNanoseconds: string;
  isoUtc: string;
  utcString: string;
  localString: string;
  relativeTime: string;
  year: number;
  monthName: string;
  dayOfMonth: number;
  weekdayName: string;
  dayOfYear: number;
  weekNumber: number;
  isLeapYear: boolean;
  unixDays: number;
}

export function detectTimestampUnit(value: bigint): TimestampUnit {
  const abs = value < 0n ? -value : value;
  // Thresholds based on absolute magnitude:
  // ~300 billion (approx year 11400 in seconds, or year 1979 in ms)
  // Standard timestamps in seconds around 2026 are ~1.78e9 (10 digits).
  // Milliseconds are ~1.78e12 (13 digits).
  // Microseconds are ~1.78e15 (16 digits).
  // Nanoseconds are ~1.78e18 (19 digits).
  if (abs < 300_000_000_000n) {
    return 'seconds';
  }
  if (abs < 300_000_000_000_000n) {
    return 'milliseconds';
  }
  if (abs < 300_000_000_000_000_000n) {
    return 'microseconds';
  }
  return 'nanoseconds';
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

export function getDayOfYear(date: Date): number {
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const diff = date.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay) + 1;
}

export function getIsoWeek(date: Date): number {
  const target = new Date(date.valueOf());
  const dayNr = (date.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

export function formatRelativeTime(targetDate: Date, baseDate = new Date()): string {
  const elapsedSeconds = Math.round((targetDate.getTime() - baseDate.getTime()) / 1000);

  if (Math.abs(elapsedSeconds) < 10) {
    return 'just now';
  }

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const cutoffs = [
    { limit: 60, unit: 'second', divisor: 1 },
    { limit: 3600, unit: 'minute', divisor: 60 },
    { limit: 86400, unit: 'hour', divisor: 3600 },
    { limit: 86400 * 30, unit: 'day', divisor: 86400 },
    { limit: 86400 * 365, unit: 'month', divisor: 86400 * 30 },
    { limit: Infinity, unit: 'year', divisor: 86400 * 365 }
  ] as const;

  for (const { limit, unit, divisor } of cutoffs) {
    if (Math.abs(elapsedSeconds) < limit) {
      return rtf.format(Math.round(elapsedSeconds / divisor), unit);
    }
  }

  return targetDate.toISOString();
}

export function getBrowserTimezone(): { name: string; offsetFormatted: string } {
  try {
    const name = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    const offsetMinutes = -new Date().getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absMin = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absMin / 60)).padStart(2, '0');
    const mins = String(absMin % 60).padStart(2, '0');
    return {
      name,
      offsetFormatted: `UTC${sign}${hours}:${mins}`
    };
  }
  catch {
    return { name: 'Local', offsetFormatted: 'UTC' };
  }
}

export function parseTimestampInput(rawInput: string, forcedUnit?: TimestampUnit): TimestampDetails {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Input is empty.');
  }

  let epochMs: number;
  let detectedUnit: TimestampUnit = forcedUnit || 'seconds';

  // Check if input is a numeric timestamp (supports negative numbers)
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    // If floating point, parse as float seconds or milliseconds
    if (trimmed.includes('.')) {
      const floatVal = Number.parseFloat(trimmed);
      if (Number.isNaN(floatVal)) {
        throw new Error('Invalid numeric timestamp.');
      }
      if (!forcedUnit) {
        detectedUnit = Math.abs(floatVal) < 300_000_000_000 ? 'seconds' : 'milliseconds';
      }
      epochMs = detectedUnit === 'seconds' ? Math.round(floatVal * 1000) : Math.round(floatVal);
    }
    else {
      let epochBigInt: bigint;
      try {
        epochBigInt = BigInt(trimmed);
      }
      catch {
        throw new Error('Numeric value is out of range for integer parsing.');
      }

      if (!forcedUnit) {
        detectedUnit = detectTimestampUnit(epochBigInt);
      }

      switch (detectedUnit) {
        case 'seconds':
          epochMs = Number(epochBigInt * 1000n);
          break;
        case 'milliseconds':
          epochMs = Number(epochBigInt);
          break;
        case 'microseconds':
          epochMs = Number(epochBigInt / 1000n);
          break;
        case 'nanoseconds':
          epochMs = Number(epochBigInt / 1_000_000n);
          break;
      }
    }
  }
  else {
    // Parse as ISO string, RFC string, or human date format
    const parsedDate = new Date(trimmed);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error(`Could not parse date string: "${trimmed}". Use an epoch number, ISO 8601, or RFC 2822 format.`);
    }
    epochMs = parsedDate.getTime();
    detectedUnit = 'milliseconds';
  }

  const date = new Date(epochMs);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Resulting date is out of range for JavaScript Date.');
  }

  const epochSec = Math.floor(epochMs / 1000);
  const secBig = BigInt(epochSec);
  const msBig = BigInt(epochMs);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const weekdayNames = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];

  const year = date.getUTCFullYear();

  return {
    date,
    unit: detectedUnit,
    epochSeconds: epochSec,
    epochMilliseconds: epochMs,
    epochMicroseconds: (msBig * 1000n).toString(),
    epochNanoseconds: (msBig * 1_000_000n).toString(),
    isoUtc: date.toISOString(),
    utcString: date.toUTCString(),
    localString: date.toString(),
    relativeTime: formatRelativeTime(date),
    year,
    monthName: monthNames[date.getUTCMonth()] || '',
    dayOfMonth: date.getUTCDate(),
    weekdayName: weekdayNames[date.getUTCDay()] || '',
    dayOfYear: getDayOfYear(date),
    weekNumber: getIsoWeek(date),
    isLeapYear: isLeapYear(year),
    unixDays: Math.floor(secBig < 0n ? Number(secBig) / 86400 : epochSec / 86400)
  };
}
