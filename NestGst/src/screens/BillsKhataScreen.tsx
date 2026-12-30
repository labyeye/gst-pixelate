import React, { useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { gstAPI, khataAPI } from '../api/client';
import ScreenLayout from '../components/common/ScreenLayout';
import { BookOpen } from 'lucide-react-native';
import { C, S } from '../theme';

export default function BillsKhataScreen() {
  const [tab, setTab] = useState<'BILLS' | 'KHATA'>('BILLS');
  const [invoices, setInvoices] = useState<any[]>([]);
  const [khata, setKhata] = useState<{ totalReceivable: number; customers: any[] }>({
    totalReceivable: 0,
    customers: [],
  });
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const [invRes, kRes] = await Promise.all([gstAPI.invoices(25), khataAPI.summary()]);
      setInvoices(invRes.invoices || invRes || []);
      setKhata(kRes);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const settle = (c: any) => {
    Alert.alert(
      `Settle ${c.name}`,
      `Mark ₹${c.khataBalance} received via UPI?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Paid',
          onPress: async () => {
            await khataAPI.recordPayment(c._id, c.khataBalance, 'UPI');
            load();
          },
        },
      ],
    );
  };

  return (
    <ScreenLayout title="Bills & Khata" icon={BookOpen}>
      <ScrollView
        style={S.screen}
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        <View style={styles.segRow}>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'BILLS' && styles.segActive]}
            onPress={() => setTab('BILLS')}
          >
            <Text style={[styles.segText, tab === 'BILLS' && { color: C.white }]}>
              Recent Bills
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'KHATA' && styles.segActive]}
            onPress={() => setTab('KHATA')}
          >
            <Text style={[styles.segText, tab === 'KHATA' && { color: C.white }]}>
              Khata (₹{khata.totalReceivable})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'BILLS'
          ? invoices.map((inv) => (
              <View key={inv._id} style={S.card}>
                <View style={S.rowBetween}>
                  <Text style={S.h3}>{inv.invoiceNumber}</Text>
                  <Text style={[S.h3, { color: C.primaryDark }]}>₹{inv.totalAmount}</Text>
                </View>
                <Text style={S.small}>
                  {inv.invoiceType?.replace(/_/g, ' ')} • {inv.customerId?.name || inv.customerName || 'Walk-in'} • {inv.status}
                </Text>
              </View>
            ))
          : khata.customers.map((c) => (
              <View key={c._id} style={[S.card, S.rowBetween]}>
                <View>
                  <Text style={S.h3}>{c.name}</Text>
                  <Text style={S.small}>{c.mobile || 'No mobile'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Text style={[S.h3, { color: C.danger }]}>₹{c.khataBalance}</Text>
                  <TouchableOpacity style={styles.settleBtn} onPress={() => settle(c)}>
                    <Text style={styles.settleText}>Settle</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  segRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  segBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: C.white,
  },
  segActive: { backgroundColor: C.primaryDark },
  segText: { fontSize: 13, fontWeight: '400', color: C.black },
  settleBtn: {
    backgroundColor: C.success,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  settleText: { fontSize: 11, fontWeight: '400', color: C.black },
});
