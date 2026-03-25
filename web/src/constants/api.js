// Base URL for the backend API.
// Override by setting VITE_API_BASE in your .env file, e.g.:
//   VITE_API_BASE=https://api.yourhost.com/api
export const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5247/api";
