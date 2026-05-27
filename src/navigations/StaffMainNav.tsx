import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ROUTES } from '../utils';
import StaffHomeScreen from '../screens/staff/StaffHomeScreen';
import Profile from '../screens/ProfileScreen';

type StaffStackParamList = {
  [ROUTES.STAFF_HOME]: undefined;
  [ROUTES.PROFILE]: undefined;
};

const Stack = createStackNavigator<StaffStackParamList>();

const StaffMainNav: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName={ROUTES.STAFF_HOME}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name={ROUTES.STAFF_HOME} component={StaffHomeScreen} />
      <Stack.Screen name={ROUTES.PROFILE} component={Profile} />
    </Stack.Navigator>
  );
};

export default StaffMainNav;
