import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Platform, StatusBar, useColorScheme } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { UserRole } from '../app/api/auth';
import AuthNav from './AuthNav';
import UserMainNav from './UserMainNav';
import AdminMainNav from './AdminMainNav';
import StaffMainNav from './StaffMainNav';

const AppNavigator: React.FC = () => {
  const isDarkMode = useColorScheme() === 'dark';
  const { data } = useSelector((state: RootState) => state.auth);
  const isLoggedIn = !!(data?.token);
  const role: UserRole | undefined = data?.role ?? data?.user?.role;

  useEffect(() => {
    if (Platform.OS === 'android') {
      const bg =
        isLoggedIn && role === 'user'
          ? '#0b1220'
          : isLoggedIn && role === 'admin'
            ? '#0b1220'
            : '#000000';
      StatusBar.setBackgroundColor(bg, true);
    }
    StatusBar.setBarStyle(
      isLoggedIn && (role === 'user' || role === 'admin') ? 'light-content' : 'dark-content',
      true,
    );
  }, [isDarkMode, isLoggedIn, role]);

  const mainNavigator = () => {
    if (role === 'admin') {
      return <AdminMainNav />;
    }
    if (role === 'staff') {
      return <StaffMainNav />;
    }
    return <UserMainNav />;
  };

  return (
    <NavigationContainer>
      {isLoggedIn ? mainNavigator() : <AuthNav />}
    </NavigationContainer>
  );
};

export default AppNavigator;
