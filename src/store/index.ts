// src/app/store/index.ts
import {
  applyMiddleware,
  combineReducers,
  createStore,
  Store,
  AnyAction,
  Dispatch,
} from 'redux';
import { persistReducer, persistStore, Persistor } from 'redux-persist';
import createSagaMiddleware from 'redux-saga';
import AsyncStorage from '@react-native-async-storage/async-storage';
import auth from '../app/reducers/auth';

const sagaMiddleware = createSagaMiddleware();

const rootPersistConfig = {
  key: 'root',
  storage: AsyncStorage,
  blacklist: ['auth'],
};

const authPersistConfig = {
  key: 'auth',
  storage: AsyncStorage,
  whitelist: ['data'],
};

const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, auth),
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = Dispatch<AnyAction>;

const persistedReducer = persistReducer(rootPersistConfig, rootReducer);

export default (): { store: Store<RootState, AnyAction>; persistor: Persistor; runSaga: (saga: any) => void } => {
  const store = createStore(persistedReducer, applyMiddleware(sagaMiddleware));
  const persistor = persistStore(store);
  const runSaga = sagaMiddleware.run;
  return { store, persistor, runSaga };
};
