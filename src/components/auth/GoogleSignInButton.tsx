import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { GOOGLE_SIGNIN_ENABLED } from '../../config/google';

interface GoogleSignInButtonProps {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'login' | 'register';
}

const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onPress,
  loading = false,
  disabled = false,
  variant = 'login',
}) => {
  if (!GOOGLE_SIGNIN_ENABLED) {
    return null;
  }

  const busy = loading || disabled;

  return (
    <TouchableOpacity
      style={[styles.button, busy && styles.buttonDisabled]}
      onPress={onPress}
      disabled={busy}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color="#1e293b" size="small" />
      ) : (
        <>
          <View style={styles.iconWrap}>
            <Text style={styles.iconG}>G</Text>
          </View>
          <Text style={styles.label}>
            {variant === 'register' ? 'Continue with Google' : 'Continue with Google'}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E8EDF5',
    marginBottom: 8,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  iconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconG: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4285F4',
  },
  label: {
    color: '#1e293b',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default GoogleSignInButton;
