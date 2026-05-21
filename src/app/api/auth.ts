import { API_BASE_URL } from '../../config/api';

const options = {
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
};

interface LoginParams {
  username: string;
  password: string;
}

export interface LoginUser {
  username: string;
  email: string | null;
  roles: string[];
  verified: boolean;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: LoginUser;
  redirect: 'dashboard' | 'staff' | 'home';
}

function getApiErrorMessage(
  data: Record<string, unknown>,
  status: number,
  fallback = 'Request failed',
): string {
  if (typeof data.message === 'string' && data.message) {
    return data.message;
  }
  if (typeof data.error === 'string' && data.error) {
    return data.error;
  }
  if (typeof data.detail === 'string' && data.detail) {
    return data.detail;
  }
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map(String).join(', ');
  }
  if (status === 401) {
    return 'Invalid credentials.';
  }
  if (status === 403) {
    return 'Access denied. Verify your email or check account status.';
  }
  return fallback;
}

function tryParseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Parses JSON even when Symfony dev mode prepends warnings or appends HTML after the payload. */
function parseJsonBody(text: string, status: number): Record<string, unknown> {
  const trimmed = text.trim().replace(/^\uFEFF/, '');
  if ('' === trimmed) {
    throw new Error(`Server returned an empty response (${status}).`);
  }

  const direct = tryParseJsonObject(trimmed);
  if (direct) {
    return direct;
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    const extracted = tryParseJsonObject(trimmed.slice(start, end + 1));
    if (extracted) {
      return extracted;
    }
  }

  if (trimmed.startsWith('<') && start < 0) {
    throw new Error(
      'Server returned HTML instead of JSON. Check API_BASE_URL ends with /api and Symfony is running on your PC IP.',
    );
  }

  if (__DEV__) {
    console.warn('[parseJsonBody] could not parse body:', trimmed.slice(0, 400));
  }

  throw new Error(`Server returned an invalid response (${status}).`);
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

export async function authLogin({ username, password }: LoginParams): Promise<LoginResponse> {
  const loginUrl = `${API_BASE_URL.replace(/\/$/, '')}/login`;

  let response: Response;

  try {
    response = await fetch(loginUrl, {
      method: 'POST',
      ...options,
      body: JSON.stringify({ username, password }),
      redirect: 'manual',
    });
  } catch {
    throw new Error(
      'Cannot reach the server. Confirm Symfony is running (symfony server:start --listen-ip=0.0.0.0), API_BASE_URL uses your Wi‑Fi IP, and port 8000 is allowed in the firewall.',
    );
  }

  if (response.status === 301 || response.status === 302) {
    throw new Error(
      `API redirected to the web login page. Use POST ${loginUrl} (API_BASE_URL must end with /api).`,
    );
  }

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (response.ok) {
    const token = typeof data.token === 'string' ? data.token : '';
    if (!token) {
      throw new Error('Login succeeded but no token was returned.');
    }

    const user = data.user as LoginUser | undefined;
    if (!user || typeof user.username !== 'string') {
      throw new Error('Login succeeded but user data is missing.');
    }

    const redirect =
      data.redirect === 'dashboard' || data.redirect === 'staff' || data.redirect === 'home'
        ? data.redirect
        : 'home';

    return {
      success: true,
      token,
      user,
      redirect,
    };
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Login failed'));
}

export interface RegisterParams {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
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
    throw new Error(
      'Cannot reach the server. Confirm Symfony is running (symfony server:start --listen-ip=0.0.0.0), API_BASE_URL uses your Wi‑Fi IP, and port 8000 is allowed in the firewall.',
    );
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
      user: data.user as RegisterResponse['user'],
    };
  }

  throw new Error(getApiErrorMessage(data, response.status, 'Registration failed'));
}
