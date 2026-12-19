import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { gstAPI } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { C, S } from '../theme';

interface Props {
  onNavigateTab: (tab: 'POS' | 'STOCK' | 'BILLS' | 'MORE') => void;
}

export default function DashboardScreen({ onNavigateTab }: Props) {
  const { user, tenant } = useAuth();
  const [data, setData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (user?.name || 'Owner').split(' ')[0].toUpperCase();

  const fade = useRef(new Animated.Value(0)).current;

  const load = async () => {
    setRefreshing(true);
    try {
      const res = await gstAPI.dashboard();
      setData(res);
    } catch {
      // ignore offline/init
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    Animated.timing(fade, {
      toValue: 1,
      duration: 380,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  const isGst = data?.isGstEnabled !== false;
  const fmt = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <ScrollView
      style={S.screen}
      contentContainerStyle={styles.pad}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Animated.View style={{ opacity: fade }}>
        {/* Greeting Header matching NestHR */}
        <View style={styles.greetingBox}>
          <Text style={styles.greetingTitle}>
            {greeting}, {firstName} 👋
          </Text>
          <Text style={S.small}>
            {tenant?.companyName || 'NestGST'} • {tenant?.gstType || 'NON_GST'}
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[S.btnOrange, styles.actionBtn]}
            onPress={() => onNavigateTab('POS')}
          >
            <Text style={S.btnPrimaryText}>⚡ Fast POS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[S.btnSecondary, styles.actionBtn]}
            onPress={() => onNavigateTab('STOCK')}
          >
            <Text style={S.btnSecondaryText}>📦 Stock</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[S.btnSecondary, styles.actionBtn]}
            onPress={() => onNavigateTab('MORE')}
          >
            <Text style={S.btnSecondaryText}>🛒 PO / Exp</Text>
          </TouchableOpacity>
        </View>

        {/* Mode-aware KPI Grid (NestHR blue/orange horizontal cards) */}
        <View style={styles.grid}>
          {isGst ? (
            <>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.primary }]}>
                  <Text style={styles.kpiBadgeText}>₹</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.monthRevenue)}</Text>
                  <Text style={S.label}>Month Revenue</Text>
                  <Text style={S.small}>GST: {fmt(data?.monthGST)}</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.secondary }]}>
                  <Text style={styles.kpiBadgeText}>⚡</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>
                    {fmt((data?.todayCash || 0) + (data?.todayUpi || 0))}
                  </Text>
                  <Text style={S.label}>Today Cash+UPI</Text>
                  <Text style={S.small}>{data?.todayBills || 0} bills</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.primary }]}>
                  <Text style={styles.kpiBadgeText}>⏳</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.pendingReceivables)}</Text>
                  <Text style={S.label}>Receivables</Text>
                  <Text style={S.small}>Pending</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.secondary }]}>
                  <Text style={styles.kpiBadgeText}>📄</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{data?.returnsFiled || 0} Filed</Text>
                  <Text style={S.label}>GST Returns</Text>
                  <Text style={S.small}>{data?.returnsPending || 0} pending</Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.primary }]}>
                  <Text style={styles.kpiBadgeText}>₹</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.todayTotal)}</Text>
                  <Text style={S.label}>Today Sales</Text>
                  <Text style={S.small}>{data?.todayBills || 0} bills</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.secondary }]}>
                  <Text style={styles.kpiBadgeText}>💵</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.todayCash)}</Text>
                  <Text style={S.label}>Cash Drawer</Text>
                  <Text style={S.small}>Today cash</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.primary }]}>
                  <Text style={styles.kpiBadgeText}>QR</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.todayUpi)}</Text>
                  <Text style={S.label}>UPI / QR</Text>
                  <Text style={S.small}>Today digital</Text>
                </View>
              </View>
              <View style={[S.card, styles.kpi]}>
                <View style={[styles.kpiBadge, { backgroundColor: C.secondary }]}>
                  <Text style={styles.kpiBadgeText}>📒</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kpiVal}>{fmt(data?.totalKhataReceivable)}</Text>
                  <Text style={S.label}>Khata Due</Text>
                  <Text style={S.small}>Udhaar</Text>
                </View>
              </View>
            </>
          )}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  greetingBox: {
    marginBottom: 14,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '400',
    color: C.black,
    marginBottom: 2,
  },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  actionBtn: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  kpi: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  kpiBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiBadgeText: { color: C.white, fontSize: 14, fontWeight: '400' },
  kpiVal: { fontSize: 17, fontWeight: '400', color: C.black, marginBottom: 2 },
});
