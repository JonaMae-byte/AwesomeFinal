/**
 * Google OAuth 2.0 Web Client ID — must match GOOGLE_CLIENT_ID in Symfony .env
 *
 * Google Cloud Console → Credentials → OAuth 2.0 Client ID (Web application)
 * Android: add your app SHA-1 fingerprint to the same project (for native sign-in).
 */
export const GOOGLE_WEB_CLIENT_ID =
  '505346149167-mn0u119bf7r88nqumamuaerli8d6li9a.apps.googleusercontent.com';

/** Set false to hide the Google button when the client ID is not configured yet */
export const GOOGLE_SIGNIN_ENABLED = GOOGLE_WEB_CLIENT_ID.length > 10;
