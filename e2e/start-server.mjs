// Starts the dev server the e2e suite runs against (see playwright.config.ts):
// a fresh SQLite database each run, whose owner account ensureOwnerCreated()
// creates at boot from the OWNER_PHONE/OWNER_PASSWORD the config passes in.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";

const port = process.env.E2E_PORT;
const dbFile = process.env.DATABASE_URL.replace(/^file:/, "");
for (const f of [dbFile, `${dbFile}-journal`, `${dbFile}-wal`, `${dbFile}-shm`]) fs.rmSync(f, { force: true });

const push = spawnSync("npx prisma db push --accept-data-loss", { shell: true, stdio: "inherit" });
if (push.status !== 0) process.exit(push.status ?? 1);

// --webpack: Turbopack has no native bindings on Windows x64 (see AGENTS.md).
const dev = spawn(`npx next dev --webpack -p ${port}`, { shell: true, stdio: ["inherit", "inherit", "pipe"] });
// Next's dev server echoes the browser's console into the terminal, which
// buries the test results (media and analytics warnings from every page).
let pending = "";
dev.stderr.on("data", chunk => {
  const lines = (pending + chunk).split("\n");
  pending = lines.pop();
  for (const line of lines) if (!line.includes("[browser]")) process.stderr.write(line + "\n");
});
dev.on("exit", code => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => dev.kill(sig));
