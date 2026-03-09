import { call, put, takeLatest } from "redux-saga/effects";

import { REGISTER_REQUEST, REGISTER_SUCCESS, REGISTER_FAILED } from "../actions/auth";
import { registerUser } from "../api/auth";

function* registerSaga(action) {

  try {

    const response = yield call(registerUser, action.payload);

    yield put({
      type: REGISTER_SUCCESS,
      payload: response
    });

  } catch (error) {

    yield put({
      type: REGISTER_FAILED,
      payload: error
    });

  }

}

export default function* authSaga() {
  yield takeLatest(REGISTER_REQUEST, registerSaga);
}