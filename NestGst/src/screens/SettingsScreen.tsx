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
import { tenantAPI } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { C, S } from '../theme';

const MODES = [
  { key: 'NON_GST', label: 'Non-GST' },
  { key: 'COMPOSITION', label: 'Composition' },
  { key: 'EXEMPT', label: 'Exempt' },
  { key: 'REGULAR', label: 'Regular GST' },
];

export default function SettingsScreen() {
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
        <Text style={S.label}>Sales-Based Plans (+ 18% GST)</Text>
        <View style={{ gap: 6 }}>
          <Text style={S.small}>• Up to ₹1 Lakh sales/mo → ₹299 + GST</Text>
          <Text style={S.small}>• Up to ₹5 Lakh sales/mo → ₹499 + GST</Text>
          <Text style={S.small}>• Up to ₹10 Lakh sales/mo → ₹799 + GST</Text>
          <Text style={S.small}>• Unlimited sales → ₹1,999 + GST</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[S.btnSecondary, { borderColor: C.danger }]}
        onPress={logout}
      >
        <Text style={[S.btnSecondaryText, { color: C.danger }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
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
  modeText: { fontSize: 12, fontWeight: '700', color: C.black },
});
