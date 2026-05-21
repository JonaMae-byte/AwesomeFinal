import { call, put, takeEvery } from 'redux-saga/effects';
import { authLogin, authRegister } from '../api/auth';
import {
  USER_LOGIN,
  USER_LOGIN_COMPLETED,
  USER_LOGIN_ERROR,
  USER_LOGIN_REQUEST,
  USER_REGISTER,
  USER_REGISTER_COMPLETED,
  USER_REGISTER_ERROR,
  USER_REGISTER_REQUEST,
} from '../actions';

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
  }
}

export function* userLogin() {
  yield takeEvery(USER_LOGIN, userLoginAsync);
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
