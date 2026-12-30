import React, { useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { purchaseAPI } from '../api/client';
import ScreenLayout from '../components/common/ScreenLayout';
import { C, S } from '../theme';

export default function PurchaseScreen({ navigation }: any) {
  const [tab, setTab] = useState<'PO' | 'BILLS' | 'VENDORS'>('PO');
  const [orders, setOrders] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [vendorName, setVendorName] = useState('');
  const [vendorMobile, setVendorMobile] = useState('');
  const [poItem, setPoItem] = useState('');
  const [poQty, setPoQty] = useState('1');
  const [poRate, setPoRate] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');

  const load = async () => {
    setRefreshing(true);
    try {
      const [oRes, bRes, vRes] = await Promise.all([
        purchaseAPI.orders(),
        purchaseAPI.bills(),
        purchaseAPI.vendors(),
      ]);
      const vList = vRes.vendors || vRes || [];
      setOrders(oRes.orders || oRes || []);
      setBills(bRes.bills || bRes || []);
      setVendors(vList);
      if (!selectedVendorId && vList.length > 0) setSelectedVendorId(vList[0]._id);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createVendor = async () => {
    if (!vendorName.trim()) return;
    await purchaseAPI.createVendor({
      name: vendorName.trim(),
      mobile: vendorMobile.trim(),
    });
    setVendorName('');
    setVendorMobile('');
    load();
  };

  const createPO = async () => {
    if (!selectedVendorId || !poItem.trim() || !poRate) {
      Alert.alert('Validation', 'Add a vendor first, then enter item & rate');
      return;
    }
    await purchaseAPI.createOrder({
      vendorId: selectedVendorId,
      orderDate: new Date().toISOString(),
      lineItems: [
        {
          description: poItem.trim(),
          quantity: Number(poQty) || 1,
          rate: Number(poRate) || 0,
          gstRate: 0,
        },
      ],
    });
    setPoItem('');
    setPoRate('');
    load();
  };

  const receivePO = async (id: string) => {
    try {
      await purchaseAPI.receiveOrder(id);
      Alert.alert('Received', 'Purchase Order marked received & stock updated');
      load();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not receive PO');
    }
  };

  return (
    <ScreenLayout title="Purchase Orders & Bills" onBack={() => navigation.goBack()}>
      <ScrollView
        style={S.screen}
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        <View style={styles.segRow}>
          {(['PO', 'BILLS', 'VENDORS'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[styles.segBtn, tab === t && styles.segActive]}
            >
              <Text style={[styles.segText, tab === t && { color: C.white }]}>
                {t === 'PO' ? 'Orders' : t === 'BILLS' ? 'Bills' : 'Vendors'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'PO' && (
          <>
            <View style={S.card}>
              <Text style={S.label}>Quick Purchase Order</Text>
              <TextInput
                style={[S.input, styles.gap]}
                value={poItem}
                onChangeText={setPoItem}
                placeholder="Item description (e.g. Tea Leaves 5kg)"
              />
              <View style={[styles.row2, styles.gap]}>
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={poQty}
                  onChangeText={setPoQty}
                  placeholder="Qty"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={poRate}
                  onChangeText={setPoRate}
                  placeholder="₹ Rate"
                  keyboardType="numeric"
                />
              </View>
              <TouchableOpacity style={S.btnPrimary} onPress={createPO}>
                <Text style={S.btnPrimaryText}>+ Create Purchase Order</Text>
              </TouchableOpacity>
            </View>

            {orders.map((o) => (
              <View key={o._id} style={S.card}>
                <View style={S.rowBetween}>
                  <Text style={S.h3}>{o.orderNumber}</Text>
                  <Text style={[S.h3, { color: C.primaryDark }]}>₹{o.totalAmount}</Text>
                </View>
                <Text style={S.small}>
                  {o.vendorId?.name || 'Vendor'} • {o.status}
                </Text>
                {o.status !== 'RECEIVED' && (
                  <TouchableOpacity
                    style={[S.btnSecondary, { marginTop: 10 }]}
                    onPress={() => receivePO(o._id)}
                  >
                    <Text style={S.btnSecondaryText}>✓ Mark Received</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </>
        )}

        {tab === 'BILLS' &&
          bills.map((b) => (
            <View key={b._id} style={S.card}>
              <View style={S.rowBetween}>
                <Text style={S.h3}>{b.billNumber}</Text>
                <Text style={[S.h3, { color: C.primaryDark }]}>₹{b.totalAmount}</Text>
              </View>
              <Text style={S.small}>
                {b.vendorId?.name || 'Vendor'} • {b.paymentStatus}
              </Text>
            </View>
          ))}

        {tab === 'VENDORS' && (
          <>
            <View style={S.card}>
              <Text style={S.label}>Add Vendor / Supplier</Text>
              <TextInput
                style={[S.input, styles.gap]}
                value={vendorName}
                onChangeText={setVendorName}
                placeholder="Vendor / Wholesaler Name"
              />
              <TextInput
                style={[S.input, styles.gap]}
                value={vendorMobile}
                onChangeText={setVendorMobile}
                placeholder="Mobile"
                keyboardType="phone-pad"
              />
              <TouchableOpacity style={S.btnPrimary} onPress={createVendor}>
                <Text style={S.btnPrimaryText}>+ Save Vendor</Text>
              </TouchableOpacity>
            </View>
            {vendors.map((v) => (
              <View key={v._id} style={S.card}>
                <Text style={S.h3}>{v.name}</Text>
                <Text style={S.small}>{v.mobile || v.gstin || 'Supplier'}</Text>
              </View>
            ))}
          </>
        )}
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
    paddingVertical: 9,
    alignItems: 'center',
    backgroundColor: C.white,
  },
  segActive: { backgroundColor: C.primaryDark },
  segText: { fontSize: 12, fontWeight: '400', color: C.black },
  gap: { marginBottom: 10 },
  row2: { flexDirection: 'row', gap: 10 },
});
