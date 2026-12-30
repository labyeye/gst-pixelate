import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  IndianRupee,
  Wallet,
  QrCode,
  BookOpen,
  Receipt,
  Clock,
  FileText,
  Zap,
  Package,
  ShoppingCart,
  Banknote,
  Store,
  LucideIcon,
} from 'lucide-react-native';
import { gstAPI } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { C, FONT } from '../theme';
import AppHeader from '../components/common/AppHeader';
import DashStatCard, { dashStatRow } from '../components/common/DashStatCard';
import FadeInUp from '../components/motion/FadeInUp';
import AnimatedValue from '../components/motion/AnimatedValue';

type OverviewTab = {
  key: string;
  label: string;
  title: string;
  color: string;
  icon: LucideIcon;
  value: (d: any) => string;
  hint: (d: any) => string;
};

const fmt = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const NON_GST_TABS: OverviewTab[] = [
  {
    key: 'sales',
    label: 'Sales',
    title: "Today's sales",
    color: C.primary,
    icon: IndianRupee,
    value: d => fmt(d?.todayTotal),
    hint: d => `${d?.todayBills || 0} bills today`,
  },
  {
    key: 'cash',
    label: 'Cash',
    title: 'Cash drawer',
    color: C.success,
    icon: Wallet,
    value: d => fmt(d?.todayCash),
    hint: () => 'collected in cash',
  },
  {
    key: 'upi',
    label: 'UPI / QR',
    title: 'Digital payments',
    color: '#7C3AED',
    icon: QrCode,
    value: d => fmt(d?.todayUpi),
    hint: () => 'received on UPI',
  },
  {
    key: 'khata',
    label: 'Khata',
    title: 'Khata due (udhaar)',
    color: C.secondary,
    icon: BookOpen,
    value: d => fmt(d?.totalKhataReceivable),
    hint: () => 'to collect',
  },
];

const GST_TABS: OverviewTab[] = [
  {
    key: 'revenue',
    label: 'Revenue',
    title: 'Revenue this month',
    color: C.primary,
    icon: IndianRupee,
    value: d => fmt(d?.monthRevenue),
    hint: d => `GST ${fmt(d?.monthGST)}`,
  },
  {
    key: 'today',
    label: 'Today',
    title: 'Today cash + UPI',
    color: C.success,
    icon: Wallet,
    value: d => fmt((d?.todayCash || 0) + (d?.todayUpi || 0)),
    hint: d => `${d?.todayBills || 0} bills today`,
  },
  {
    key: 'receivables',
    label: 'Receivables',
    title: 'Pending receivables',
    color: C.secondary,
    icon: Clock,
    value: d => fmt(d?.pendingReceivables),
    hint: () => 'to collect',
  },
  {
    key: 'returns',
    label: 'Returns',
    title: 'GST returns filed',
    color: '#7C3AED',
    icon: FileText,
    value: d => String(d?.returnsFiled || 0),
    hint: d => `${d?.returnsPending || 0} pending`,
  },
];

