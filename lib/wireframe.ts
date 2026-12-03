/**
 * Wireframe mode: the site runs with no DATABASE_URL, on an in-memory database
 * (lib/db/memory.ts). Nothing needs configuring: the demo is on, sign-in links are printed to
 * the server log, and a fixed auth secret is used. Data resets when the server restarts.
 * Setting DATABASE_URL turns all of this off.
 */
export const WIREFRAME = !process.env.DATABASE_URL;

/** Only for wireframe mode, where every row lives in memory and is thrown away. */
export const WIREFRAME_AUTH_SECRET = "novari-wireframe-only-not-a-real-secret";
