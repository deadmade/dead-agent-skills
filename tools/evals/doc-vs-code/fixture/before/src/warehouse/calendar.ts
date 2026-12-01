// The warehouse works on Berlin time.
import { DAY, HOUR } from '../clock.ts';

const BERLIN_OFFSET_MS = HOUR;

const onBerlinClock = (date: Date): Date => new Date(date.getTime() + BERLIN_OFFSET_MS);

/** The hour on a clock in Berlin. */
export const berlinHour = (date: Date): number => onBerlinClock(date).getUTCHours();

/** The calendar day in Berlin, as YYYY-MM-DD. */
export const berlinDay = (date: Date): string => onBerlinClock(date).toISOString().slice(0, 10);

const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(day: string): Date {
  const date = new Date(`${day}T00:00:00Z`);
  if (!DAY_FORMAT.test(day) || Number.isNaN(date.getTime())) throw new RangeError(`${day} is not a day`);
  return date;
}

/** The calendar day after `day`, both as YYYY-MM-DD. */
export const nextDay = (day: string): string => new Date(parseDay(day).getTime() + DAY).toISOString().slice(0, 10);

/** The days from `from` to `to`, both included, as YYYY-MM-DD. */
export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = nextDay(day)) days.push(day);
  return days;
}
