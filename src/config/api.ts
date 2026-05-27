/**
 * Symfony API base URL — MUST end with /api
 *
 * Production (real phone): Railway — same backend as https://jmbprintsf-production.up.railway.app
 * Local dev: set API_ENV to 'local' or 'emulator' while __DEV__ is true
 *
 * Backend DB: orders are stored in the MySQL `orders` table (not `order`).
 * After backend deploy, run doctrine:migrations:migrate on Railway so web + mobile stay in sync.
 */

/** Live Railway backend (web + MySQL `orders` table). */
export const RAILWAY_API_URL = 'https://jmbprintsf-production.up.railway.app/api';

/** Your PC on Wi‑Fi — docker compose (port 8000) or symfony server --listen-ip=0.0.0.0 */
export const LOCAL_API_URL = 'http://10.210.201.111:8000/api';

/** Android emulator only */
export const ANDROID_EMULATOR_API_URL = 'http://10.0.2.2:8000/api';

export type ApiEnvironment = 'railway' | 'local' | 'emulator';

/**
 * Where the app sends API requests in development.
 * Use 'railway' on a physical phone (default). Use 'local' when testing against your PC.
 */
export const API_ENV: ApiEnvironment = 'railway';

function resolveApiBaseUrl(): string {
  if (!__DEV__) {
    return RAILWAY_API_URL;
  }

  switch (API_ENV) {
    case 'local':
      return LOCAL_API_URL;
    case 'emulator':
      return ANDROID_EMULATOR_API_URL;
    case 'railway':
    default:
      return RAILWAY_API_URL;
  }
}

export const API_BASE_URL = resolveApiBaseUrl();

export const IS_RAILWAY_API = API_BASE_URL.includes('railway.app');

export function apiReachabilityHint(): string {
  if (IS_RAILWAY_API) {
    return 'Cannot reach the server. Check mobile data/Wi‑Fi and that JmbPrintsF is deployed on Railway (DATABASE_URL linked to MySQL).';
  }

  return 'Cannot reach the server. Start Symfony locally (docker compose up or symfony server) and set API_ENV to "local" in src/config/api.ts with your PC Wi‑Fi IP in LOCAL_API_URL.';
}
