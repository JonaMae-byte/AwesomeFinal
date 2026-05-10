import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Provider } from 'react-redux';

import AppNavigationNi from './src/navigations';
import rootSaga from './src/app/sagas';
import configureStore from './src/app/reducers';

// Configure Redux store and saga
const { store, runSaga } = configureStore();
runSaga(rootSaga);

const App = () => {
  return (
    <Provider store={store}>
      <View style={styles.container}>
        <AppNavigationNi />
      </View>
    </Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;