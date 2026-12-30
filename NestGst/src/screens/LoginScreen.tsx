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
import { C, FONT } from '../theme';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ArrowRight,
  ArrowLeft,
  Store,
  User,
  Smartphone,
  FileText,
  UserPlus,
} from 'lucide-react-native';

// Drop your custom Lottie JSON in src/assets/lottie/login.json and swap the hero box with <LottieView> once lottie-react-native is linked.
const logoNoBg = require('../assets/images/NestGSTLogoNoBG.png');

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

  // Register state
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
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [authMode, pending2FA, entrance]);

  const slideUp = (distance = 32) => ({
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
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Clean white NestHR-style animated header / Lottie slot */}
        <Animated.View style={[styles.lottieSlot, slideUp(40)]}>
          <Image source={logoNoBg} style={styles.logo} resizeMode="contain" />
          <View style={styles.pillRow}>
            {['Fast POS', 'Non-GST & GST', 'Khata & UPI'].map((t) => (
              <View key={t} style={styles.pill}>
                <Text style={styles.pillText}>{t}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View style={slideUp(20)}>
          <Text style={styles.cardTitle}>
            {pending2FA !== null
              ? 'Two-Factor Auth'
              : authMode === 'LOGIN'
                ? 'Login'
                : 'Create account'}
          </Text>

          {pending2FA !== null ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Authentication Code</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={[styles.input, { textAlign: 'center', letterSpacing: 8, fontSize: 20 }]}
                    value={tfaCode}
                    onChangeText={setTfaCode}
                    placeholder="000000"
                    placeholderTextColor={C.textLight}
                    maxLength={8}
                    autoFocus
                  />
                </View>
              </View>
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={handleVerify2FA}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <>
                    <ArrowRight size={16} color={C.white} />
                    <Text style={styles.btnPrimaryText}>Verify Code</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPending2FA(null);
                  setTfaCode('');
                }}
                style={styles.linkBtn}
              >
                <View style={styles.backRow}>
                  <ArrowLeft size={14} color={C.primary} />
                  <Text style={styles.linkText}>Back to login</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : authMode === 'LOGIN' ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <View style={styles.inputRow}>
                  <Mail size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@company.com"
                    placeholderTextColor={C.textLight}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputRow}>
                  <Lock size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Your password"
                    placeholderTextColor={C.textLight}
                    secureTextEntry={!showPw}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPw((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    {showPw ? (
                      <EyeOff size={16} color={C.textMuted} />
                    ) : (
                      <Eye size={16} color={C.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <>
                    <LogIn size={16} color={C.white} />
                    <Text style={styles.btnPrimaryText}>Sign In</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setAuthMode('REGISTER')}
                style={styles.linkBtn}
              >
                <Text style={styles.mutedText}>
                  New to NestGST?{' '}
                  <Text style={styles.linkText}>Create an account</Text>
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.subLink}>
                Set up your NestGST workspace ·{' '}
                <Text style={styles.linkText} onPress={() => setAuthMode('LOGIN')}>
                  Sign in
                </Text>
              </Text>

              <Text style={styles.label}>Tax Mode</Text>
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

              <View style={styles.field}>
                <Text style={styles.label}>Business / Shop Name</Text>
                <View style={styles.inputRow}>
                  <Store size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={companyName}
                    onChangeText={setCompanyName}
                    placeholder="Sharma Chai Corner"
                    placeholderTextColor={C.textLight}
                  />
                </View>
              </View>

              {needsGstin && (
                <View style={styles.field}>
                  <Text style={styles.label}>GSTIN</Text>
                  <View style={styles.inputRow}>
                    <FileText size={16} color={C.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      value={gstin}
                      onChangeText={setGstin}
                      placeholder="27AABCU9603R1ZX"
                      placeholderTextColor={C.textLight}
                      autoCapitalize="characters"
                    />
                  </View>
                </View>
              )}

              <View style={styles.field}>
                <Text style={styles.label}>Owner Name</Text>
                <View style={styles.inputRow}>
                  <User size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={ownerName}
                    onChangeText={setOwnerName}
                    placeholder="Rajesh Sharma"
                    placeholderTextColor={C.textLight}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Mobile</Text>
                <View style={styles.inputRow}>
                  <Smartphone size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={mobile}
                    onChangeText={setMobile}
                    placeholder="9876543210"
                    placeholderTextColor={C.textLight}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <View style={styles.inputRow}>
                  <Mail size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={regEmail}
                    onChangeText={setRegEmail}
                    placeholder="you@company.com"
                    placeholderTextColor={C.textLight}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputRow}>
                  <Lock size={16} color={C.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={regPassword}
                    onChangeText={setRegPassword}
                    placeholder="Create a strong password"
                    placeholderTextColor={C.textLight}
                    secureTextEntry={!showRegPw}
                  />
                  <TouchableOpacity
                    onPress={() => setShowRegPw((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    {showRegPw ? (
                      <EyeOff size={16} color={C.textMuted} />
                    ) : (
                      <Eye size={16} color={C.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <>
                    <UserPlus size={16} color={C.white} />
                    <Text style={styles.btnPrimaryText}>Create Account</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </Animated.View>

        <Text style={styles.legal}>
          By signing in you agree to the{' '}
          <Text
            style={styles.linkText}
            onPress={() =>
              Linking.openURL('https://www.pixelatenest.com/legal/privacy-policy.html')
            }
          >
            Privacy Policy
          </Text>{' '}
          &{' '}
          <Text
            style={styles.linkText}
            onPress={() =>
              Linking.openURL('https://www.pixelatenest.com/legal/terms-of-service.html')
            }
          >
            Terms of Service
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
  },
  lottieSlot: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logo: {
    width: 190,
    height: 58,
    marginBottom: 12,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  pill: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#EFF5FF',
  },
  pillText: {
    fontFamily: FONT.regular,
    fontSize: 11,
    fontWeight: '400',
    color: C.primary,
  },
  cardTitle: {
    fontFamily: FONT.regular,
    fontSize: 34,
    fontWeight: '400',
    color: '#000000',
    marginBottom: 16,
  },
  subLink: {
    fontFamily: FONT.regular,
    fontSize: 13,
    fontWeight: '400',
    color: C.textLight,
    marginBottom: 16,
  },
  field: { marginBottom: 14 },
  label: {
    fontFamily: FONT.regular,
    fontSize: 12,
    fontWeight: '400',
    color: C.black,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: C.black,
    backgroundColor: C.white,
  },
  inputIcon: { marginLeft: 12 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    flex: 1,
    fontFamily: FONT.regular,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '400',
    color: C.black,
  },
  eyeBtn: { paddingHorizontal: 14, paddingVertical: 12 },
  btnPrimary: {
    backgroundColor: C.primary,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderColor: C.black,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  btnPrimaryText: {
    fontFamily: FONT.regular,
    color: C.white,
    fontWeight: '400',
    fontSize: 14,
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  modeChip: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: C.white,
  },
  modeChipActive: { backgroundColor: C.primary },
  modeText: { fontFamily: FONT.regular, fontSize: 11, fontWeight: '400', color: C.black },
  linkBtn: { marginTop: 18, alignItems: 'center' },
  mutedText: { fontFamily: FONT.regular, fontSize: 13, fontWeight: '400', color: C.textLight },
  linkText: { fontFamily: FONT.regular, fontSize: 13, fontWeight: '400', color: C.primary },
  legal: {
    marginTop: 22,
    textAlign: 'center',
    fontFamily: FONT.regular,
    fontSize: 11,
    fontWeight: '400',
    color: C.textLight,
  },
});
