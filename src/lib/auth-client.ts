"use client";

import { createAuthClient } from "better-auth/react";
import { API_URL } from "./config";
import { announceSignedOut } from "./token-refresh";

/**
 * Better Auth client for cookie-based web sign-in.
 * credentials: "include" lets the browser send and receive the HttpOnly cookies.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signUp, useSession } = authClient;

/** Sign out here and in every other open tab. */
export async function signOut() {
  try {
    return await authClient.signOut();
  } finally {
    announceSignedOut();
  }
}
