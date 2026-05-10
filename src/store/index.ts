// src/store/index.ts
import { applyMiddleware, combineReducers, createStore, Store, AnyAction } from 'redux';
import createSagaMiddleware from 'redux-saga';
import auth from '../app/reducers/auth';

const sagaMiddleware = createSagaMiddleware();

const rootReducer = combineReducers({
  auth,
});

export type RootState = ReturnType<typeof rootReducer>;

export default (): { store: Store<RootState, AnyAction>; runSaga: (saga: any) => void } => {
  const store = createStore(rootReducer, applyMiddleware(sagaMiddleware));
  const runSaga = sagaMiddleware.run;
  return { store, runSaga };
};
