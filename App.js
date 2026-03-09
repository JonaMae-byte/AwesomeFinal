import React from 'react';
import { View } from 'react-native';
import { Provider } from "react-redux";

import AppNavigationNi from './src/navigations';
import store from './src/app/store';

const App = () => {
  return (
    <Provider store={store}>
      <View style={{ flex: 1 }}>
        <AppNavigationNi />
      </View>
    </Provider>
  );
};

export default App;