import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Driver login uses the same session key as every Driver workspace page", () => {
  const shared = readFileSync(new URL("../auth-shared.js", import.meta.url), "utf8");
  assert.match(shared, /const DRIVER_AUTH_STORAGE_KEY = ['"]zune-delivery-driver-auth['"]/);
  assert.match(shared, /storageKey:DRIVER_AUTH_STORAGE_KEY/);
  assert.match(shared, /localStorage\.setItem\(DRIVER_AUTH_STORAGE_KEY, sharedAccountSession\)/);

  for (const file of [
    "app.js",
    "dashboard.js",
    "jobs.js",
    "payments.js",
    "notifications.js",
    "profile.js",
    "driver-documents.js"
  ]) {
    const source = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    assert.match(source, /storageKey:\s*['"]zune-delivery-driver-auth['"]/, file + " must use the same Driver session key");
  }
});

test("Driver login never writes profile data through a table without UPDATE permission", () => {
  const shared = readFileSync(new URL("../auth-shared.js", import.meta.url), "utf8");
  assert.match(shared, /from\(['"]profiles['"]\)\.select\('role,account_status,removed_at'\)/);
  assert.doesNotMatch(shared, /from\(['"]profiles['"]\)\.update\(/);
});
