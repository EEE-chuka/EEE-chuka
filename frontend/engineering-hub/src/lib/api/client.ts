
import axios from "axios";
import { API_CONFIG } from "./config";

/**
 * Shared Axios client for communication between
 * Next.js API routes and the Express backend.
 *
 * Authentication headers are supplied per request
 * using createAuthHeaders() from server-auth.ts.
 */
export const apiClient = axios.create({
  baseURL: API_CONFIG.baseURL.replace(/\/+$/, ""),

  timeout: 30000,

  headers: {
    Accept: "application/json",
  },
});

