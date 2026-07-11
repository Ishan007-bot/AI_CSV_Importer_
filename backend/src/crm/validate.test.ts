import { describe, it, expect } from "vitest";
import {
  escapeNewlines,
  normalizeDate,
  hasNoContact,
  normalizeRecord,
  validateRecord,
} from "./validate.js";

describe("escapeNewlines", () => {
  it("replaces LF, CRLF and CR with literal \\n", () => {
    expect(escapeNewlines("a\nb")).toBe("a\\nb");
    expect(escapeNewlines("a\r\nb")).toBe("a\\nb");
    expect(escapeNewlines("a\rb")).toBe("a\\nb");
  });

  it("leaves plain text untouched", () => {
    expect(escapeNewlines("hello world")).toBe("hello world");
  });
});

describe("normalizeDate", () => {
  it("parses a standard datetime into an ISO string", () => {
    const out = normalizeDate("2026-05-13 14:20:48");
    expect(new Date(out).toString()).not.toBe("Invalid Date");
  });

  it("returns '' for empty or garbage input", () => {
    expect(normalizeDate("")).toBe("");
    expect(normalizeDate("not a date")).toBe("");
    expect(normalizeDate(null)).toBe("");
  });
});

describe("hasNoContact", () => {
  it("is true when both email and mobile are missing", () => {
    expect(hasNoContact({})).toBe(true);
    expect(hasNoContact({ email: "", mobile_without_country_code: "  " })).toBe(
      true
    );
  });

  it("is false when either contact field is present", () => {
    expect(hasNoContact({ email: "a@b.com" })).toBe(false);
    expect(hasNoContact({ mobile_without_country_code: "9876543210" })).toBe(
      false
    );
  });
});

describe("normalizeRecord", () => {
  it("coerces invalid enum values to ''", () => {
    const r = normalizeRecord({
      crm_status: "MAYBE_LATER",
      data_source: "facebook_ads",
      email: "a@b.com",
    });
    expect(r.crm_status).toBe("");
    expect(r.data_source).toBe("");
  });

  it("keeps valid enum values", () => {
    const r = normalizeRecord({
      crm_status: "SALE_DONE",
      data_source: "eden_park",
    });
    expect(r.crm_status).toBe("SALE_DONE");
    expect(r.data_source).toBe("eden_park");
  });

  it("escapes newlines inside free-text fields", () => {
    const r = normalizeRecord({ crm_note: "line1\nline2" });
    expect(r.crm_note).toBe("line1\\nline2");
  });

  it("treats 'null'/'undefined' strings as empty", () => {
    const r = normalizeRecord({ company: "null", city: "undefined" });
    expect(r.company).toBe("");
    expect(r.city).toBe("");
  });

  it("always produces all 15 fields as strings", () => {
    const r = normalizeRecord({ email: "a@b.com" });
    expect(Object.keys(r)).toHaveLength(15);
    for (const v of Object.values(r)) expect(typeof v).toBe("string");
  });
});

describe("validateRecord", () => {
  it("skips a record with no email and no mobile", () => {
    const out = validateRecord({ name: "Ghost" });
    expect(out.skipped?.reason).toMatch(/no email or mobile/i);
    expect(out.record).toBeUndefined();
  });

  it("accepts a record with an email", () => {
    const out = validateRecord({ name: "John", email: "john@x.com" });
    expect(out.record?.name).toBe("John");
    expect(out.skipped).toBeUndefined();
  });

  it("accepts a record with only a mobile", () => {
    const out = validateRecord({ mobile_without_country_code: "9876543210" });
    expect(out.record).toBeDefined();
  });
});
