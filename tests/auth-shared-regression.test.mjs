import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildDriverProfileBackfill } from "../driver-profile-backfill.mjs";

test("backfills only missing profile fields and preserves existing values", () => {
  const patch = buildDriverProfileBackfill(
    {
      full_name: "Existing Name",
      phone_number: null,
      date_of_birth: "1990-01-02",
      gender: "female",
      residential_address: "Dar es Salaam"
    },
    {
      full_name: "Changed Name",
      phone_number: "+255700000000",
      date_of_birth: "2000-02-03",
      gender: "male",
      residential_area: "Mikocheni",
      district: "Kinondoni",
      region: "Dar es Salaam"
    }
  );

  assert.deepEqual(patch, { phone_number: "+255700000000" });
});

test("blank or absent metadata never clears profile values", () => {
  const patch = buildDriverProfileBackfill(
    {
      full_name: "Driver Name",
      phone_number: "+255700000000",
      date_of_birth: "1990-01-02",
      gender: "female",
      residential_address: "Dar es Salaam"
    },
    {}
  );

  assert.deepEqual(patch, {});
});

test("backfills a missing address from non-empty location fields only", () => {
  const patch = buildDriverProfileBackfill(
    { residential_address: null },
    { residential_area: " Mikocheni ", district: "", region: "Dar es Salaam" }
  );

  assert.deepEqual(patch, { residential_address: "Mikocheni, Dar es Salaam" });
});

test("does not replace a missing name with the account email", () => {
  assert.deepEqual(buildDriverProfileBackfill({}, {}), {});
});

test("Delivery auth-shared client uses the workspace session key and migrates a shared Account session", () => {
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
