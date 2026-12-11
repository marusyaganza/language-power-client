import { isApiError } from "@/api/errors";

/**
 * Whether a failed dictionary search is worth trying again. A search can use up a demo search even when
 * it fails (see useWordSearch), so it's never retried on its own: the user gets a button, and only when
 * trying again can help. That's when the server or the connection failed (network, 5xx, including the
 * dictionary outage 503, which the API doesn't count). A 4xx (search limit, word not found) or a response
 * the client can't read gives the same answer again.
 */
export function canRetrySearch(error: Error): boolean {
  if (!isApiError(error)) return false;
  if (error.kind === "network") return true;
  return error.kind === "http" && error.status !== null && error.status >= 500;
}
