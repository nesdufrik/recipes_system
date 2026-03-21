import { createAuthClient } from "better-auth/vue";

// Asumimos que el backend correrá en localhost:3000 por defecto
export const authClient = createAuthClient({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000"
});
