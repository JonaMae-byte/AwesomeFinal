import { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from "react-redux";

import CustomTextInput from '../../components/CustomTextInput';
import CustomButton from '../../components/CustomButton';
import { ROUTES } from '../../utils';
import { registerRequest } from "../../app/actions/auth";

const Register = () => {

  const navigation = useNavigation();
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleRegister = () => {

    if (email === '' || password === '') {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    dispatch(registerRequest({
      email: email,
      password: password
    }));

  };

  return (
    <View style={{ flex:1, justifyContent:'center', alignItems:'center', padding:20 }}>

      <Text style={{ fontSize:22, marginBottom:20 }}>
        Create Account
      </Text>

      <CustomTextInput
        label="Email"
        placeholder="Enter your email"
        value={email}
        onChangeText={setEmail}
      />

      <CustomTextInput
        label="Password"
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
      />

      <CustomButton
        label="Register"
        onPress={handleRegister}
      />

      <TouchableOpacity
        onPress={() => navigation.navigate(ROUTES.LOGIN)}
        style={{ marginTop:20 }}
      >
        <Text>Already have account? Login</Text>
      </TouchableOpacity>

    </View>
  );
};

export default Register;