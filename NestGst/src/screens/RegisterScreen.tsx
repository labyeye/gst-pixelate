import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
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
  onGoLogin: () => void;
}

const TAX_MODES = [
  { key: 'NON_GST', label: 'Non-GST' },
  { key: 'REGULAR', label: 'Regular GST' },
  { key: 'COMPOSITION', label: 'Composition' },
  { key: 'EXEMPT', label: 'Exempt' },
];

export default function RegisterScreen({ onGoLogin }: Props) {
  const { register } = useAuth();
  const insets = useSafeAreaInsets();
  const [companyName, setCompanyName] = useState('');
  const [gstType, setGstType] = useState('NON_GST');
  const [gstin, setGstin] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const needsGstin = ['REGULAR', 'COMPOSITION'].includes(gstType);

  const handleRegister = async () => {
    if (!companyName || !ownerName || !email || !mobile || !password) {
      Alert.alert('Validation', 'Please fill all required fields');
      return;
    }
    if (needsGstin && !gstin) {
      Alert.alert('Validation', 'GSTIN is required for Regular / Composition mode');
      return;
    }
    setLoading(true);
    const res = await register({
      companyName,
      gstType,
      industryProfile: gstType === 'NON_GST' ? 'MICRO_RETAIL' : 'GENERAL',
      ...(needsGstin && { gstin }),
      ownerName,
      email,
      mobile,
      password,
    });
    setLoading(false);
    if (!res.success) {
      Alert.alert('Registration Failed', res.error || 'Could not register');
    }
  };

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 24),
        paddingHorizontal: 22,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Animated.View style={{ opacity: entrance }}>
        <Text style={styles.title}>Create Workspace</Text>
        <Text style={styles.subtitle}>
          Works for Chai Tapri, Kirana, Freelancers & GST Businesses
        </Text>

        <Text style={S.label}>Tax / Billing Mode</Text>
        <View style={styles.modeRow}>
          {TAX_MODES.map((m) => {
            const active = gstType === m.key;
            return (
              <TouchableOpacity
                key={m.key}
                onPress={() => setGstType(m.key)}
                style={[styles.modeChip, active && styles.modeChipActive]}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.field}>
          <Text style={S.label}>Business / Shop Name</Text>
          <TextInput
            style={S.input}
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Sharma Chai Corner"
          />
        </View>

        {needsGstin && (
          <View style={styles.field}>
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

        <View style={styles.field}>
          <Text style={S.label}>Owner Name</Text>
          <TextInput
            style={S.input}
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Rajesh Sharma"
          />
        </View>

        <View style={styles.field}>
          <Text style={S.label}>Email</Text>
          <TextInput
            style={S.input}
            value={email}
            onChangeText={setEmail}
            placeholder="owner@shop.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.field}>
          <Text style={S.label}>Mobile</Text>
          <TextInput
            style={S.input}
            value={mobile}
            onChangeText={setMobile}
            placeholder="9876543210"
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.field}>
          <Text style={S.label}>Password</Text>
          <TextInput
            style={S.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Min 8 characters"
            secureTextEntry
          />
        </View>

        <TouchableOpacity
          style={S.btnOrange}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <Text style={S.btnPrimaryText}>Create Account →</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={onGoLogin} style={styles.backBtn}>
          <Text style={styles.backText}>Already have an account? Sign in</Text>
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: C.white },
  title: { fontSize: 26, fontWeight: '800', color: C.black, marginBottom: 4 },
  subtitle: { fontSize: 13, color: C.textLight, marginBottom: 18 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  modeChip: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: C.white,
  },
  modeChipActive: { backgroundColor: C.primary },
  modeText: { fontSize: 12, fontWeight: '700', color: C.black },
  modeTextActive: { color: C.white },
  field: { marginBottom: 14 },
  backBtn: { marginTop: 18, alignItems: 'center' },
  backText: { fontSize: 13, fontWeight: '700', color: C.primaryDark },
});
