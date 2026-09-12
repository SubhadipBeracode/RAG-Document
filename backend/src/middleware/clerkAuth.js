import { clerkMiddleware, requireAuth } from "@clerk/express";

// Attaches auth info (if any) to every request.
// Add this globally in server.js — it does NOT block unauthenticated requests by itself.
export const withClerk = clerkMiddleware();

// Use this on specific routes to actually require a logged-in user.
// If the request has no valid session, it responds 401 automatically.
export const requireUser = requireAuth();