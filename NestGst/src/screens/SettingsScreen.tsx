import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { tenantAPI, billingAPI } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import ScreenLayout from '../components/common/ScreenLayout';
import { C, S } from '../theme';

const MODES = [
  { key: 'NON_GST', label: 'Non-GST' },
  { key: 'COMPOSITION', label: 'Composition' },
  { key: 'EXEMPT', label: 'Exempt' },
  { key: 'REGULAR', label: 'Regular GST' },
];

export default function SettingsScreen({ navigation }: any) {
  const { tenant, user, logout, refreshTenant } = useAuth();
  const [gstType, setGstType] = useState(tenant?.gstType || 'NON_GST');
  const [upiId, setUpiId] = useState(tenant?.upiId || '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await tenantAPI.updateProfile({ gstType, upiId });
      await refreshTenant();
      Alert.alert('Saved', 'Billing mode & UPI settings updated');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenLayout title="Settings" onBack={() => navigation.goBack()}>
      <ScrollView style={S.screen} contentContainerStyle={styles.pad}>
        <View style={S.card}>
          <Text style={S.h2}>{tenant?.companyName}</Text>
          <Text style={S.small}>
            {user?.name} ({user?.role}) • {user?.email}
          </Text>
        </View>

        <View style={S.card}>
          <Text style={S.label}>Billing / Tax Mode</Text>
          <View style={styles.modeGrid}>
            {MODES.map((m) => (
              <TouchableOpacity
                key={m.key}
                onPress={() => setGstType(m.key)}
                style={[styles.modeChip, gstType === m.key && styles.modeActive]}
              >
                <Text style={[styles.modeText, gstType === m.key && { color: C.white }]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={S.label}>UPI ID (for 1-Tap Counter QR)</Text>
          <TextInput
            style={[S.input, { marginBottom: 14 }]}
            value={upiId}
            onChangeText={setUpiId}
            placeholder="shop@okicici"
            autoCapitalize="none"
          />

          <TouchableOpacity style={S.btnPrimary} onPress={save} disabled={saving}>
            <Text style={S.btnPrimaryText}>{saving ? 'Saving...' : 'Save Settings'}</Text>
          </TouchableOpacity>
        </View>

        <View style={S.card}>
          <Text style={S.label}>Sales-Based Plans (+ 18% GST • Razorpay Test)</Text>
          <View style={{ gap: 8 }}>
            {[
              { code: 'MICRO_1L', label: 'Up to ₹1L/mo → ₹299 + GST' },
              { code: 'GROWTH_5L', label: 'Up to ₹5L/mo → ₹499 + GST' },
              { code: 'SCALE_10L', label: 'Up to ₹10L/mo → ₹799 + GST' },
              { code: 'UNLIMITED', label: 'Unlimited → ₹1,999 + GST' },
            ].map((p) => (
              <View key={p.code} style={S.rowBetween}>
                <Text style={S.small}>{p.label}</Text>
                <TouchableOpacity
                  style={styles.payBtn}
                  onPress={async () => {
                    try {
                      const order = await billingAPI.createOrder(p.code, false);
                      await billingAPI.verifyPayment({
                        plan: p.code,
                        isYearly: false,
                        razorpayOrderId: order.orderId,
                        razorpayPaymentId: `pay_test_${Date.now()}`,
                      });
                      await refreshTenant();
                      Alert.alert('Activated', `${p.code} plan activated (Test Mode)`);
                    } catch (err: any) {
                      Alert.alert('Error', err.message || 'Payment failed');
                    }
                  }}
                >
                  <Text style={styles.payBtnText}>Activate</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[S.btnSecondary, { borderColor: C.danger }]}
          onPress={logout}
        >
          <Text style={[S.btnSecondaryText, { color: C.danger }]}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  modeChip: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: C.white,
  },
  modeActive: { backgroundColor: C.primaryDark },
  modeText: { fontSize: 12, fontWeight: '400', color: C.black },
  payBtn: {
    backgroundColor: C.secondary,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  payBtnText: { fontSize: 11, fontWeight: '400', color: C.white },
});
