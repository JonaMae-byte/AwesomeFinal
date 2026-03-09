import { useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useNavigation } from '@react-navigation/native';
import CustomButton from '../../components/CustomButton';
import CustomTextInput from '../../components/CustomTextInput';
import { ROUTES } from '../../utils';
import IMAGES from '../../utils/image';

const Login = () => {
  const [emailAdd, setEmailAdd] = useState('');
  const [password, setPassword] = useState('');

  const navigation = useNavigation();

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>

        <View style={styles.illustrationContainer}>
          <Image
            source={{ uri: IMAGES.LOGO }}
            style={styles.illustrationImage}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>Sign In</Text>
        <Text style={styles.subtitle}>Enter valid user name & password to continue</Text>

        {/* Form */}
        <View style={styles.formContainer}>
          <CustomTextInput label={'Email Address'}
          placeholder={'Email Address'}
          value={emailAdd} onChangeText={setEmailAdd}
          ontainerStyle={styles.inputContainer}
          labelStyle={styles.label}
          textStyle={styles.inputText}
          />

          <CustomTextInput
            label={'Password'}
            placeholder={'Password'}
            value={password} onChangeText={setPassword}
            containerStyle={styles.inputContainer}
            labelStyle={styles.label}
            textStyle={styles.inputText}
          />

          {/* Forget Password */}
          <TouchableOpacity style={styles.forgotContainer}>
            <Text style={styles.forgotText}>Forget password</Text>
          </TouchableOpacity>
        </View>

        {/* Login Button */}
        <CustomButton
          label={'Login'}
          containerStyle={styles.loginButton}
          textStyle={styles.loginButtonText}
          onPress={() => { if (emailAdd === '' || password === '')
            { Alert.alert('Missing Fields', 'Please enter email and password'); return; }

          navigation.navigate(ROUTES.HOME); }}
        />

        {/* Continue With */}
        <Text style={styles.orText}>Or Continue with</Text>

        <View style={styles.socialContainer}>
          <TouchableOpacity style={styles.socialButton}>
            <Text style={styles.socialIcon}>G</Text>
            <Text style={styles.socialText}>Google</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialButton}>
            <Text style={[styles.socialIcon, { color: '#1877F2' }]}>f</Text>
            <Text style={styles.socialText}>Facebook</Text>
          </TouchableOpacity>
        </View>

        {/* Register Link */}
        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>Haven't any account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate(ROUTES.REGISTER)}>
            <Text style={styles.registerLink}>Register</Text>
          </TouchableOpacity>
        </View>

      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#EEF2F7',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
    backgroundColor: '#EEF2F7',
  },

  // Illustration
  illustrationContainer: {
    marginBottom: 28,
    alignItems: 'center',
  },

  illustrationImage: {
  width: 200,
  height: 180,
  },

  illustrationBox: {
    width: 160,
    height: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#B0C4DE',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },

  // Title
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 13,
    color: '#8A93A8',
    marginBottom: 28,
    textAlign: 'center',
  },

  // Form
  formContainer: {
    width: '100%',
    marginBottom: 8,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    paddingHorizontal: 16,
    paddingVertical: 4,
    shadowColor: '#C5D0E0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8A93A8',
  },
  inputText: {
    fontSize: 15,
    color: '#1A1A2E',
  },
  forgotContainer: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 8,
  },
  forgotText: {
    fontSize: 13,
    color: '#4A90E2',
    fontWeight: '500',
  },

  // Login Button
  loginButton: {
    width: '100%',
    backgroundColor: '#2B6BE6',
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 12,
    marginBottom: 24,
    shadowColor: '#2B6BE6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
    alignItems: 'center',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.5,
  },

  // Or continue
  orText: {
    fontSize: 13,
    color: '#8A93A8',
    marginBottom: 16,
  },

  // Social Buttons
  socialContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    shadowColor: '#C5D0E0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
    gap: 8,
  },
  socialIcon: {
    fontSize: 16,
    fontWeight: '800',
    color: '#DB4437',
  },
  socialText: {
    fontSize: 14,
    color: '#1A1A2E',
    fontWeight: '500',
  },

  // Register
  registerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  registerText: {
    fontSize: 13,
    color: '#8A93A8',
  },
  registerLink: {
    fontSize: 13,
    color: '#2B6BE6',
    fontWeight: '700',
  },
});

export default Login;