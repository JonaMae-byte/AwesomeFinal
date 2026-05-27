import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { useSelector } from 'react-redux';
import { ROUTES } from '../utils';
import { RootState } from '../store';
import { OrderingCartProvider } from '../context/OrderingCartContext';
import OrderingScreen from '../screens/ordering/OrderingScreen';
import CartScreen from '../screens/ordering/CartScreen';
import CheckoutReviewScreen from '../screens/ordering/CheckoutReviewScreen';
import MyOrdersScreen from '../screens/ordering/MyOrdersScreen';
import OrderDetailScreen from '../screens/ordering/OrderDetailScreen';
import Profile from '../screens/ProfileScreen';
import type { UserStackParamList } from './userStackTypes';

export type { UserStackParamList };

const Stack = createStackNavigator<UserStackParamList>();

/** Customer flow: ordering shop only (no admin/staff screens). */
const UserMainNav: React.FC = () => {
  const username = useSelector(
    (state: RootState) => state.auth.data?.user?.username ?? 'guest',
  );

  return (
    <OrderingCartProvider username={username}>
      <Stack.Navigator
        initialRouteName={ROUTES.ORDERING}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name={ROUTES.ORDERING} component={OrderingScreen} />
        <Stack.Screen name={ROUTES.CART} component={CartScreen} />
        <Stack.Screen
          name={ROUTES.CHECKOUT_REVIEW}
          component={CheckoutReviewScreen}
          initialParams={{}}
        />
        <Stack.Screen name={ROUTES.MY_ORDERS} component={MyOrdersScreen} />
        <Stack.Screen name={ROUTES.ORDER_DETAIL} component={OrderDetailScreen} />
        <Stack.Screen name={ROUTES.PROFILE} component={Profile} />
      </Stack.Navigator>
    </OrderingCartProvider>
  );
};

export default UserMainNav;
