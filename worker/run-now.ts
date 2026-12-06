// worker/run-now.ts: `npm run job:recurring` adds a recurring-bills job right now instead of
// waiting for 06:00. The running worker picks it up (start it with `npm run worker`).
import { getQueue } from "@/lib/queue";

async function main() {
  const queue = getQueue();
  const job = await queue.add("recurring-bills", {});
  console.log(`Queued recurring-bills job #${job.id}. Watch the worker's output.`);
  await queue.close();
  process.exit(0);
}

main();
