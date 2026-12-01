import assert from "node:assert/strict";
import test from "node:test";
import { keystaticEnabled } from "./keystatic-gate";

test("Keystatic só é habilitado em desenvolvimento", () => {
  const original = process.env.NODE_ENV;
  try {
    for (const mode of ["production", "test", "development"]) {
      Reflect.set(process.env, "NODE_ENV", mode);
      assert.equal(keystaticEnabled(), mode === "development", mode);
    }
  } finally {
    if (original === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Reflect.set(process.env, "NODE_ENV", original);
  }
});
