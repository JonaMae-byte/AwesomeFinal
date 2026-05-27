import {
  USER_LOGIN,
  USER_LOGIN_COMPLETED,
  USER_LOGIN_ERROR,
  USER_LOGIN_REQUEST,
  USER_LOGIN_RESET,
  USER_LOGIN_CLEAR_PENDING,
  USER_LOGOUT,
  USER_GOOGLE_LOGIN,
  USER_REGISTER,
  USER_REGISTER_COMPLETED,
  USER_REGISTER_ERROR,
  USER_REGISTER_REQUEST,
  USER_REGISTER_RESET,
} from '../actions';

interface RegisterState {
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  emailSent?: boolean;
  verificationUrl?: string | null;
}

interface AuthState {
  data: any;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  register: RegisterState;
}

const INITIAL_REGISTER_STATE: RegisterState = {
  isLoading: false,
  isError: false,
  isSuccess: false,
  errorMessage: null,
  successMessage: null,
};

const INITIAL_STATE: AuthState = {
  data: null,
  isLoading: false,
  isError: false,
  errorMessage: null,
  register: INITIAL_REGISTER_STATE,
};

interface Action {
  type: string;
  payload?: any;
}

export default function reducer(state: AuthState = INITIAL_STATE, action: Action): AuthState {
  switch (action.type) {
    case USER_LOGIN_REQUEST:
      return { ...state, data: null, isLoading: true, isError: false, errorMessage: null };

    case USER_LOGIN_COMPLETED:
      return { ...state, data: action.payload, isLoading: false, isError: false, errorMessage: null };

    case USER_LOGIN_ERROR:
      return {
        ...state,
        data: null,
        isLoading: false,
        isError: true,
        errorMessage: action.payload ?? 'Login failed',
      };

    case USER_LOGIN_RESET:
      return { ...INITIAL_STATE, register: state.register };

    case USER_LOGIN_CLEAR_PENDING:
      return { ...state, isLoading: false };

    case USER_REGISTER_REQUEST:
      return {
        ...state,
        register: {
          ...INITIAL_REGISTER_STATE,
          isLoading: true,
        },
      };

    case USER_REGISTER_COMPLETED:
      return {
        ...state,
        register: {
          isLoading: false,
          isError: false,
          isSuccess: true,
          errorMessage: null,
          successMessage: action.payload?.message ?? 'Registration successful.',
          emailSent: action.payload?.emailSent,
          verificationUrl: action.payload?.verificationUrl ?? null,
        },
      };

    case USER_REGISTER_ERROR:
      return {
        ...state,
        register: {
          isLoading: false,
          isError: true,
          isSuccess: false,
          errorMessage: action.payload ?? 'Registration failed',
          successMessage: null,
        },
      };

    case USER_REGISTER_RESET:
      return {
        ...state,
        register: INITIAL_REGISTER_STATE,
      };

    default:
      return state;
  }
}

export const userLogin = (payload: { username: string; password: string }) => ({
  type: USER_LOGIN,
  payload,
});

export const userGoogleLogin = () => ({ type: USER_GOOGLE_LOGIN });

export const resetLogin = () => ({ type: USER_LOGIN_RESET });

/** Records logout on the server, then clears the local session. */
export const logoutUser = () => ({ type: USER_LOGOUT });

export const clearLoginPending = () => ({ type: USER_LOGIN_CLEAR_PENDING });

export const userRegister = (payload: { username: string; email: string; password: string }) => ({
  type: USER_REGISTER,
  payload,
});

export const resetRegister = () => ({ type: USER_REGISTER_RESET });
