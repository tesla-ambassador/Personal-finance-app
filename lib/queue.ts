// lib/queue.ts: the BullMQ queue, shared by the API (adds jobs) and the worker (runs them).
import { Queue } from "bullmq";
import IORedis from "ioredis";

export const QUEUE_NAME = "finance";

// Every job the worker knows how to run, and the data it needs.
export type JobData = {
  "recurring-bills": Record<string, never>; // pays due recurring bills for every user
  "check-budgets": { userId: number }; // records an alert for each budget over its limit
};
export type JobName = keyof JobData;

const globalForQueue = globalThis as unknown as { queue?: Queue };

function getQueue(): Queue {
  if (!globalForQueue.queue) {
    globalForQueue.queue = new Queue(QUEUE_NAME, {
      connection: new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
        maxRetriesPerRequest: 1,
      }),
      defaultJobOptions: {
        attempts: 3, // retry a failed job twice more...
        backoff: { type: "exponential", delay: 5_000 }, // ...after 5s, then 10s
        removeOnComplete: 100, // keep the last 100 finished jobs for debugging
        removeOnFail: 500,
      },
    });
  }
  return globalForQueue.queue;
}

/**
 * Adds a job for the worker. Used from API routes, so it never throws: if Redis is down the
 * request still succeeds and the job is skipped (both jobs are safe to run again later).
 */
export async function enqueue<N extends JobName>(name: N, data: JobData[N], jobId?: string) {
  try {
    // A jobId deduplicates: adding the same id again while it's waiting does nothing.
    await getQueue().add(name, data, jobId ? { jobId } : undefined);
  } catch (err) {
    console.warn(`[queue] could not add ${name}:`, (err as Error).message);
  }
}

export { getQueue };
