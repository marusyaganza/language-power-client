import { z } from "zod";

// UserOut
export const userSchema = z.object({
  id: z.number(),
  email: z.string(),
});
export type User = z.infer<typeof userSchema>;

// GET /auth/config
export const authConfigSchema = z.object({
  signup_enabled: z.boolean(),
  /** False when signups are off or today's new accounts are all taken. */
  signup_open_today: z.boolean(),
  /** The dictionary is mocked: local development only. */
  use_mocks: z.boolean(),
  /** How long an account lives before it's deleted; null when accounts are kept (personal). */
  account_ttl_hours: z.number().nullable(),
  /** Dictionary searches each account gets per language; null when unlimited (personal). */
  searches_per_language: z.number().nullable(),
  /** The languages this deployment offers (the API's ENABLED_LANGUAGES); a language added later reaches the demo only once it's listed there. Missing from older servers: all. */
  languages: z.array(z.string()).optional(),
  /** Engines that can generate a word's audio (personal deployment only); empty: off. Missing from older servers: off. */
  audio_engines: z.array(z.string()).default([]),
  /** Whether a word's image can be searched for (personal deployment only). Missing from older servers: off. */
  image_search: z.boolean().default(false),
  /** Whether AI can write example sentences. Missing from older servers: off. */
  example_generation: z.boolean().default(false),
  /** AI examples each account gets per language; null when unlimited (personal). Missing from older servers: null. */
  examples_per_language: z.number().nullable().default(null),
  /** Whether the texts pages are on (private deployments only). Missing from older servers: off. */
  texts: z.boolean().default(false),
  /** Whether texts have AI help too: a word form filled from a selected phrase. Missing from older servers: off. */
  texts_ai: z.boolean().default(false),
  /** Whether AI can translate an example into English (private deployments only). Missing from older servers: off. */
  example_translation: z.boolean().default(false),
});
export type AuthConfig = z.infer<typeof authConfigSchema>;

// LoginRequest / UserCreate
export interface Credentials {
  email: string;
  password: string;
}
