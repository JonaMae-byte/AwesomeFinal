import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../../utils';
import { userRegister, resetRegister } from '../../app/reducers/auth';
import { RootState, AppDispatch } from '../../store';

const COLORS = {
  primary: '#c45114',
  secondary: '#f97316',
  background: '#f5f6fa',
  card: '#ffffff',
  inputBg: '#e2e8f0',
  textDark: '#1e293b',
  textLight: '#ffffff',
  error: '#ff4d4d',
  success: '#16a34a',
};

const Register: React.FC = () => {
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();
  const registerState = useSelector((state: RootState) => state.auth.register);
  const {
    isLoading = false,
    isError = false,
    isSuccess = false,
    errorMessage = null,
    successMessage = null,
  } = registerState ?? {};

  useEffect(() => {
    dispatch(resetRegister());
  }, [dispatch]);

  useEffect(() => {
    if (!isSuccess) {
      return;
    }

    const timer = setTimeout(() => {
      dispatch(resetRegister());
      navigation.navigate(ROUTES.LOGIN as never);
    }, 2000);

    return () => clearTimeout(timer);
  }, [isSuccess, dispatch, navigation]);

  const handleRegister = () => {
    setValidationError(null);

    if (!username.trim() || !email.trim() || !password) {
      setValidationError('Username, email, and password are required.');
      return;
    }

    if (username.trim().length < 3) {
      setValidationError('Username must be at least 3 characters.');
      return;
    }

    if (!email.includes('@')) {
      setValidationError('Enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters.');
      return;
    }

    if (__DEV__) {
      console.log('[Register] handleRegister pressed');
    }

    dispatch(
      userRegister({
        username: username.trim(),
        email: email.trim(),
        password,
      }),
    );
  };

  const displayError = validationError ?? errorMessage;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Sign up to get started with our app</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>Register</Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter username"
              placeholderTextColor="#888"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter email"
              placeholderTextColor="#888"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={[styles.input, displayError && styles.inputError]}
              placeholder="Enter password (min 6 characters)"
              placeholderTextColor="#888"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          {isSuccess && successMessage && (
            <Text style={styles.successText}>✓ {successMessage}</Text>
          )}

          {displayError && !isSuccess && (
            <Text style={styles.errorText}>⚠ {displayError}</Text>
          )}

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={isLoading || isSuccess}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Registering...' : isSuccess ? 'Success!' : 'Register'}
            </Text>
          </TouchableOpacity>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate(ROUTES.LOGIN)}>
              <Text style={styles.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },

  header: { marginBottom: 30, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: 'bold', color: COLORS.primary },
  subtitle: { fontSize: 16, color: '#64748b', marginTop: 5, textAlign: 'center' },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },

  formTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textDark, marginBottom: 20 },

  inputWrapper: { marginBottom: 18 },
  label: { fontSize: 14, color: '#475569', marginBottom: 6 },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  inputError: { borderColor: COLORS.error },

  errorText: { color: COLORS.error, fontSize: 13, marginBottom: 10 },
  successText: { color: COLORS.success, fontSize: 13, marginBottom: 10 },

  button: {
    backgroundColor: COLORS.secondary,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: COLORS.textLight, fontSize: 16, fontWeight: 'bold' },

  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: '#64748b', fontSize: 14 },
  footerLink: { color: COLORS.primary, fontWeight: 'bold', fontSize: 14 },
});

export default Register;
