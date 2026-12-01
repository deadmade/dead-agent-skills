import { DAY, MINUTE } from './clock.ts';
import { expireOverdue } from './expiry.ts';
import { pruneRateLimits } from './rate-limit.ts';
import { dailySales, reportCsv } from './reports.ts';

export interface Job {
  name: string;
  everyMs: number;
  run: (now: Date) => void;
}

export const JOBS: readonly Job[] = [
  { name: 'expire-unpaid', everyMs: MINUTE, run: (now) => void expireOverdue(now) },
  { name: 'prune-rate-limits', everyMs: 10 * MINUTE, run: pruneRateLimits },
  { name: 'daily-report', everyMs: DAY, run: (now) => console.log(reportCsv(dailySales(now))) },
];

/** Starts every job on its interval. Returns a function that stops them. */
export function startJobs(): () => void {
  const timers = JOBS.map((job) => setInterval(() => job.run(new Date()), job.everyMs));
  return () => {
    for (const timer of timers) clearInterval(timer);
  };
}
