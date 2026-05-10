import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { resetLogin } from '../app/reducers/auth';
import { useNavigation } from '@react-navigation/native';
import { AppDispatch } from '../store';

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();
  

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel' },
        {
          text: 'Yes',
          onPress: () => {
            dispatch(resetLogin());
          },
        },
      ]
    );
  };

  return (
    <View>
      <Text>Welcome Back!</Text>
      <Text>This is your profile screen.</Text>

      <Text>Username: Jona</Text>

      <TouchableOpacity onPress={handleLogout}>
        <Text>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ProfileScreen;