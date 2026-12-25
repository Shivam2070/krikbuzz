export const API = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : location.origin);
export const WS = API.replace(/^http/, 'ws');