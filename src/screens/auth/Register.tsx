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
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../../utils';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';
import { userGoogleLogin, userRegister, resetRegister } from '../../app/reducers/auth';
import { API_BASE_URL } from '../../config/api';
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
  const authLoading = useSelector((state: RootState) => state.auth.isLoading);
  const {
    isLoading = false,
    isError = false,
    isSuccess = false,
    errorMessage = null,
    successMessage = null,
    emailSent = true,
    verificationUrl = null,
  } = registerState ?? {};

  useEffect(() => {
    dispatch(resetRegister());
  }, [dispatch]);

  const needsManualVerification = isSuccess && emailSent === false && !!verificationUrl;

  const goToLogin = () => {
    dispatch(resetRegister());
    navigation.navigate(ROUTES.LOGIN as never);
  };

  const openVerificationLink = () => {
    if (verificationUrl) {
      void Linking.openURL(verificationUrl);
    }
  };

  // Only auto-redirect when email was sent; otherwise user must open the verify link first.
  useEffect(() => {
    if (!isSuccess || needsManualVerification) {
      return;
    }

    const timer = setTimeout(() => {
      goToLogin();
    }, 3000);

    return () => clearTimeout(timer);
  }, [isSuccess, needsManualVerification, dispatch, navigation]);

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

  const handleGoogleSignUp = () => {
    if (isLoading || authLoading) return;
    dispatch(userGoogleLogin());
  };

  const displayError = validationError ?? errorMessage;
  const busy = isLoading || authLoading;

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

          {__DEV__ ? (
            <Text style={styles.apiHint}>API: {API_BASE_URL}</Text>
          ) : null}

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

          {needsManualVerification ? (
            <>
              <TouchableOpacity style={styles.verifyLinkButtonPrimary} onPress={openVerificationLink}>
                <Text style={styles.verifyLinkTextPrimary}>1. Tap to verify email in browser</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.continueButton} onPress={goToLogin}>
                <Text style={styles.continueButtonText}>2. Then go to Sign In</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.button, busy && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={busy || isSuccess}
            >
              <Text style={styles.buttonText}>
                {isLoading ? 'Registering...' : isSuccess ? 'Success!' : 'Register'}
              </Text>
            </TouchableOpacity>
          )}

          {isSuccess && !needsManualVerification ? (
            <TouchableOpacity style={styles.continueButton} onPress={goToLogin}>
              <Text style={styles.continueButtonText}>Continue to Sign In</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>or</Text>
            <View style={styles.orLine} />
          </View>

          <GoogleSignInButton
            onPress={handleGoogleSignUp}
            loading={authLoading}
            disabled={busy || isSuccess}
            variant="register"
          />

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
  apiHint: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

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
  verifyLinkButtonPrimary: {
    backgroundColor: '#0369a1',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    marginTop: 8,
  },
  verifyLinkTextPrimary: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  continueButton: {
    backgroundColor: COLORS.secondary,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  continueButtonText: { color: COLORS.textLight, fontSize: 16, fontWeight: 'bold' },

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
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: '#e2e8f0' },
  orText: { marginHorizontal: 10, color: '#94a3b8', fontSize: 12 },
});

export default Register;
