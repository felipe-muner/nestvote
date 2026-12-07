/**
 * Everything that needs an account (voting, adding places, tips, "helpful") stays hidden until real sign-in
 * works, so the site only shows what actually works. It turns on by itself once Google sign-in is configured
 * (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET); ACCOUNTS=on or ACCOUNTS=off overrides that.
 */
export const accountsEnabled = process.env.ACCOUNTS
  ? process.env.ACCOUNTS === "on"
  : Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
