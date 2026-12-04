import { createAuthClient } from "better-auth/react";

// no baseURL: the client uses the address of the page, Vite forwards /api to the backend
export const authClient = createAuthClient();
