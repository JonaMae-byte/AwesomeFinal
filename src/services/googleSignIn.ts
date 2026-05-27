import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import { GOOGLE_SIGNIN_ENABLED, GOOGLE_WEB_CLIENT_ID } from '../config/google';

let configured = false;

export function configureGoogleSignIn(): void {
  if (!GOOGLE_SIGNIN_ENABLED || configured) {
    return;
  }
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
  });
  configured = true;
}

export async function signInWithGoogle(): Promise<string> {
  if (!GOOGLE_SIGNIN_ENABLED) {
    throw new Error(
      'Google Sign-In is not configured. Set GOOGLE_WEB_CLIENT_ID in src/config/google.ts to match Symfony GOOGLE_CLIENT_ID.',
    );
  }

  configureGoogleSignIn();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  const response = await GoogleSignin.signIn();

  if (!isSuccessResponse(response)) {
    throw new Error('Google sign-in was cancelled');
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error(
      'Google did not return an ID token. Use the Web client ID in src/config/google.ts and check your Google Cloud OAuth setup.',
    );
  }

  return idToken;
}
