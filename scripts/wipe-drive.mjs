#!/usr/bin/env node
/*
 * Wipe the Invoice Tracker's Google Drive files — reset to a clean slate by
 * removing test invoice documents + payment receipts.
 *
 * Deletes every file the app created in GDRIVE_FOLDER_ID. Because the app's OAuth
 * token uses the narrow `drive.file` scope, this can ONLY see/touch files the app
 * itself uploaded — it can never reach the rest of your Drive.
 *
 * Usage (from project root; reads creds from .env.local):
 *   node scripts/wipe-drive.mjs              # DRY RUN — lists what would be removed
 *   node scripts/wipe-drive.mjs --yes        # move the files to Trash (recoverable ~30 days)
 *   node scripts/wipe-drive.mjs --yes --hard # permanently delete (skip Trash)
 */
import { readFileSync } from "node:fs";
import { google } from "googleapis";

// Load env from .env.local (same pattern as gdrive-auth.mjs).
try {
  const txt = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of txt.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {
  /* no .env.local — rely on inline env vars */
}

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REFRESH_TOKEN,
  GDRIVE_FOLDER_ID,
} = process.env;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
  console.error(
    "❌ Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REFRESH_TOKEN in .env.local.",
  );
  process.exit(1);
}
if (!GDRIVE_FOLDER_ID) {
  console.error(
    "❌ Missing GDRIVE_FOLDER_ID — refusing to run without a target folder.",
  );
  process.exit(1);
}

const APPLY = process.argv.includes("--yes");
const HARD = process.argv.includes("--hard");

const auth = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
auth.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
const drive = google.drive({ version: "v3", auth });

// Collect every non-trashed file in the folder (paginated).
const files = [];
let pageToken;
do {
  const res = await drive.files.list({
    q: `'${GDRIVE_FOLDER_ID}' in parents and trashed = false`,
    fields: "nextPageToken, files(id, name, size, modifiedTime)",
    pageSize: 1000,
    pageToken,
  });
  files.push(...(res.data.files ?? []));
  pageToken = res.data.nextPageToken;
} while (pageToken);

if (files.length === 0) {
  console.log(`✅ Folder ${GDRIVE_FOLDER_ID} has no app files. Nothing to do.`);
  process.exit(0);
}

console.log(`\nFound ${files.length} file(s) in folder ${GDRIVE_FOLDER_ID}:\n`);
for (const f of files) {
  const kb = f.size ? `${Math.round(Number(f.size) / 1024)} KB` : "–";
  console.log(`  • ${f.name}  (${kb}, ${f.modifiedTime?.slice(0, 10)})  [${f.id}]`);
}

if (!APPLY) {
  console.log(`\nℹ️  DRY RUN — nothing deleted. Re-run with --yes to remove these`);
  console.log(`   (add --hard to permanently delete instead of moving to Trash).\n`);
  process.exit(0);
}

console.log(
  `\n${HARD ? "Permanently deleting" : "Moving to Trash"} ${files.length} file(s)...\n`,
);
let ok = 0;
let failed = 0;
for (const f of files) {
  try {
    if (HARD) await drive.files.delete({ fileId: f.id });
    else await drive.files.update({ fileId: f.id, requestBody: { trashed: true } });
    ok++;
  } catch (err) {
    failed++;
    console.error(`  ⚠️  ${f.name} [${f.id}]: ${err.message}`);
  }
}
console.log(`\n✅ Done. ${ok} removed${failed ? `, ${failed} failed` : ""}.`);
if (!HARD) {
  console.log(
    "   (Files are in Drive Trash — recoverable ~30 days, or empty Trash to purge now.)\n",
  );
}
process.exit(failed ? 1 : 0);
