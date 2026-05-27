import { all } from 'redux-saga/effects';
import { userGoogleLogin, userLogin, userLogout, userRegister } from './auth';

export default function* rootSaga() {
  yield all([
    userLogin(),
    userGoogleLogin(),
    userLogout(),
    userRegister(),
  ]);
}