import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { posAPI } from '../api/client';
import ScreenLayout from '../components/common/ScreenLayout';
import { Zap } from 'lucide-react-native';
import { C, S } from '../theme';

interface Addon {
  name: string;
  price: number;
}
interface CartItem {
  productId?: string;
  description: string;
  quantity: number;
  rate: number;
  gstRate: number;
  modifiers: Addon[];
}

const ADDONS: Addon[] = [
  { name: 'Extra Ginger', price: 5 },
  { name: 'Kulhad', price: 5 },
  { name: 'Parcel', price: 10 },
];

export default function POSScreen() {
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customName, setCustomName] = useState('');
  const [customRate, setCustomRate] = useState('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [loading, setLoading] = useState(false);
  const [lastToken, setLastToken] = useState<{ num: string; token?: number; total: number } | null>(null);

  useEffect(() => {
    posAPI
      .quickItems()
      .then((r) => setProducts(r.products || []))
      .catch(() => {});
  }, []);

  const addItem = (p: any) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p._id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          productId: p._id,
          description: p.name,
          quantity: 1,
          rate: p.sellingPrice,
          gstRate: p.gstRate || 0,
          modifiers: [],
        },
      ];
    });
  };

  const addCustom = () => {
    const r = Number(customRate);
    if (!customName.trim() || !r) return;
    setCart((prev) => [
      ...prev,
      { description: customName.trim(), quantity: 1, rate: r, gstRate: 0, modifiers: [] },
    ]);
    setCustomName('');
    setCustomRate('');
  };

  const toggleAddon = (idx: number, addon: Addon) => {
    setCart((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const exists = item.modifiers.some((m) => m.name === addon.name);
        return {
          ...item,
          modifiers: exists
            ? item.modifiers.filter((m) => m.name !== addon.name)
            : [...item.modifiers, addon],
        };
      }),
    );
  };

  const total = cart.reduce((s, item) => {
    const mod = item.modifiers.reduce((m, a) => m + a.price, 0);
    return s + item.quantity * (item.rate + mod);
  }, 0);

  const checkout = async () => {
    if (!cart.length) return;
    setLoading(true);
    try {
      const res = await posAPI.checkout({
        items: cart,
        paymentMode,
        orderMode: 'COUNTER',
      });
      setLastToken({
        num: res.invoice.invoiceNumber,
        token: res.tokenNumber,
        total: res.invoice.totalAmount,
      });
      setCart([]);
    } catch (err: any) {
      Alert.alert('Checkout Failed', err.message || 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenLayout title="Fast POS Counter" icon={Zap}>
      <ScrollView style={S.screen} contentContainerStyle={styles.pad}>
        {/* 1-Tap Quick Amount Bar (Bina type kiye bill banao) */}
        <View style={[S.card, { backgroundColor: '#FEF3C7' }]}>
          <Text style={S.label}>1-Tap Quick Amount (No Typing Needed)</Text>
          <View style={styles.quickAmtRow}>
            {[10, 20, 50, 100, 200, 500].map((amt) => (
              <TouchableOpacity
                key={amt}
                style={styles.quickAmtBtn}
                onPress={() =>
                  setCart((prev) => [
                    ...prev,
                    {
                      description: `Counter ₹${amt}`,
                      quantity: 1,
                      rate: amt,
                      gstRate: 0,
                      modifiers: [],
                    },
                  ])
                }
              >
                <Text style={styles.quickAmtText}>+₹{amt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Quick custom item */}
        <View style={[S.card, styles.customRow]}>
          <TextInput
            style={[S.input, { flex: 1 }]}
            value={customName}
            onChangeText={setCustomName}
            placeholder="Item (e.g. Masala Chai)"
          />
          <TextInput
            style={[S.input, { width: 80 }]}
            value={customRate}
            onChangeText={setCustomRate}
            placeholder="₹"
            keyboardType="numeric"
          />
          <TouchableOpacity style={S.btnPrimary} onPress={addCustom}>
            <Text style={S.btnPrimaryText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {/* 1-Tap Item Grid */}
        <View style={styles.grid}>
          {products.map((p) => (
            <TouchableOpacity
              key={p._id}
              style={[S.card, styles.tile]}
              onPress={() => addItem(p)}
            >
              <Text style={S.h3} numberOfLines={2}>
                {p.name}
              </Text>
              <Text style={styles.price}>₹{p.sellingPrice}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Cart */}
        {cart.length > 0 && (
          <View style={S.card}>
            <Text style={[S.h3, { marginBottom: 8 }]}>Current Bill</Text>
            {cart.map((item, idx) => (
              <View key={idx} style={styles.cartItem}>
                <View style={S.rowBetween}>
                  <Text style={S.body}>
                    {item.description} x{item.quantity}
                  </Text>
                  <Text style={S.h3}>
                    ₹
                    {item.quantity *
                      (item.rate + item.modifiers.reduce((m, a) => m + a.price, 0))}
                  </Text>
                </View>
                <View style={styles.addonRow}>
                  {ADDONS.map((a) => {
                    const active = item.modifiers.some((m) => m.name === a.name);
                    return (
                      <TouchableOpacity
                        key={a.name}
                        onPress={() => toggleAddon(idx, a)}
                        style={[styles.addonChip, active && styles.addonActive]}
                      >
                        <Text style={[styles.addonText, active && { color: C.white }]}>
                          +{a.name} ₹{a.price}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            <View style={[S.rowBetween, { marginTop: 12, marginBottom: 10 }]}>
              <Text style={S.h2}>Total</Text>
              <Text style={[S.h1, { color: C.primaryDark }]}>₹{total}</Text>
            </View>

            <View style={styles.payRow}>
              {(['CASH', 'UPI', 'CARD'] as const).map((pm) => (
                <TouchableOpacity
                  key={pm}
                  onPress={() => setPaymentMode(pm)}
                  style={[styles.payChip, paymentMode === pm && styles.payActive]}
                >
                  <Text style={[styles.payText, paymentMode === pm && { color: C.white }]}>
                    {pm}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={S.btnOrange} onPress={checkout} disabled={loading}>
              {loading ? (
                <ActivityIndicator color={C.white} />
              ) : (
                <Text style={S.btnPrimaryText}>Complete {paymentMode} Bill →</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {lastToken && (
          <View style={[S.card, { backgroundColor: '#ECFDF5', borderColor: '#059669' }]}>
            <Text style={[S.h3, { color: '#065F46' }]}>
              ✓ {lastToken.num} {lastToken.token ? `• Token #${lastToken.token}` : ''}
            </Text>
            <Text style={S.body}>Paid ₹{lastToken.total}</Text>
          </View>
        )}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  quickAmtRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickAmtBtn: {
    backgroundColor: C.white,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickAmtText: { fontSize: 14, fontWeight: '400', color: C.primaryDark },
  customRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48.5%', minHeight: 82, justifyContent: 'space-between' },
  price: { fontSize: 16, fontWeight: '400', color: C.primaryDark, marginTop: 8 },
  cartItem: { borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingVertical: 8 },
  addonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  addonChip: {
    borderWidth: 1,
    borderColor: C.black,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#F9FAFB',
  },
  addonActive: { backgroundColor: C.secondary, borderColor: C.secondary },
  addonText: { fontSize: 11, fontWeight: '400', color: C.black },
  payRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  payChip: {
    flex: 1,
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: C.white,
  },
  payActive: { backgroundColor: C.primaryDark },
  payText: { fontSize: 12, fontWeight: '400', color: C.black },
});
