import dayjs from 'dayjs';

export const DATE_FORMAT = 'YYYY-MM-DD' as const;

// The coworking is in Metz: instants coming from the API are read as days in this time zone
export const PARIS_TIMEZONE = 'Europe/Paris' as const;

/** Formats an instant in Paris time, not in UTC or in the browser's time zone. */
export const formatInParis = (instant: dayjs.ConfigType, format: string): string =>
  dayjs(instant).tz(PARIS_TIMEZONE).format(format);

/**
 * Day (`DATE_FORMAT`) an instant falls on in Paris, not in UTC or in the browser's time zone.
 * Today in Paris without argument.
 */
export const getParisDay = (instant?: dayjs.ConfigType): string =>
  formatInParis(instant, DATE_FORMAT);

// week should start on monday
export const WEEK_DAYS_INDEXES = [...Array(7).keys()].map((index) => (index + 1) % 7);
