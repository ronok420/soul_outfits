/**
 * Where the backend lives. The live Render API is the default; override with VITE_API_URL / VITE_ASSET_URL
 * (client/.env) to point at another backend, for example a local one.
 */
const LIVE_BACKEND = 'https://soul-outfits.onrender.com';
// const LOCAL_BACKEND = 'http://localhost:4000'; // local backend: set VITE_API_URL=http://localhost:4000/api/v1 and VITE_ASSET_URL=http://localhost:4000 in client/.env

export const API_BASE: string = import.meta.env.VITE_API_URL ?? `${LIVE_BACKEND}/api/v1`;
export const ASSET_BASE: string = import.meta.env.VITE_ASSET_URL ?? LIVE_BACKEND;
