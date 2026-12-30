import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { inventoryAPI } from '../api/client';
import ScreenLayout from '../components/common/ScreenLayout';
import { Package, Plus } from 'lucide-react-native';
import { C, S } from '../theme';

export default function InventoryScreen() {
  const [products, setProducts] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [currentStock, setCurrentStock] = useState('');
  const [gstRate, setGstRate] = useState('0');

  const load = async () => {
    setRefreshing(true);
    try {
      const [pRes, sRes] = await Promise.all([
        inventoryAPI.products(search || undefined),
        inventoryAPI.summary().catch(() => null),
      ]);
      setProducts(pRes.products || pRes || []);
      setSummary(sRes);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const adjust = async (p: any, delta: number) => {
    try {
      await inventoryAPI.adjustStock(p._id, delta, 'Mobile quick adjust');
      load();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Stock update failed');
    }
  };

  const handleAdd = async () => {
    if (!name.trim() || !sellingPrice) {
      Alert.alert('Validation', 'Product name and selling price are required');
      return;
    }
    try {
      await inventoryAPI.createProduct({
        name: name.trim(),
        sku: sku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
        sellingPrice: Number(sellingPrice) || 0,
        purchasePrice: Number(purchasePrice) || 0,
        currentStock: Number(currentStock) || 0,
        gstRate: Number(gstRate) || 0,
        isQuickTap: true,
      });
      setModalOpen(false);
      setName('');
      setSku('');
      setSellingPrice('');
      setPurchasePrice('');
      setCurrentStock('');
      load();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add product');
    }
  };

  const visible = lowOnly
    ? products.filter((p) => (p.currentStock || 0) <= (p.minStock || 5))
    : products;

  return (
    <ScreenLayout title="Inventory & Stock" icon={Package}
      right={
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalOpen(true)}>
          <Plus size={14} color={C.white} />
          <Text style={S.btnPrimaryText}>Add Item</Text>
        </TouchableOpacity>
      }
    >
      <ScrollView
        style={S.screen}
        contentContainerStyle={styles.pad}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        {/* Summary Strip */}
        <View style={styles.summaryRow}>
          <View style={[S.card, styles.sumBox]}>
            <Text style={S.label}>Total SKUs</Text>
            <Text style={styles.sumVal}>{summary?.totalProducts ?? products.length}</Text>
          </View>
          <View style={[S.card, styles.sumBox]}>
            <Text style={S.label}>Low Stock</Text>
            <Text style={[styles.sumVal, { color: C.danger }]}>
              {summary?.lowStockCount ??
                products.filter((p) => (p.currentStock || 0) <= (p.minStock || 5)).length}
            </Text>
          </View>
        </View>

        {/* Search & Filter */}
        <View style={styles.filterRow}>
          <TextInput
            style={[S.input, { flex: 1 }]}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={load}
            placeholder="Search item or SKU..."
          />
          <TouchableOpacity
            style={[styles.filterBtn, lowOnly && styles.filterActive]}
            onPress={() => setLowOnly((v) => !v)}
          >
            <Text style={[styles.filterText, lowOnly && { color: C.white }]}>Low</Text>
          </TouchableOpacity>
        </View>

        {visible.map((p) => {
          const isLow = (p.currentStock || 0) <= (p.minStock || 5);
          return (
            <View key={p._id} style={S.card}>
              <View style={S.rowBetween}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={S.h3}>{p.name}</Text>
                  <Text style={S.small}>
                    SKU: {p.sku} • Sell ₹{p.sellingPrice} • Buy ₹{p.purchasePrice || 0}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={[
                      styles.stockBadge,
                      { color: isLow ? C.danger : C.primaryDark },
                    ]}
                  >
                    {p.currentStock ?? 0} {p.unit || 'NOS'}
                  </Text>
                </View>
              </View>
              <View style={styles.adjRow}>
                <TouchableOpacity
                  style={styles.adjBtn}
                  onPress={() => adjust(p, -1)}
                >
                  <Text style={styles.adjText}>-1</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.adjBtn}
                  onPress={() => adjust(p, 1)}
                >
                  <Text style={styles.adjText}>+1</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.adjBtn}
                  onPress={() => adjust(p, 10)}
                >
                  <Text style={styles.adjText}>+10</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <Modal visible={modalOpen} animationType="slide" transparent>
          <View style={styles.modalBackdrop}>
            <View style={[S.card, styles.modalCard]}>
              <Text style={[S.h2, { marginBottom: 12 }]}>Add Product</Text>
              <TextInput
                style={[S.input, styles.gap]}
                value={name}
                onChangeText={setName}
                placeholder="Product Name (e.g. Masala Chai)"
              />
              <TextInput
                style={[S.input, styles.gap]}
                value={sku}
                onChangeText={setSku}
                placeholder="SKU / Barcode (optional)"
              />
              <View style={[styles.row2, styles.gap]}>
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={sellingPrice}
                  onChangeText={setSellingPrice}
                  placeholder="Sell ₹"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={purchasePrice}
                  onChangeText={setPurchasePrice}
                  placeholder="Buy ₹"
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.row2, styles.gap]}>
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={currentStock}
                  onChangeText={setCurrentStock}
                  placeholder="Opening Stock"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  value={gstRate}
                  onChangeText={setGstRate}
                  placeholder="GST %"
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.row2}>
                <TouchableOpacity
                  style={[S.btnSecondary, { flex: 1 }]}
                  onPress={() => setModalOpen(false)}
                >
                  <Text style={S.btnSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[S.btnPrimary, { flex: 1 }]}
                  onPress={handleAdd}
                >
                  <Text style={S.btnPrimaryText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.primary,
    borderWidth: 2,
    borderRadius: 8,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: C.black,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pad: { padding: 16 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  sumBox: { flex: 1 },
  sumVal: { fontSize: 20, fontWeight: '400', color: C.primaryDark },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterBtn: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: C.white,
  },
  filterActive: { backgroundColor: C.danger },
  filterText: { fontSize: 12, fontWeight: '400', color: C.black },
  stockBadge: { fontSize: 16, fontWeight: '400' },
  adjRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  adjBtn: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#F3F4F6',
  },
  adjText: { fontSize: 12, fontWeight: '400', color: C.black },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { marginBottom: 0 },
  gap: { marginBottom: 10 },
  row2: { flexDirection: 'row', gap: 10 },
});
