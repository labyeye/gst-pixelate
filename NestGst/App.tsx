import React, { useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import AnimatedSplashScreen from './src/screens/AnimatedSplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import POSScreen from './src/screens/POSScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import BillsKhataScreen from './src/screens/BillsKhataScreen';
import MoreScreen from './src/screens/MoreScreen';
import { C, FONT } from './src/theme';

// App-wide default so any Text/TextInput renders in DM Sans like NestHR
(Text as any).defaultProps = (Text as any).defaultProps || {};
(Text as any).defaultProps.style = [
  { fontFamily: FONT.regular },
  (Text as any).defaultProps.style,
];
(TextInput as any).defaultProps = (TextInput as any).defaultProps || {};
(TextInput as any).defaultProps.style = [
  { fontFamily: FONT.regular },
  (TextInput as any).defaultProps.style,
];

type Tab = 'HOME' | 'POS' | 'STOCK' | 'BILLS' | 'MORE';

function MainApp() {
  const { isAuthenticated } = useAuth();
  const [authScreen, setAuthScreen] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [tab, setTab] = useState<Tab>('HOME');
  const insets = useSafeAreaInsets();

  if (!isAuthenticated) {
    return authScreen === 'LOGIN' ? (
      <LoginScreen onGoRegister={() => setAuthScreen('REGISTER')} />
    ) : (
      <RegisterScreen onGoLogin={() => setAuthScreen('LOGIN')} />
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        {tab === 'HOME' && <DashboardScreen onNavigateTab={setTab} />}
        {tab === 'POS' && <POSScreen />}
        {tab === 'STOCK' && <InventoryScreen />}
        {tab === 'BILLS' && <BillsKhataScreen />}
        {tab === 'MORE' && <MoreScreen />}
      </View>

      {/* Neo-Brutalist Bottom Tab Bar */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {(
          [
            ['HOME', 'Home'],
            ['POS', 'POS'],
            ['STOCK', 'Stock'],
            ['BILLS', 'Khata'],
            ['MORE', 'More'],
          ] as const
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  if (!splashDone) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <AnimatedSplashScreen onDone={() => setSplashDone(true)} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderTopWidth: 2,
    borderTopColor: C.black,
    paddingTop: 8,
    paddingHorizontal: 8,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tabBtnActive: {
    backgroundColor: C.primaryDark,
    borderColor: C.black,
  },
  tabText: { fontSize: 12, fontWeight: '700', color: C.black },
  tabTextActive: { color: C.white },
});
