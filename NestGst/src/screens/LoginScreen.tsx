import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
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
import { authAPI } from '../api/client';
import { C, S } from '../theme';

const heroLogo = require('../assets/images/NestGSTLogowithBG.png');

const TAX_MODES = [
  { key: 'NON_GST', label: 'Non-GST' },
  { key: 'REGULAR', label: 'Regular GST' },
  { key: 'COMPOSITION', label: 'Composition' },
  { key: 'EXEMPT', label: 'Exempt' },
];

export default function LoginScreen({ onGoRegister: _onGoRegister }: { onGoRegister?: () => void }) {
  const { login, completeLogin, register } = useAuth();
  const insets = useSafeAreaInsets();
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  // 2FA state
  const [pending2FA, setPending2FA] = useState<string | null>(null);
  const [tfaCode, setTfaCode] = useState('');

  // Register state (inline on same page like NestHR)
  const [companyName, setCompanyName] = useState('');
  const [gstType, setGstType] = useState('NON_GST');
  const [gstin, setGstin] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);

  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    entrance.setValue(0);
    Animated.timing(entrance, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [authMode, pending2FA, entrance]);

  const slideUp = (distance = 22) => ({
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
    if (res.requires2FA) {
      setPending2FA(res.pendingToken || '');
      return;
    }
    if (!res.success) {
      Alert.alert('Login Failed', res.error || 'Invalid credentials');
    }
  };

  const handleVerify2FA = async () => {
    if (!tfaCode.trim()) return;
    setLoading(true);
    try {
      const data = await authAPI.verify2FA(pending2FA || '', tfaCode.trim());
      const token = data.accessToken || data.token;
      completeLogin(data.user, token, data.user?.tenant || null);
    } catch (err: any) {
      Alert.alert('2FA Error', err.message || 'Invalid authenticator code');
    } finally {
      setLoading(false);
    }
  };

  const needsGstin = ['REGULAR', 'COMPOSITION'].includes(gstType);

  const handleRegister = async () => {
    if (!companyName.trim() || !ownerName.trim() || !regEmail.trim() || !mobile.trim() || !regPassword) {
      Alert.alert('Validation', 'Please fill all required fields');
      return;
    }
    if (needsGstin && !gstin.trim()) {
      Alert.alert('Validation', 'GSTIN is required for Regular / Composition mode');
      return;
    }
    setLoading(true);
    const res = await register({
      companyName: companyName.trim(),
      gstType,
      industryProfile: gstType === 'NON_GST' ? 'MICRO_RETAIL' : 'GENERAL',
      ...(needsGstin && { gstin: gstin.trim().toUpperCase() }),
      ownerName: ownerName.trim(),
      email: regEmail.trim().toLowerCase(),
      mobile: mobile.trim(),
      password: regPassword,
    });
    setLoading(false);
    if (!res.success) {
      Alert.alert('Registration Failed', res.error || 'Could not register');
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
            <Image
              source={heroLogo}
              style={styles.heroLogo}
              resizeMode="contain"
            />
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

        <Animated.View style={[styles.formWrap, slideUp(24)]}>
          {!pending2FA && (
            <View style={styles.segRow}>
              <TouchableOpacity
                onPress={() => setAuthMode('LOGIN')}
                style={[styles.segBtn, authMode === 'LOGIN' && styles.segActiveBlue]}
              >
                <Text style={[styles.segText, authMode === 'LOGIN' && { color: C.white }]}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setAuthMode('REGISTER')}
                style={[
                  styles.segBtn,
                  { borderLeftWidth: 2, borderLeftColor: C.black },
                  authMode === 'REGISTER' && styles.segActiveOrange,
                ]}
              >
                <Text style={[styles.segText, authMode === 'REGISTER' && { color: C.white }]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {pending2FA ? (
            <>
              <Text style={styles.title}>Two-Factor Auth</Text>
              <Text style={styles.subtitle}>
                Enter the 6-digit code from your authenticator app or a backup code
              </Text>
              <View style={styles.fieldGroup}>
                <Text style={S.label}>Authenticator / Backup Code</Text>
                <TextInput
                  style={[S.input, { textAlign: 'center', letterSpacing: 6, fontSize: 18 }]}
                  value={tfaCode}
                  onChangeText={setTfaCode}
                  placeholder="000000"
                  maxLength={8}
                />
              </View>
              <TouchableOpacity
                style={S.btnPrimary}
                onPress={handleVerify2FA}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <Text style={S.btnPrimaryText}>Verify & Sign In →</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPending2FA(null);
                  setTfaCode('');
                }}
                style={styles.switchBtn}
              >
                <Text style={styles.switchLink}>← Back to login</Text>
              </TouchableOpacity>
            </>
          ) : authMode === 'LOGIN' ? (
            <>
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
            </>
          ) : (
            <>
              <Text style={styles.title}>Create free workspace</Text>
              <Text style={styles.subtitle}>
                Starts at ₹299/mo + GST (up to ₹1L sales) • 14-day free trial
              </Text>

              <Text style={S.label}>Tax Mode</Text>
              <View style={styles.modeRow}>
                {TAX_MODES.map((m) => {
                  const active = gstType === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      onPress={() => setGstType(m.key)}
                      style={[styles.modeChip, active && styles.modeChipActive]}
                    >
                      <Text style={[styles.modeText, active && { color: C.white }]}>
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={S.label}>Business / Shop Name</Text>
                <TextInput
                  style={S.input}
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder="Sharma Chai Corner"
                />
              </View>

              {needsGstin && (
                <View style={styles.fieldGroup}>
                  <Text style={S.label}>GSTIN</Text>
                  <TextInput
                    style={S.input}
                    value={gstin}
                    onChangeText={setGstin}
                    placeholder="27AABCU9603R1ZX"
                    autoCapitalize="characters"
                  />
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={S.label}>Owner Name</Text>
                <TextInput
                  style={S.input}
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Rajesh Sharma"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={S.label}>Mobile</Text>
                <TextInput
                  style={S.input}
                  value={mobile}
                  onChangeText={setMobile}
                  placeholder="9876543210"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={S.label}>Email</Text>
                <TextInput
                  style={S.input}
                  value={regEmail}
                  onChangeText={setRegEmail}
                  placeholder="owner@shop.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={S.label}>Password</Text>
                <View style={styles.pwWrap}>
                  <TextInput
                    style={styles.pwInput}
                    value={regPassword}
                    onChangeText={setRegPassword}
                    placeholder="Min 8 characters"
                    placeholderTextColor={C.textLight}
                    secureTextEntry={!showRegPw}
                  />
                  <TouchableOpacity
                    onPress={() => setShowRegPw((v) => !v)}
                    style={styles.pwToggle}
                  >
                    <Text style={styles.pwToggleText}>
                      {showRegPw ? 'HIDE' : 'SHOW'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={[S.btnOrange, loading && styles.disabled]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <Text style={S.btnPrimaryText}>Create Account & Start →</Text>
                )}
              </TouchableOpacity>
            </>
          )}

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
    paddingVertical: 24,
    borderBottomWidth: 3,
    borderBottomColor: C.black,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroLogo: {
    width: 170,
    height: 54,
    backgroundColor: C.white,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
  },
  heroHeadline: {
    fontSize: 21,
    fontWeight: '800',
    color: C.white,
    lineHeight: 27,
    marginBottom: 12,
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
  formWrap: { padding: 22, flex: 1 },
  segRow: {
    flexDirection: 'row',
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 18,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: C.white,
  },
  segActiveBlue: { backgroundColor: C.primaryDark },
  segActiveOrange: { backgroundColor: C.secondary },
  segText: { fontSize: 13, fontWeight: '800', color: C.black },
  title: { fontSize: 24, fontWeight: '800', color: C.black, marginBottom: 4 },
  subtitle: { fontSize: 12, color: C.textLight, marginBottom: 18 },
  fieldGroup: { marginBottom: 14 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  modeChip: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: C.white,
  },
  modeChipActive: { backgroundColor: C.primaryDark },
  modeText: { fontSize: 11, fontWeight: '700', color: C.black },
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
  switchBtn: { marginTop: 18, alignItems: 'center' },
  switchLink: { color: C.black, fontWeight: '800', textDecorationLine: 'underline' },
  legal: {
    marginTop: 22,
    textAlign: 'center',
    fontSize: 11,
    color: C.textLight,
  },
  legalLink: { color: C.primaryDark, fontWeight: '700' },
});
