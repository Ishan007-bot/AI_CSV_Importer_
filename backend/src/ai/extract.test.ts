import { describe, it, expect } from "vitest";
import { chunk, isRateLimitError } from "./extract.js";

describe("chunk", () => {
  it("splits into fixed-size batches", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("returns a single batch when size >= length", () => {
    expect(chunk([1, 2], 10)).toEqual([[1, 2]]);
  });

  it("returns [] for an empty input", () => {
    expect(chunk([], 3)).toEqual([]);
  });
});

describe("isRateLimitError", () => {
  it("detects 429 / quota / rate-limit style errors", () => {
    expect(isRateLimitError(new Error("[429] Too Many Requests"))).toBe(true);
    expect(isRateLimitError(new Error("Resource has been exhausted"))).toBe(
      true
    );
    expect(isRateLimitError(new Error("RESOURCE_EXHAUSTED: quota"))).toBe(true);
    expect(isRateLimitError(new Error("rate limit exceeded"))).toBe(true);
  });

  it("does not flag unrelated errors", () => {
    expect(isRateLimitError(new Error("invalid JSON"))).toBe(false);
    expect(isRateLimitError(new Error("network timeout"))).toBe(false);
    expect(isRateLimitError("some string")).toBe(false);
  });
});
