import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { C } from '../../theme';
import { useResponsive } from '../../theme/responsive';

interface Props {
  children: React.ReactNode;
  title: string;
  /** Lucide icon shown before the title (tab screens). */
  icon?: React.ComponentType<{ size?: number; color?: string }>;
  /** Shows a back arrow before the title (stack screens). */
  onBack?: () => void;
  right?: React.ReactNode;
  loading?: boolean;
}

/** NestHR page shell: white header with a 2px black bottom rule, then the body. */
export default function ScreenLayout({
  children,
  title,
  icon: Icon,
  onBack,
  right,
  loading,
}: Props) {
  const { isTablet, maxContentWidth } = useResponsive();
  const wide = isTablet
    ? ({ maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' } as const)
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={[styles.headerInner, wide]}>
          <View style={styles.left}>
            {onBack ? (
              <TouchableOpacity
                onPress={onBack}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Back"
              >
                <ArrowLeft size={22} color={C.black} />
              </TouchableOpacity>
            ) : Icon ? (
              <Icon size={20} color={C.primary} />
            ) : null}
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          </View>
          {right && <View>{right}</View>}
        </View>
      </View>
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <View style={[styles.body, wide]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: C.white,
    borderBottomWidth: 2,
    borderBottomColor: C.black,
  },
  headerInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  title: { fontSize: 20, fontWeight: '400', color: C.black, flexShrink: 1 },
  body: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
