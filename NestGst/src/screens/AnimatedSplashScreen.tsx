import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

const ICON_SLIDE = 40;
const ICON_DURATION = 400;
const STAGGER = 260;
const FADE_OUT_DELAY = 850;
const FADE_OUT_DURATION = 320;

interface Props {
  onDone: () => void;
}

export default function AnimatedSplashScreen({ onDone }: Props) {
  const icon1Opacity = useRef(new Animated.Value(0)).current;
  const icon1Y = useRef(new Animated.Value(ICON_SLIDE)).current;
  const icon2Opacity = useRef(new Animated.Value(0)).current;
  const icon2Y = useRef(new Animated.Value(ICON_SLIDE)).current;
  const icon3Opacity = useRef(new Animated.Value(0)).current;
  const icon3Y = useRef(new Animated.Value(ICON_SLIDE)).current;
  const groupOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const iconIn = (opacity: Animated.Value, y: Animated.Value) =>
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: ICON_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(y, {
          toValue: 0,
          duration: ICON_DURATION,
          useNativeDriver: true,
        }),
      ]);

    Animated.sequence([
      Animated.stagger(STAGGER, [
        iconIn(icon1Opacity, icon1Y),
        iconIn(icon2Opacity, icon2Y),
        iconIn(icon3Opacity, icon3Y),
      ]),
      Animated.delay(FADE_OUT_DELAY),
      Animated.timing(groupOpacity, {
        toValue: 0,
        duration: FADE_OUT_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => onDone());
  }, [groupOpacity, icon1Opacity, icon1Y, icon2Opacity, icon2Y, icon3Opacity, icon3Y, onDone]);

  const items = [
    { badge: '₹', label: 'Fast POS', opacity: icon1Opacity, y: icon1Y },
    { badge: 'GST', label: 'All Modes', opacity: icon2Opacity, y: icon2Y },
    { badge: 'QR', label: 'Khata & UPI', opacity: icon3Opacity, y: icon3Y },
  ];

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.brandBox, { opacity: groupOpacity }]}>
        <View style={styles.logoTile}>
          <Text style={styles.logoLetter}>G</Text>
        </View>
        <Text style={styles.brandName}>NestGST</Text>
        <Text style={styles.brandSub}>by Pixelate Nest</Text>
      </Animated.View>

      <Animated.View style={[styles.iconsRow, { opacity: groupOpacity }]}>
        {items.map((item) => (
          <Animated.View
            key={item.label}
            style={[
              styles.iconWrap,
              { opacity: item.opacity, transform: [{ translateY: item.y }] },
            ]}
          >
            <View style={styles.iconCircle}>
              <Text style={styles.iconBadgeText}>{item.badge}</Text>
            </View>
            <Text style={styles.iconLabel}>{item.label}</Text>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#024BAB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  brandBox: {
    alignItems: 'center',
    marginBottom: 42,
  },
  logoTile: {
    width: 64,
    height: 64,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoLetter: {
    fontSize: 30,
    fontWeight: '800',
    color: '#024BAB',
  },
  brandName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  iconsRow: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'center',
  },
  iconWrap: {
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  iconLabel: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
