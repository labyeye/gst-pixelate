import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Menu, Search, Bell, Hand } from 'lucide-react-native';
import { C } from '../../theme';
import { useResponsive } from '../../theme/responsive';

interface Props {
  name?: string;
  title: string;
  unread?: number;
  onMenu?: () => void;
  onSearch?: () => void;
  onBell?: () => void;
  onAvatar?: () => void;
}

/** Shared top bar (same as NestHR): menu · search · bell · avatar, then greeting + page title. */
export default function AppHeader({
  name,
  title,
  unread = 0,
  onMenu,
  onSearch,
  onBell,
  onAvatar,
}: Props) {
  const { isTablet, maxContentWidth } = useResponsive();
  const h = new Date().getHours();
  const greeting =
    h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  const first = (name || 'User').split(' ')[0];
  return (
    <View style={s.wrap}>
      <View
        style={[
          s.inner,
          isTablet && {
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
      >
        <View style={s.row}>
          <TouchableOpacity onPress={onMenu} hitSlop={10}>
            <Menu size={24} color={C.black} />
          </TouchableOpacity>
          <View style={s.right}>
            {onSearch && (
              <TouchableOpacity onPress={onSearch} hitSlop={10}>
                <Search size={24} color={C.black} />
              </TouchableOpacity>
            )}
            {onBell && (
              <TouchableOpacity onPress={onBell} hitSlop={10}>
                <Bell size={24} color={C.black} />
                {unread > 0 && <View style={s.dot} />}
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onAvatar} activeOpacity={0.8}>
              <View style={[s.avatar, s.avatarFb]}>
                <Text style={s.avatarText}>
                  {(name || 'U')[0].toUpperCase()}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
        <View style={s.greetRow}>
          <Text style={s.greet}>
            {greeting}, {first}
          </Text>
          <Hand size={14} color="#374151" />
        </View>
        <Text style={s.title}>{title}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 0,
    backgroundColor: C.white,
  },
  inner: { width: '100%' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  dot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 4,
    backgroundColor: '#2563eb',
    borderWidth: 1.5,
    borderColor: C.white,
  },
  avatar: { width: 38, height: 38, borderRadius: 19 },
  avatarFb: {
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: C.white, fontSize: 16, fontWeight: '400' },
  greetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 16,
  },
  greet: { fontSize: 13, color: '#374151', fontWeight: '400' },
  title: { fontSize: 28, fontWeight: '400', color: C.black, marginTop: 2 },
});
