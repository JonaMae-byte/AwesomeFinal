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
  Image,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../../utils';
import { API_BASE_URL } from '../../config/api';
import { pingApiHealth } from '../../app/api/health';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';
import { clearLoginPending, userGoogleLogin, userLogin } from '../../app/reducers/auth';
import { RootState, AppDispatch } from '../../store';

const LOGO_URI = 'https://scontent.fcgy2-2.fna.fbcdn.net/v/t39.30808-1/485370720_1091654172975889_7346440616091128480_n.jpg?stp=dst-jpg_s200x200_tt6&_nc_cat=101&ccb=1-7&_nc_sid=2d3e12&_nc_eui2=AeFemDha5pONjfEJOBqMZBJKEHtSBySQzLwQe1IHJJDMvBznaSyPcj6ypM8dwJ4Zoo-Ai4r7B_K24-KCqfJMO-VI&_nc_ohc=17SZl6czdsYQ7kNvwHbQoFj&_nc_oc=AdnUBPU5idBNy1mFrVtKgDTnvQIGHMdP4tD3zH5HcAtO-Gd_KLnkD1Vqw3nr05YK_XY&_nc_zt=24&_nc_ht=scontent.fcgy2-2.fna&_nc_gid=R8xWqfgAN5AviG7zlDeqIg&oh=00_AfuLGppcHll7zvr8a38uh6T5ezzSPzSib1eRK5A-AIEJbw&oe=699D9581';

const Login: React.FC = () => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [serverHint, setServerHint] = useState<string | null>(null);

  const navigation = useNavigation();
  const dispatch: AppDispatch = useDispatch();

  const { isLoading, isError, errorMessage, data } = useSelector((state: RootState) => state.auth);
  const busy = isLoading;

  // Clear stuck loading from persisted state or interrupted login
  useEffect(() => {
    if (!data?.token) {
      dispatch(clearLoginPending());
    }
  }, [dispatch, data?.token]);

  useEffect(() => {
    let cancelled = false;
    pingApiHealth().then((hint) => {
      if (!cancelled) {
        setServerHint(hint);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayError = isError ? errorMessage : serverHint;

  const handleLogin = () => {
    if (busy) return;
    if (username.trim() === '' || password === '') {
      return;
    }
    dispatch(clearLoginPending());
    dispatch(userLogin({ username: username.trim(), password }));
  };

  const handleGoogleLogin = () => {
    if (busy) return;
    dispatch(clearLoginPending());
    dispatch(userGoogleLogin());
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >

          {/* HEADER */}
          <View style={styles.headerBackground}>

            {/* LOGO */}
            <View style={styles.logoWrapper}>
              <Image
                source={{ uri: LOGO_URI }}
                style={styles.logo}
                resizeMode="cover"
              />
            </View>

            <Text style={styles.appName}>Welcome Back!</Text>
            <Text style={styles.appTagline}>Sign in to your account</Text>

          </View>

          {/* FORM CARD */}
          <View style={styles.card}>

            {/* CARD HEADER ROW */}
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleGroup}>
                <Text style={styles.cardTitle}>Sign In</Text>
                <Text style={styles.subtitle}>Enter your credentials to continue</Text>
              </View>
              <View style={styles.cardBadge}>
                <Text style={styles.cardBadgeText}>🔐</Text>
              </View>
            </View>

            <View style={styles.dividerLine} />

            {__DEV__ ? (
              <Text style={styles.apiHint}>API: {API_BASE_URL}</Text>
            ) : null}

            {displayError ? (
              <View style={styles.serverBanner}>
                <Text style={styles.serverBannerText}>⚠ {displayError}</Text>
              </View>
            ) : null}

            {/* USERNAME */}
            <Text style={styles.label}>USERNAME</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.inputIcon}>👤</Text>
              <TextInput
                style={styles.inputText}
                placeholder="Enter your username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                placeholderTextColor="#B0BAC9"
              />
            </View>

            {/* PASSWORD */}
            <Text style={styles.label}>PASSWORD</Text>
            <View style={[styles.inputContainer, isError && styles.inputErrorBorder]}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={styles.inputText}
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholderTextColor="#B0BAC9"
              />
            </View>

            {/* LOGIN ERROR (credentials / verification) */}
            {isError && errorMessage ? (
              <Text style={styles.errorText}>⚠ {errorMessage}</Text>
            ) : null}

            {/* FORGOT PASSWORD */}
            <TouchableOpacity style={styles.forgotContainer}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* LOGIN BUTTON */}
            <TouchableOpacity
              style={[styles.loginButton, busy && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Text style={styles.loginButtonText}>{busy ? 'Signing in...' : 'LOGIN'}</Text>
            </TouchableOpacity>

            {/* DIVIDER */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <GoogleSignInButton onPress={handleGoogleLogin} loading={busy} disabled={busy} />

            {/* REGISTER LINK */}
            <View style={styles.registerContainer}>
              <Text style={styles.registerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate(ROUTES.REGISTER as never)}>
                <Text style={styles.registerLink}>Register</Text>
              </TouchableOpacity>
            </View>

          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: '#2B6BE6',
  },

  container: {
    flex: 1,
  },

  scroll: {
    flexGrow: 1,
    backgroundColor: '#EEF2F7',
  },

  // Header
  headerBackground: {
    backgroundColor: '#2B6BE6',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 70,
    borderBottomLeftRadius: 50,
    borderBottomRightRadius: 50,
  },

  logoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },

  logo: {
    width: '100%',
    height: '100%',
  },

  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  appTagline: {
    fontSize: 13,
    color: '#C5D8FF',
    marginTop: 4,
  },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: -40,
    borderRadius: 28,
    padding: 28,
    shadowColor: '#B0C4DE',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 30,
  },

  // Card Header Row
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },

  cardTitleGroup: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 4,
  },

  subtitle: {
    fontSize: 12,
    color: '#8A93A8',
  },

  cardBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EEF2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardBadgeText: {
    fontSize: 20,
  },

  // Inputs
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A93A8',
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 4,
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    backgroundColor: '#F7F9FC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    paddingHorizontal: 14,
    gap: 10,
  },

  inputIcon: {
    fontSize: 16,
  },

  inputErrorBorder: {
    borderColor: '#ef4444',
  },

  inputText: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A2E',
    paddingVertical: 14,
  },

  apiHint: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  serverBanner: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  serverBannerText: {
    color: '#b91c1c',
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
  },

  forgotContainer: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: -8,
  },

  forgotText: {
    fontSize: 13,
    color: '#2B6BE6',
    fontWeight: '600',
  },

  // Login Button
  loginButton: {
    width: '100%',
    backgroundColor: '#2B6BE6',
    borderRadius: 14,
    paddingVertical: 16,
    marginBottom: 20,
    shadowColor: '#2B6BE6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
    alignItems: 'center',
  },

  loginButtonDisabled: {
    backgroundColor: '#7AAAF0',
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E8EDF5',
  },

  dividerText: {
    marginHorizontal: 10,
    fontSize: 12,
    color: '#8A93A8',
  },

  // Register
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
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