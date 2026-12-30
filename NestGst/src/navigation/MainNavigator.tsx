import React from 'react';
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  LayoutChangeEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Home,
  Package,
  Zap,
  BookOpen,
  Grid,
  LucideIcon,
} from 'lucide-react-native';
import { C } from '../theme';
import TabBounce from '../components/motion/TabBounce';
import DashboardScreen from '../screens/DashboardScreen';
import POSScreen from '../screens/POSScreen';
import InventoryScreen from '../screens/InventoryScreen';
import BillsKhataScreen from '../screens/BillsKhataScreen';
import MoreScreen from '../screens/MoreScreen';
import PurchaseScreen from '../screens/PurchaseScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const MoreStack = createNativeStackNavigator();

function MoreNavigator() {
  return (
    <MoreStack.Navigator screenOptions={{ headerShown: false }}>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} />
      <MoreStack.Screen name="Purchase" component={PurchaseScreen} />
      <MoreStack.Screen name="Expenses" component={ExpensesScreen} />
      <MoreStack.Screen name="Settings" component={SettingsScreen} />
    </MoreStack.Navigator>
  );
}

const TAB_ICONS: Record<string, LucideIcon> = {
  Home: Home,
  Stock: Package,
  POS: Zap,
  Khata: BookOpen,
  More: Grid,
};

const BAR_ROW = 60;
const FAB = 64;
const NOTCH_W = 60;
const NOTCH_DEPTH = 40;

// Bottom bar with POS raised in the middle, sitting in a curved notch —
// same shape/behaviour as NestHR's tab bar (Attendance there, POS here).
function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = React.useState(0);
  const height = BAR_ROW + insets.bottom;
  const centerIndex = Math.floor(state.routes.length / 2);
  const hasCenter =
    state.routes.length === 5 && state.routes[centerIndex].name === 'POS';
  const cx = width / 2;
  const path = hasCenter
    ? `M-2,0 L${cx - NOTCH_W},0 C${cx - NOTCH_W + 22},0 ${
        cx - 36
      },${NOTCH_DEPTH} ${cx},${NOTCH_DEPTH} C${cx + 36},${NOTCH_DEPTH} ${
        cx + NOTCH_W - 22
      },0 ${cx + NOTCH_W},0 L${width + 2},0 L${width + 2},${height + 2} L-2,${
        height + 2
      } Z`
    : `M-2,0 L${width + 2},0 L${width + 2},${height + 2} L-2,${height + 2} Z`;

  return (
    <View
      style={[styles.barWrap, { height }]}
      onLayout={(e: LayoutChangeEvent) =>
        setWidth(Math.floor(e.nativeEvent.layout.width))
      }
    >
      {width > 0 && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Path
            d={path}
            fill={C.white}
            stroke={C.black}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      )}
      <View style={[styles.barRow, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const raised = hasCenter && index === centerIndex;
          const color = focused ? C.primary : '#6B7280';
          const Icon = TAB_ICONS[route.name] || Home;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (event.defaultPrevented) return;
            if (route.name === 'More') {
              // Always land on the More menu, not on a sub-screen left open.
              (navigation as any).navigate('More', { screen: 'MoreHome' });
            } else if (!focused) {
              navigation.navigate(route.name as never);
            }
          };
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              onPress={onPress}
              activeOpacity={0.8}
              style={styles.tabItem}
            >
              {raised ? (
                <>
                  <View
                    style={[
                      styles.fab,
                      focused && { backgroundColor: C.secondary },
                    ]}
                  >
                    <Icon size={28} color={C.white} />
                  </View>
                  <View style={styles.iconWrap} />
                </>
              ) : (
                <TabBounce focused={focused}>
                  <View style={styles.iconWrap}>
                    <Icon size={20} color={color} />
                  </View>
                </TabBounce>
              )}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.tabLabel,
                  raised && styles.tabLabelRaised,
                  { color },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function MainNavigator() {
  return (
    <Tab.Navigator
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Stock"
        component={InventoryScreen}
        options={{ tabBarLabel: 'Stock' }}
      />
      <Tab.Screen
        name="POS"
        component={POSScreen}
        options={{ tabBarLabel: 'POS' }}
      />
      <Tab.Screen
        name="Khata"
        component={BillsKhataScreen}
        options={{ tabBarLabel: 'Khata' }}
      />
      <Tab.Screen
        name="More"
        component={MoreNavigator}
        options={{ tabBarLabel: 'More' }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barWrap: { backgroundColor: 'transparent' },
  barRow: { flexDirection: 'row', flex: 1, paddingTop: 4 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    top: -(FAB / 2) - 2,
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    borderWidth: 2,
    borderColor: C.black,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: { fontSize: 11, fontWeight: '400', maxWidth: '100%' },
  tabLabelRaised: { marginTop: 4 },
  iconWrap: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
