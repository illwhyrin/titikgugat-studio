/**
 * Titik Gugat - Idempotent Sanity CORS Configurator
 * Registers live web (no-credentials), Studio custom domain (credentials),
 * and local dev/test origins on project xmnvbh1m.
 */
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const STUDIO_DIR = path.join(ROOT, "studio");

const REQUIRED_ORIGINS = [
  { origin: "https://studio.titikgugat.my.id", credentials: true },
  { origin: "https://titikgugat.my.id", credentials: false },
  { origin: "https://www.titikgugat.my.id", credentials: false },
  { origin: "http://localhost:3333", credentials: true },
  { origin: "http://localhost:4173", credentials: false },
  { origin: "http://127.0.0.1:4173", credentials: false },
  { origin: "http://localhost:4174", credentials: false },
  { origin: "http://127.0.0.1:4174", credentials: false },
  { origin: "http://localhost:5173", credentials: false },
  { origin: "http://localhost:3000", credentials: false }
];

function runSanity(args) {
  const binArgs = ["sanity", ...args];
  if (process.platform === "win32") {
    const cmdLine = `npx ${binArgs.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}`;
    return execFileSync("cmd.exe", ["/d", "/s", "/c", cmdLine], {
      cwd: STUDIO_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"]
    });
  }
  return execFileSync("npx", binArgs, {
    cwd: STUDIO_DIR,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function main() {
  console.log("Checking Sanity CORS origins & dataset visibility for project xmnvbh1m...");

  const visibility = runSanity(["dataset", "visibility", "get", "production"]).trim();
  console.log(`  Dataset production visibility: ${visibility}`);
  if (visibility !== "public") {
    throw new Error(
      `Expected production dataset visibility "public", got "${visibility}". Public CDN reads require a public dataset.`
    );
  }

  const rawList = runSanity(["cors", "list"]);
  const existing = new Set(
    rawList
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^https?:\/\//i.test(line))
  );

  for (const entry of REQUIRED_ORIGINS) {
    if (existing.has(entry.origin)) {
      console.log(
        `  [OK] Already registered: ${entry.origin} (${entry.credentials ? "credentials" : "public"})`
      );
      continue;
    }
    const args = [
      "cors",
      "add",
      entry.origin,
      entry.credentials ? "--credentials" : "--no-credentials"
    ];
    try {
      runSanity(args);
      console.log(
        `  [ADD] Registered: ${entry.origin} (${entry.credentials ? "credentials" : "no-credentials"})`
      );
    } catch (err) {
      const msg = `${err?.stderr || ""}\n${err?.stdout || ""}\n${err?.message || ""}`;
      if (/already exists/i.test(msg)) {
        console.log(`  [OK] Already exists: ${entry.origin}`);
      } else {
        throw err;
      }
    }
  }

  console.log("\nFinal CORS origin list on xmnvbh1m:");
  console.log(runSanity(["cors", "list"]).trim());
}

try {
  main();
} catch (err) {
  console.error("CORS configuration failed:", err?.message || err);
  if (err?.stderr) console.error(String(err.stderr));
  process.exit(1);
}
