import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { C, S } from '../theme';

interface Props {
  onGoRegister: () => void;
}

export default function LoginScreen({ onGoRegister }: Props) {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    entrance.setValue(0);
    Animated.timing(entrance, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const slideUp = (distance = 24) => ({
    opacity: entrance,
    transform: [
      {
        translateY: entrance.interpolate({
          inputRange: [0, 1],
          outputRange: [distance, 0],
        }),
      },
    ],
  });

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Validation', 'Email and password are required');
      return;
    }
    setLoading(true);
    const res = await login(email.trim().toLowerCase(), password);
    setLoading(false);
    if (!res.success) {
      Alert.alert('Login Failed', res.error || 'Invalid credentials');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 24),
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Neo-Brutalist Blue Hero matching NestHR */}
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.logoTile}>
              <Text style={styles.logoLetter}>G</Text>
            </View>
            <View>
              <Text style={styles.brandName}>NestGST</Text>
              <Text style={styles.brandSub}>by Pixelate Nest</Text>
            </View>
          </View>
          <Text style={styles.heroHeadline}>
            Every bill. Every tax mode. One place.
          </Text>
          <View style={styles.pillRow}>
            {['Fast POS', 'Non-GST & GST', 'Khata & UPI'].map((tag) => (
              <View key={tag} style={styles.pill}>
                <Text style={styles.pillText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Animated Form Card */}
        <Animated.View style={[styles.formWrap, slideUp(28)]}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to your NestGST billing workspace
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={S.label}>Email</Text>
            <TextInput
              style={S.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@shop.com"
              placeholderTextColor={C.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={S.label}>Password</Text>
            <View style={styles.pwWrap}>
              <TextInput
                style={styles.pwInput}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={C.textLight}
                secureTextEntry={!showPw}
              />
              <TouchableOpacity
                onPress={() => setShowPw((v) => !v)}
                style={styles.pwToggle}
              >
                <Text style={styles.pwToggleText}>
                  {showPw ? 'HIDE' : 'SHOW'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[S.btnPrimary, loading && styles.disabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <Text style={S.btnPrimaryText}>Sign In →</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onGoRegister} style={styles.switchBtn}>
            <Text style={styles.switchText}>
              New business?{' '}
              <Text style={styles.switchLink}>Create free workspace</Text>
            </Text>
          </TouchableOpacity>

          <Text style={styles.legal}>
            © 2026 Pixelate Nest ·{' '}
            <Text
              style={styles.legalLink}
              onPress={() =>
                Linking.openURL(
                  'https://www.pixelatenest.com/legal/privacy-policy.html',
                )
              }
            >
              Privacy
            </Text>{' '}
            ·{' '}
            <Text
              style={styles.legalLink}
              onPress={() =>
                Linking.openURL(
                  'https://www.pixelatenest.com/legal/terms-of-service.html',
                )
              }
            >
              Terms
            </Text>
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: C.white },
  hero: {
    backgroundColor: C.primaryDark,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderBottomWidth: 3,
    borderBottomColor: C.black,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  logoTile: {
    width: 44,
    height: 44,
    backgroundColor: C.white,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: { fontSize: 22, fontWeight: '800', color: C.primaryDark },
  brandName: { fontSize: 22, fontWeight: '800', color: C.white },
  brandSub: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.75)' },
  heroHeadline: {
    fontSize: 22,
    fontWeight: '800',
    color: C.white,
    lineHeight: 28,
    marginBottom: 14,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  pillText: { color: C.white, fontSize: 11, fontWeight: '700' },
  formWrap: { padding: 24, flex: 1 },
  title: { fontSize: 26, fontWeight: '800', color: C.black, marginBottom: 4 },
  subtitle: { fontSize: 13, color: C.textLight, marginBottom: 22 },
  fieldGroup: { marginBottom: 16 },
  pwWrap: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    backgroundColor: C.white,
    overflow: 'hidden',
  },
  pwInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '500',
    color: C.black,
  },
  pwToggle: {
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderLeftWidth: 2,
    borderLeftColor: C.black,
    backgroundColor: '#F9FAFB',
  },
  pwToggleText: { fontSize: 11, fontWeight: '800', color: C.black },
  disabled: { opacity: 0.6 },
  switchBtn: { marginTop: 20, alignItems: 'center' },
  switchText: { fontSize: 13, color: C.textLight },
  switchLink: { color: C.black, fontWeight: '800', textDecorationLine: 'underline' },
  legal: {
    marginTop: 24,
    textAlign: 'center',
    fontSize: 11,
    color: C.textLight,
  },
  legalLink: { color: C.primaryDark, fontWeight: '700' },
});
