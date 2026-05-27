import { applyMiddleware, combineReducers, createStore, Store, AnyAction } from 'redux';
import { persistReducer, persistStore, Persistor } from 'redux-persist';
import createSagaMiddleware from 'redux-saga';
import AsyncStorage from '@react-native-async-storage/async-storage';
import auth from './auth';

const sagaMiddleware = createSagaMiddleware();

const rootPersistConfig = {
  key: 'root',
  storage: AsyncStorage,
  blacklist: ['auth'],
};

const authPersistConfig = {
  key: 'auth',
  storage: AsyncStorage,
  // Only persist session — never persist isLoading (stuck "Signing in..." after reload)
  whitelist: ['data'],
};

const rootReducer = combineReducers({
  auth: persistReducer(authPersistConfig, auth),
});

export type RootState = ReturnType<typeof rootReducer>;

const persistedReducer = persistReducer(rootPersistConfig, rootReducer);

export default (): { store: Store<RootState, AnyAction>; persistor: Persistor; runSaga: (saga: any) => void } => {
  let store = createStore(persistedReducer, applyMiddleware(sagaMiddleware));
  let persistor = persistStore(store);
  const runSaga = sagaMiddleware.run;
  return { store, persistor, runSaga };
};