export default function DashboardScreen({ navigation }: any) {
  const { user, tenant } = useAuth();
  const [data, setData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tabKey, setTabKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await gstAPI.dashboard();
      setData(res);
    } catch {
      // ignore offline/init
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isGst = data
    ? data.isGstEnabled !== false
    : !!tenant?.gstType && tenant.gstType !== 'NON_GST';
  const tabs = isGst ? GST_TABS : NON_GST_TABS;
  const active = tabs.find(t => t.key === tabKey) || tabs[0];
  const ActiveIcon = active.icon;

  const stats = isGst
    ? [
        { label: 'Bills', value: data?.todayBills || 0, icon: Receipt, color: C.primary },
        { label: 'Cash', value: fmt(data?.todayCash), icon: Banknote, color: C.success },
        { label: 'UPI', value: fmt(data?.todayUpi), icon: QrCode, color: '#7C3AED' },
        { label: 'GST', value: fmt(data?.monthGST), icon: FileText, color: C.secondary },
      ]
    : [
        { label: 'Bills', value: data?.todayBills || 0, icon: Receipt, color: C.primary },
        { label: 'Cash', value: fmt(data?.todayCash), icon: Banknote, color: C.success },
        { label: 'UPI', value: fmt(data?.todayUpi), icon: QrCode, color: '#7C3AED' },
        { label: 'Khata', value: fmt(data?.totalKhataReceivable), icon: BookOpen, color: C.secondary },
      ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <AppHeader
        name={user?.name}
        title="Dashboard"
        onMenu={() => navigation.navigate('More')}
        onSearch={() => navigation.navigate('Stock')}
        onAvatar={() => navigation.navigate('More')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={C.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Business chip */}
        <View style={styles.bizRow}>
          <Store size={14} color={C.primary} />
          <Text style={styles.bizText} numberOfLines={1}>
            {tenant?.companyName || 'NestGST'}
          </Text>
          <View style={styles.modePill}>
            <Text style={styles.modeText}>
              {(tenant?.gstType || 'NON_GST').replace(/_/g, ' ')}
            </Text>
          </View>
        </View>

        {/* Overview: single card with tabs (NestHR "today" card) */}
        <Text style={styles.sectionLabel}>Overview</Text>
        <FadeInUp delay={0} style={styles.todayTabsCard}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.todayTabs}
          >
            {tabs.map(t => {
              const on = active.key === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  activeOpacity={0.8}
                  onPress={() => setTabKey(t.key)}
                  style={[
                    styles.todayTab,
                    on && { backgroundColor: t.color, borderColor: C.black },
                  ]}
                >
                  <Text style={[styles.todayTabText, on && { color: C.white }]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <View style={styles.todayBody}>
            <View
              style={[
                styles.statIconWrap,
                styles.todayIcon,
                { backgroundColor: active.color + '1A', borderColor: active.color },
              ]}
            >
              <ActiveIcon size={20} color={active.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.todayLabel}>{active.title}</Text>
              <View style={styles.todayNumRow}>
                <AnimatedValue
                  key={active.key}
                  style={[styles.todayNum, { color: active.color }]}
                  value={active.value(data)}
                  fit
                />
              </View>
              <Text style={styles.todayOf}>{active.hint(data)}</Text>
            </View>
          </View>
        </FadeInUp>

        {/* Today stat row */}
        <Text style={styles.sectionLabel}>Today</Text>
        <View style={dashStatRow}>
          {stats.map((s, i) => (
            <DashStatCard
              key={s.label}
              index={i}
              label={s.label}
              value={s.value}
              icon={s.icon}
              color={s.color}
            />
          ))}
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <FadeInUp delay={280}>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: C.secondary }]}
              onPress={() => navigation.navigate('POS')}
              activeOpacity={0.85}
            >
              <Zap size={16} color={C.white} />
              <Text style={styles.quickActionText}>New Bill</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: C.primary }]}
              onPress={() => navigation.navigate('Stock')}
              activeOpacity={0.85}
            >
              <Package size={16} color={C.white} />
              <Text style={styles.quickActionText}>Stock</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.quickActions, { marginTop: 10 }]}>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: '#0284C7' }]}
              onPress={() => navigation.navigate('More', { screen: 'Purchase' })}
              activeOpacity={0.85}
            >
              <ShoppingCart size={16} color={C.white} />
              <Text style={styles.quickActionText}>Purchase</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: C.success }]}
              onPress={() => navigation.navigate('More', { screen: 'Expenses' })}
              activeOpacity={0.85}
            >
              <Banknote size={16} color={C.white} />
              <Text style={styles.quickActionText}>Expenses</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.quickActions, { marginTop: 10 }]}>
            <TouchableOpacity
              style={[styles.quickActionBtn, { backgroundColor: '#7C3AED' }]}
              onPress={() => navigation.navigate('Khata')}
              activeOpacity={0.85}
            >
              <BookOpen size={16} color={C.white} />
              <Text style={styles.quickActionText}>Bills & Khata</Text>
            </TouchableOpacity>
          </View>
        </FadeInUp>
      </ScrollView>
    </SafeAreaView>
  );
}

const box = {
  borderWidth: 2,
  borderRadius: 8,
  borderRightWidth: 5,
  borderBottomWidth: 5,
  borderRightColor: '#0A0A0A',
  borderBottomColor: '#0A0A0A',
  borderColor: C.black,
} as const;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: {
    padding: 16,
    paddingBottom: 60,
    width: '100%',
    maxWidth: 1040,
    alignSelf: 'center',
  },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bizText: { fontSize: 13, color: C.black, flexShrink: 1 },
  modePill: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 4,
    backgroundColor: '#FFDE00',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  modeText: { fontSize: 10, color: C.black },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '400',
    color: C.textMuted,
    marginBottom: 10,
    marginTop: 14,
    letterSpacing: 0.5,
  },
  todayTabsCard: {
    ...box,
    backgroundColor: C.white,
    padding: 12,
    gap: 14,
    marginBottom: 4,
  },
  todayTabs: { gap: 6 },
  todayTab: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: C.white,
  },
  todayTabText: { fontFamily: FONT.bold, fontSize: 12, color: C.black },
  todayBody: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  statIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 50,
  },
  todayIcon: { width: 44, height: 44 },
  todayLabel: { fontSize: 10, color: C.textMuted, letterSpacing: 0.6 },
  todayNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  todayNum: { fontSize: 34, fontWeight: '400', lineHeight: 40 },
  todayOf: { fontSize: 12, color: C.textMuted },
  quickActions: { flexDirection: 'row', gap: 10 },
  quickActionBtn: {
    ...box,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  quickActionText: { color: C.white, fontSize: 13, fontWeight: '400' },
});
