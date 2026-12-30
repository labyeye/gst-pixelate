import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  LayoutGrid,
  Search,
  X,
  ShoppingCart,
  Banknote,
  Settings,
  Zap,
  Package,
  BookOpen,
  LogOut as LogOutIcon,
  ChevronRight,
  Crown,
  Store,
  LucideIcon,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { C, useResponsive } from '../theme';
import HeaderIconBtn from '../components/common/HeaderIconBtn';
import SlideInCard from '../components/motion/SlideInCard';

type Item = {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Tab to switch to; otherwise `key` is a screen in the More stack. */
  tab?: string;
};

const GROUPS: { title: string; color: string; items: Item[] }[] = [
  {
    title: 'Sales & Billing',
    color: C.primary,
    items: [
      { key: 'POS', label: 'Fast POS Counter', icon: Zap, tab: 'POS' },
      { key: 'Khata', label: 'Bills & Khata', icon: BookOpen, tab: 'Khata' },
    ],
  },
  {
    title: 'Stock & Purchase',
    color: '#22c55e',
    items: [
      { key: 'Stock', label: 'Inventory & Stock', icon: Package, tab: 'Stock' },
      { key: 'Purchase', label: 'Purchase Orders & Bills', icon: ShoppingCart },
      { key: 'Expenses', label: 'Daily Expenses', icon: Banknote },
    ],
  },
  {
    title: 'Account',
    color: '#FF751F',
    items: [
      { key: 'Settings', label: 'Billing Mode, Plan & UPI QR', icon: Settings },
    ],
  },
];

export default function MoreScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { isTablet, maxContentWidth } = useResponsive();
  const { user, tenant, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const wide = isTablet
    ? ({ maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' } as const)
    : null;

  const q = query.trim().toLowerCase();
  const sections = GROUPS.map(g => ({
    ...g,
    items: g.items.filter(i => !q || i.label.toLowerCase().includes(q)),
  })).filter(g => g.items.length > 0);

  const open = (item: Item) => {
    if (item.tab) navigation.getParent()?.navigate(item.tab);
    else navigation.navigate(item.key);
  };

  const handleLogout = () =>
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => logout() },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.header, wide]}>
        <View style={styles.headerLeft}>
          <LayoutGrid size={20} color={C.primary} />
          <Text style={styles.headerTitle}>More</Text>
        </View>
        <HeaderIconBtn
          label="Search"
          icon={<Search size={22} color={C.black} />}
          dot={!!query}
          onPress={() => setSearchOpen(v => !v)}
        />
      </View>

      {searchOpen && (
        <View style={[styles.searchWrap, wide]}>
          <View style={styles.searchRow}>
            <Search size={16} color={C.textLight} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search features…"
              placeholderTextColor={C.textLight}
              autoFocus
            />
            {!!query && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                <X size={16} color={C.textLight} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 60 },
          wide,
        ]}
      >
        {/* Profile hero */}
        <SlideInCard index={0}>
          <View style={styles.hero}>
            <View style={styles.heroRow}>
              <View>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>
                    {(user?.name || 'U')[0].toUpperCase()}
                  </Text>
                </View>
                <View style={styles.premiumAvatarBadge}>
                  <Crown size={12} color="#000" fill="#ffffff" />
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user?.name || 'User'}
                </Text>
                {!!user?.email && (
                  <Text style={styles.profileEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                )}
                <View style={styles.pillRow}>
                  <View style={styles.rolePill}>
                    <Text style={styles.roleText}>
                      {(user?.role || 'owner').replace(/_/g, ' ').toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.rolePill, styles.modePill]}>
                    <Text style={styles.roleText}>
                      {(tenant?.gstType || 'NON_GST').replace(/_/g, ' ')}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: '#fef2f2' }]}
                onPress={handleLogout}
                activeOpacity={0.8}
                accessibilityLabel="Logout"
              >
                <LogOutIcon size={18} color={C.danger} />
              </TouchableOpacity>
            </View>
            {!!tenant?.companyName && (
              <View style={styles.bizRow}>
                <Store size={14} color={C.primary} />
                <Text style={styles.bizText} numberOfLines={1}>
                  {tenant.companyName}
                  {tenant.gstin ? ` · ${tenant.gstin}` : ''}
                </Text>
              </View>
            )}
          </View>
        </SlideInCard>

        {/* Grouped list sections (same design as NestHR) */}
        {sections.map((g, gi) => (
          <SlideInCard key={g.title} index={gi + 1}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionBar, { backgroundColor: g.color }]} />
              <Text style={styles.sectionTitle}>{g.title}</Text>
              <View style={styles.sectionLine} />
              <Text style={styles.sectionCount}>{g.items.length}</Text>
            </View>
            <View style={styles.listCard}>
              {g.items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.label}
                    style={[
                      styles.listRow,
                      idx < g.items.length - 1 && styles.listRowDivider,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => open(item)}
                  >
                    <View style={styles.listIcon}>
                      <Icon size={22} color={g.color} />
                    </View>
                    <Text style={styles.listLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                    <ChevronRight size={18} color="#6B7280" />
                  </TouchableOpacity>
                );
              })}
            </View>
          </SlideInCard>
        ))}

        {sections.length === 0 && (
          <View style={styles.empty}>
            <Search size={36} color="#cbd5e1" />
            <Text style={styles.emptyText}>No features match "{query}"</Text>
          </View>
        )}

        <Text style={styles.versionText}>NestGST v0.0.1</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const box = {
  borderWidth: 2,
  borderRadius: 8,
  borderRightWidth: 4,
  borderBottomWidth: 4,
  borderRightColor: '#0A0A0A',
  borderBottomColor: '#0A0A0A',
  borderColor: C.black,
} as const;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: C.white,
    borderBottomWidth: 2,
    borderBottomColor: C.black,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '400', color: C.black },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12 },
  searchRow: {
    ...box,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: C.white,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: C.black,
  },
  scroll: { padding: 16, gap: 22 },

  hero: { ...box, backgroundColor: C.white, padding: 14, gap: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  userAvatar: {
    width: 56,
    height: 56,
    backgroundColor: C.primary,
    borderWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderRightColor: '#0A0A0A',
    borderBottomColor: '#0A0A0A',
    borderRadius: 50,
    borderColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: C.white, fontSize: 22, fontWeight: '400' },
  premiumAvatarBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFDE00',
    borderWidth: 2,
    borderColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: { fontSize: 16, fontWeight: '400', color: C.black },
  profileEmail: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '400',
    marginTop: 2,
  },
  pillRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  rolePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFDE00',
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  modePill: { backgroundColor: C.tint },
  roleText: { fontSize: 10, fontWeight: '400', color: C.black },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
  },
  bizRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 10,
  },
  bizText: { fontSize: 12, color: C.black, flexShrink: 1 },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionBar: { width: 4, height: 16, borderRadius: 2 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.black,
    letterSpacing: 0.3,
  },
  sectionLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  sectionCount: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  listCard: { ...box, backgroundColor: C.white, overflow: 'hidden' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  listRowDivider: { borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  listIcon: { width: 28, alignItems: 'center', justifyContent: 'center' },
  listLabel: { flex: 1, fontSize: 15, fontWeight: '500', color: C.black },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 14, fontWeight: '400', color: '#6B7280' },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: C.textLight,
    fontWeight: '400',
  },
});
