import { clerkMiddleware, getAuth } from "@clerk/express";

// Attaches auth info (if any) to every request. Added globally in
// server.js — it does NOT block unauthenticated requests by itself.
export const withClerk = clerkMiddleware();

// Requires a signed-in user on the routes that use it.
//
// NOTE: Clerk's old `requireAuth()` is deprecated and, for
// unauthenticated requests, responds with a 302 redirect to "/"
// instead of a 401 — a mobile API client following that redirect
// would see a bogus 200 response. Return a clean JSON 401 instead:
export const requireUser = (req, res, next) => {
  const { userId } = getAuth(req);

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  return next();
};
