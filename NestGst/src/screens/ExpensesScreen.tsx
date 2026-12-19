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
import { expensesAPI } from '../api/client';
import { C, S } from '../theme';

const CATEGORIES = ['Raw Material', 'Milk / Tea', 'Rent', 'Utilities', 'Wages', 'Misc'];

export default function ExpensesScreen({ onBack }: { onBack?: () => void }) {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState('Raw Material');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK'>('CASH');
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const res = await expensesAPI.list();
      setExpenses(res.expenses || []);
      setTotal(res.total || 0);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addExpense = async () => {
    if (!description.trim() || !amount) {
      Alert.alert('Validation', 'Description and amount are required');
      return;
    }
    await expensesAPI.create({
      category,
      description: description.trim(),
      amount: Number(amount) || 0,
      paymentMode,
    });
    setDescription('');
    setAmount('');
    load();
  };

  return (
    <ScrollView
      style={S.screen}
      contentContainerStyle={styles.pad}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={[S.rowBetween, { marginBottom: 12 }]}>
        <Text style={S.h2}>💸 Daily Expenses</Text>
        {onBack && (
          <TouchableOpacity style={S.btnSecondary} onPress={onBack}>
            <Text style={S.btnSecondaryText}>← Back</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={[S.card, { backgroundColor: '#FEF3C7' }]}>
        <Text style={S.label}>Total Recorded Expenses</Text>
        <Text style={[S.h1, { color: C.black }]}>₹{total.toLocaleString('en-IN')}</Text>
      </View>

      <View style={S.card}>
        <Text style={S.label}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setCategory(c)}
              style={[styles.chip, category === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === c && { color: C.white }]}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={[S.input, styles.gap]}
          value={description}
          onChangeText={setDescription}
          placeholder="e.g. 10L Milk + Sugar"
        />

        <View style={[styles.row2, styles.gap]}>
          <TextInput
            style={[S.input, { flex: 1 }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="₹ Amount"
            keyboardType="numeric"
          />
          {(['CASH', 'UPI', 'BANK'] as const).map((pm) => (
            <TouchableOpacity
              key={pm}
              onPress={() => setPaymentMode(pm)}
              style={[styles.pmBtn, paymentMode === pm && styles.chipActive]}
            >
              <Text style={[styles.chipText, paymentMode === pm && { color: C.white }]}>
                {pm}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={S.btnPrimary} onPress={addExpense}>
          <Text style={S.btnPrimaryText}>+ Add Expense</Text>
        </TouchableOpacity>
      </View>

      {expenses.map((e) => (
        <View key={e._id} style={[S.card, S.rowBetween]}>
          <View style={{ flex: 1 }}>
            <Text style={S.h3}>{e.description}</Text>
            <Text style={S.small}>
              {e.category} • {e.paymentMode}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Text style={[S.h3, { color: C.danger }]}>₹{e.amount}</Text>
            <TouchableOpacity
              onPress={() => expensesAPI.remove(e._id).then(load)}
            >
              <Text style={{ fontSize: 11, fontWeight: '400', color: C.danger }}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  chip: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: C.white,
  },
  chipActive: { backgroundColor: C.primaryDark },
  chipText: { fontSize: 11, fontWeight: '400', color: C.black },
  pmBtn: {
    borderWidth: 2,
    borderColor: C.black,
    borderRadius: 8,
    paddingHorizontal: 10,
    justifyContent: 'center',
    backgroundColor: C.white,
  },
  gap: { marginBottom: 10 },
  row2: { flexDirection: 'row', gap: 8 },
});
