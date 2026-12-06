// worker/index.ts: the background worker. A separate, always-running Node process (not part of
// Next.js): `npm run worker`. It takes jobs off the BullMQ queue in Redis and runs them.
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { getQueue, QUEUE_NAME, type JobData, type JobName } from "@/lib/queue";
import { runCheckBudgets, runRecurringBills } from "@/lib/jobs";
import { db } from "@/lib/db";

// BullMQ workers wait on Redis with blocking commands, which need maxRetriesPerRequest: null.
const connection = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const worker = new Worker<JobData[JobName], unknown, JobName>(
  QUEUE_NAME,
  async (job) => {
    switch (job.name) {
      case "recurring-bills":
        return runRecurringBills();
      case "check-budgets":
        return runCheckBudgets((job.data as JobData["check-budgets"]).userId);
      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  },
  { connection, concurrency: 5 },
);

worker.on("completed", (job, result) =>
  console.log(`[worker] ${job.name} #${job.id} done`, JSON.stringify(result)),
);
worker.on("failed", (job, err) =>
  console.error(`[worker] ${job?.name} #${job?.id} failed (attempt ${job?.attemptsMade}):`, err.message),
);

// Pay recurring bills every day at 06:00 UTC. upsert = create it, or update it if it exists,
// so restarting the worker never creates a second schedule.
getQueue()
  .upsertJobScheduler(
    "daily-recurring-bills",
    { pattern: "0 6 * * *", tz: "UTC" },
    { name: "recurring-bills", data: {} },
  )
  .then(() => console.log("[worker] running. Recurring bills are scheduled daily at 06:00 UTC."));

// Finish the current job before exiting when stopped (Ctrl+C, or a deploy).
async function shutdown() {
  console.log("[worker] shutting down...");
  await worker.close();
  await getQueue().close();
  await db.end();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
