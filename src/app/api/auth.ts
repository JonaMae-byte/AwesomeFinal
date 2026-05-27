import { API_BASE_URL, apiReachabilityHint } from '../../config/api';
import { getApiErrorMessage } from './client';
import { parseJsonBody } from './http';

const options = {
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
};

export type UserRole = 'user' | 'admin' | 'staff';
export type LoginRedirect = 'ordering' | 'dashboard' | 'staff';

interface LoginParams {
  username: string;
  password: string;
}

export interface LoginUser {
  username: string;
  email: string | null;
  roles: string[];
  role: UserRole;
  verified: boolean;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  role: UserRole;
  user: LoginUser;
  redirect: LoginRedirect;
}

function isRegisterSuccess(
  response: Response,
  data: Record<string, unknown>,
): boolean {
  if (!response.ok) {
    return false;
  }
  if (data.success === true) {
    return true;
  }
  if (response.status === 201 && data.user !== null && typeof data.user === 'object') {
    return true;
  }
  return false;
}

function normalizeRole(value: unknown, roles: string[]): UserRole {
  if (value === 'admin' || value === 'staff' || value === 'user') {
    return value;
  }
  if (roles.includes('ROLE_ADMIN')) {
    return 'admin';
  }
  if (roles.includes('ROLE_STAFF')) {
    return 'staff';
  }
  return 'user';
}

function normalizeRedirect(value: unknown, role: UserRole): LoginRedirect {
  if (value === 'ordering' || value === 'dashboard' || value === 'staff') {
    return value;
  }
  if (role === 'admin') {
    return 'dashboard';
  }
  if (role === 'staff') {
    return 'staff';
  }
  return 'ordering';
}

/** First Symfony request on Windows can be slow; allow enough time before failing */
const LOGIN_TIMEOUT_MS = 90000;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error(`Login timed out. ${apiReachabilityHint()}`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function authLogout(token: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL.replace(/\/$/, '')}/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Local session is cleared even if the server call fails.
  }
}

export async function authLogin({ username, password }: LoginParams): Promise<LoginResponse> {
  const loginUrl = `${API_BASE_URL.replace(/\/$/, '')}/login`;

  let response: Response;

  try {
    response = await fetchWithTimeout(
      loginUrl,
      {
        method: 'POST',
        headers: options.headers,
        body: JSON.stringify({ username, password }),
        redirect: 'manual',
      } as RequestInit,
      LOGIN_TIMEOUT_MS,
    );
  } catch (e) {
    if (e instanceof Error && e.message.includes('timed out')) {
      throw e;
    }
    throw new Error(apiReachabilityHint());
  }

  if (response.status === 301 || response.status === 302) {
    throw new Error(
      `API redirected to the web login page. Use POST ${loginUrl} (API_BASE_URL must end with /api).`,
    );
  }

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (data.success === false) {
    throw new Error(getApiErrorMessage(data, response.status, 'Login failed'));
  }

  if (response.ok) {
    return parseLoginResponse(data, response.status);
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Login failed'));
}

function parseLoginResponse(data: Record<string, unknown>, status: number): LoginResponse {
  const token = typeof data.token === 'string' ? data.token : '';
  if (!token) {
    throw new Error(
      getApiErrorMessage(data, status, 'Login succeeded but no token was returned.'),
    );
  }

  const rawUser = data.user as Record<string, unknown> | undefined;
  if (!rawUser || typeof rawUser.username !== 'string') {
    throw new Error('Login succeeded but user data is missing.');
  }

  const roles = Array.isArray(rawUser.roles)
    ? rawUser.roles.map(String)
    : Array.isArray(data.roles)
      ? (data.roles as unknown[]).map(String)
      : [];

  const role = normalizeRole(rawUser.role ?? data.role, roles);
  const redirect = normalizeRedirect(data.redirect, role);

  return {
    success: true,
    token,
    role,
    redirect,
    user: {
      username: rawUser.username,
      email: typeof rawUser.email === 'string' ? rawUser.email : null,
      roles,
      role,
      verified: rawUser.verified === true,
    },
  };
}

export async function authGoogleLogin(idToken: string): Promise<LoginResponse> {
  const url = `${API_BASE_URL.replace(/\/$/, '')}/auth/google`;

  let response: Response;
  try {
    response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: options.headers,
        body: JSON.stringify({ idToken }),
      },
      LOGIN_TIMEOUT_MS,
    );
  } catch (e) {
    if (e instanceof Error && e.message.includes('timed out')) {
      throw e;
    }
    throw new Error(apiReachabilityHint());
  }

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (data.success === false) {
    throw new Error(getApiErrorMessage(data, response.status, 'Google sign-in failed'));
  }

  if (response.ok) {
    return parseLoginResponse(data, response.status);
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Google sign-in failed'));
}

export interface RegisterParams {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  emailSent?: boolean;
  /** Present when email could not be sent — open in browser to verify */
  verificationUrl?: string;
  user?: {
    id: number;
    username: string;
    email: string;
    isVerified: boolean;
    roles: string[];
  };
}

export async function authRegister({
  username,
  email,
  password,
}: RegisterParams): Promise<RegisterResponse> {
  const registerUrl = `${API_BASE_URL.replace(/\/$/, '')}/register`;

  if (__DEV__) {
    console.log('[authRegister] POST', registerUrl, { username, email });
  }

  let response: Response;

  try {
    response = await fetch(registerUrl, {
      method: 'POST',
      ...options,
      body: JSON.stringify({ username, email, password }),
    });
  } catch (error) {
    if (__DEV__) {
      console.log('[authRegister] network error', error);
    }
    throw new Error(apiReachabilityHint());
  }

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (__DEV__) {
    console.log('[authRegister] status', response.status, data);
  }

  if (isRegisterSuccess(response, data)) {
    return {
      success: true,
      message:
        typeof data.message === 'string'
          ? data.message
          : 'Registration successful. Please check your email to verify your account.',
      emailSent: data.emailSent === true,
      verificationUrl:
        typeof data.verificationUrl === 'string' ? data.verificationUrl : undefined,
      user: data.user as RegisterResponse['user'],
    };
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Registration failed'));
}

export async function authResendVerificationEmail(email: string): Promise<{ success: boolean; message: string }> {
  const url = `${API_BASE_URL.replace(/\/$/, '')}/resend-verification-email`;

  const response = await fetch(url, {
    method: 'POST',
    ...options,
    body: JSON.stringify({ email: email.trim() }),
  });

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (response.ok && data.success !== false) {
    return {
      success: true,
      message: typeof data.message === 'string' ? data.message : 'Verification email sent.',
    };
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Could not resend verification email'));
}
