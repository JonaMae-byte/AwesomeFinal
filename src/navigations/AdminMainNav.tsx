import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ROUTES } from '../utils';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import ActivityLogScreen from '../screens/admin/ActivityLogScreen';
import Profile from '../screens/ProfileScreen';

type AdminStackParamList = {
  [ROUTES.ADMIN_DASHBOARD]: undefined;
  [ROUTES.ACTIVITY_LOG]: undefined;
  [ROUTES.PROFILE]: undefined;
};

const Stack = createStackNavigator<AdminStackParamList>();

const AdminMainNav: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName={ROUTES.ADMIN_DASHBOARD}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name={ROUTES.ADMIN_DASHBOARD} component={AdminDashboardScreen} />
      <Stack.Screen name={ROUTES.ACTIVITY_LOG} component={ActivityLogScreen} />
      <Stack.Screen name={ROUTES.PROFILE} component={Profile} />
    </Stack.Navigator>
  );
};

export default AdminMainNav;
