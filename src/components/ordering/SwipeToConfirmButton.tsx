import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  Dimensions,
} from 'react-native';
import { CART_THEME as T } from '../../theme/cartTheme';

const { width: SW } = Dimensions.get('window');
const TRACK_PAD = 20;
const THUMB = 52;

interface SwipeToConfirmButtonProps {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  loading?: boolean;
}

const SwipeToConfirmButton: React.FC<SwipeToConfirmButtonProps> = ({
  label,
  onConfirm,
  disabled = false,
  loading = false,
}) => {
  const trackWidth = SW - TRACK_PAD * 2;
  const maxDrag = trackWidth - THUMB - 12;
  const dragX = useRef(new Animated.Value(0)).current;
  const confirmed = useRef(false);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled && !loading,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
      onPanResponderMove: (_, g) => {
        const x = Math.max(0, Math.min(maxDrag, g.dx));
        dragX.setValue(x);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx >= maxDrag * 0.82 && !confirmed.current) {
          confirmed.current = true;
          Animated.timing(dragX, {
            toValue: maxDrag,
            duration: 120,
            useNativeDriver: false,
          }).start(() => {
            onConfirm();
            setTimeout(() => {
              confirmed.current = false;
              dragX.setValue(0);
            }, 600);
          });
        } else {
          Animated.spring(dragX, {
            toValue: 0,
            useNativeDriver: false,
            friction: 7,
          }).start();
        }
      },
    }),
  ).current;

  const fillWidth = dragX.interpolate({
    inputRange: [0, maxDrag],
    outputRange: [THUMB + 12, trackWidth],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.wrap, disabled && styles.wrapDisabled]}>
      <View style={styles.track} {...pan.panHandlers}>
        <Animated.View style={[styles.fill, { width: fillWidth }]} />
        <Text style={styles.label}>{loading ? 'Please wait...' : label}</Text>
        <Text style={styles.chevrons}>{'›››'}</Text>
        <Animated.View style={[styles.thumb, { transform: [{ translateX: dragX }] }]}>
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.thumbIcon}>›</Text>
          )}
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: TRACK_PAD, paddingVertical: 8 },
  wrapDisabled: { opacity: 0.5 },
  track: {
    height: 56,
    borderRadius: 28,
    backgroundColor: T.trackBg,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: T.accentDark,
    borderRadius: 28,
    opacity: 0.35,
  },
  label: {
    alignSelf: 'center',
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  chevrons: {
    position: 'absolute',
    right: 20,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '800',
    fontSize: 16,
  },
  thumb: {
    position: 'absolute',
    left: 6,
    top: 4,
    width: THUMB,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  thumbIcon: {
    color: T.accent,
    fontSize: 28,
    fontWeight: '800',
    marginTop: -2,
  },
});

export default SwipeToConfirmButton;
