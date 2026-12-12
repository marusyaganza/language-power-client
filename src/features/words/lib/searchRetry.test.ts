import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/errors";
import { canRetrySearch } from "./searchRetry";

const http = (status: number) => new ApiError("http", "failed", status);

describe("canRetrySearch", () => {
  it("offers a retry when the server or the connection failed", () => {
    expect(canRetrySearch(new ApiError("network", "offline", null))).toBe(true);
    expect(canRetrySearch(http(503))).toBe(true); // the dictionary is down
    expect(canRetrySearch(http(500))).toBe(true);
    expect(canRetrySearch(http(504))).toBe(true); // the proxy gave up waiting
  });

  it("doesn't offer one when trying again gives the same answer", () => {
    expect(canRetrySearch(http(429))).toBe(false); // search limit
    expect(canRetrySearch(http(404))).toBe(false); // word not found
    expect(canRetrySearch(http(422))).toBe(false);
    expect(canRetrySearch(new ApiError("contract", "unexpected response", 200))).toBe(false);
  });

  it("doesn't offer one for an error thrown by client code", () => {
    expect(canRetrySearch(new Error("bug"))).toBe(false);
  });
});
