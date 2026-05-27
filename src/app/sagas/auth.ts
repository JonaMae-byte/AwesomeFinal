import { call, put, select, takeEvery } from 'redux-saga/effects';
import { authGoogleLogin, authLogin, authLogout, authRegister } from '../api/auth';
import { signInWithGoogle } from '../../services/googleSignIn';
import {
  USER_GOOGLE_LOGIN,
  USER_LOGIN,
  USER_LOGIN_CLEAR_PENDING,
  USER_LOGIN_COMPLETED,
  USER_LOGIN_ERROR,
  USER_LOGIN_REQUEST,
  USER_LOGIN_RESET,
  USER_LOGOUT,
  USER_REGISTER,
  USER_REGISTER_COMPLETED,
  USER_REGISTER_ERROR,
  USER_REGISTER_REQUEST,
} from '../actions';
import { RootState } from '../../store';

interface Action {
  type: string;
  payload?: any;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong';
}

export function* userLoginAsync(action: Action) {
  yield put({ type: USER_LOGIN_REQUEST });
  try {
    const response = yield call(authLogin, action.payload);
    yield put({ type: USER_LOGIN_COMPLETED, payload: response });
  } catch (error) {
    yield put({ type: USER_LOGIN_ERROR, payload: getErrorMessage(error) });
  } finally {
    yield put({ type: USER_LOGIN_CLEAR_PENDING });
  }
}

export function* userLogin() {
  yield takeEvery(USER_LOGIN, userLoginAsync);
}

export function* userGoogleLoginAsync() {
  yield put({ type: USER_LOGIN_REQUEST });
  try {
    const idToken: string = yield call(signInWithGoogle);
    const response = yield call(authGoogleLogin, idToken);
    yield put({ type: USER_LOGIN_COMPLETED, payload: response });
  } catch (error) {
    yield put({ type: USER_LOGIN_ERROR, payload: getErrorMessage(error) });
  } finally {
    yield put({ type: USER_LOGIN_CLEAR_PENDING });
  }
}

export function* userGoogleLogin() {
  yield takeEvery(USER_GOOGLE_LOGIN, userGoogleLoginAsync);
}

export function* userLogoutAsync() {
  const token: string | undefined = yield select((state: RootState) => state.auth.data?.token);
  if (token) {
    try {
      yield call(authLogout, token);
    } catch {
      // Continue clearing local session.
    }
  }
  yield put({ type: USER_LOGIN_RESET });
}

export function* userLogout() {
  yield takeEvery(USER_LOGOUT, userLogoutAsync);
}

export function* userRegisterAsync(action: Action) {
  if (__DEV__) {
    console.log('[userRegisterAsync] dispatch', action.payload);
  }

  yield put({ type: USER_REGISTER_REQUEST });
  try {
    const response = yield call(authRegister, action.payload);
    yield put({ type: USER_REGISTER_COMPLETED, payload: response });
  } catch (error) {
    if (__DEV__) {
      console.log('[userRegisterAsync] error', error);
    }
    yield put({ type: USER_REGISTER_ERROR, payload: getErrorMessage(error) });
  }
}

export function* userRegister() {
  yield takeEvery(USER_REGISTER, userRegisterAsync);
}
