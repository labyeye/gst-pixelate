import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { C, S } from '../theme';
import PurchaseScreen from './PurchaseScreen';
import ExpensesScreen from './ExpensesScreen';
import SettingsScreen from './SettingsScreen';

type SubScreen = 'MENU' | 'PURCHASE' | 'EXPENSES' | 'SETTINGS';

export default function MoreScreen() {
  const { tenant, logout } = useAuth();
  const [sub, setSub] = useState<SubScreen>('MENU');

  if (sub === 'PURCHASE') return <PurchaseScreen onBack={() => setSub('MENU')} />;
  if (sub === 'EXPENSES') return <ExpensesScreen onBack={() => setSub('MENU')} />;
  if (sub === 'SETTINGS') {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.backBar}>
          <TouchableOpacity onPress={() => setSub('MENU')}>
            <Text style={styles.backText}>← All Modules</Text>
          </TouchableOpacity>
        </View>
        <SettingsScreen />
      </View>
    );
  }

  const tiles: { key: SubScreen; title: string; sub: string; badge: string }[] = [
    {
      key: 'PURCHASE',
      title: 'Purchase Orders & Bills',
      sub: 'POs, Vendor Bills, Receive Stock',
      badge: '🛒',
    },
    {
      key: 'EXPENSES',
      title: 'Daily Expenses',
      sub: 'Cash, UPI & Raw Material Spend',
      badge: '💸',
    },
    {
      key: 'SETTINGS',
      title: 'Billing Mode & UPI QR',
      sub: `Current: ${tenant?.gstType || 'NON_GST'}`,
      badge: '⚙️',
    },
  ];

  return (
    <ScrollView style={S.screen} contentContainerStyle={styles.pad}>
      <Text style={[S.h2, { marginBottom: 14 }]}>All Modules</Text>
      {tiles.map((t) => (
        <TouchableOpacity
          key={t.key}
          style={[S.card, S.rowBetween]}
          onPress={() => setSub(t.key)}
        >
          <View style={styles.tileLeft}>
            <View style={styles.badgeBox}>
              <Text style={{ fontSize: 18 }}>{t.badge}</Text>
            </View>
            <View>
              <Text style={S.h3}>{t.title}</Text>
              <Text style={S.small}>{t.sub}</Text>
            </View>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[S.btnSecondary, { borderColor: C.danger, marginTop: 10 }]}
        onPress={logout}
      >
        <Text style={[S.btnSecondaryText, { color: C.danger }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  tileLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badgeBox: {
    width: 42,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.black,
    backgroundColor: '#EFF5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 18, fontWeight: '800', color: C.primaryDark },
  backBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: C.white,
    borderBottomWidth: 2,
    borderBottomColor: C.black,
  },
  backText: { fontSize: 13, fontWeight: '800', color: C.primaryDark },
});
