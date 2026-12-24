import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import CartLineCard from '../../components/cart/CartLineCard';
import { cartCount, cartSubtotalCents, clearCart, removeLine, setQuantity } from '../../slices/cartSlice';
import { useAppDispatch, useAppSelector } from '../../hooks/storeHooks';
import { apiRequest } from '../../utils/apiRequest';
import { formatRand } from '../../utils/money';
import { colors, layout, space, type } from '../../theme/tokens';
import type { Restaurant } from '../../types/api';

export default function CartScreen() {
  const dispatch = useAppDispatch();
  const lines = useAppSelector((state) => state.cart.lines);
  const user = useAppSelector((state) => state.auth.user);
  const [deliveryFeeCents, setDeliveryFeeCents] = useState<number | null>(null);


  useEffect(() => {
    apiRequest<{ restaurant: Restaurant }>('/restaurant')
      .then(({ restaurant }) => setDeliveryFeeCents(restaurant.deliveryFeeCents))
      .catch(() => setDeliveryFeeCents(null));
  }, []);

  const subtotal = cartSubtotalCents(lines);
  const count = cartCount(lines);

  function confirmClear() {
    Alert.alert('Clear your cart?', 'This removes every item.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: () => dispatch(clearCart()) },
    ]);
  }

 
  function goToCheckout() {
    if (!user) {
      Alert.alert('Sign in to place your order', 'Your cart will be saved. (Sign-in comes in the next step.)');
      return;
    }
    Alert.alert('Checkout', 'The checkout screen comes in a later step.');
  }

  if (lines.length === 0) {
    return (
      <SafeAreaView style={[styles.screen, styles.empty]}>
        <Text style={type.title}>Your cart is empty</Text>
        <Text style={styles.muted}>Make a meal yours, or craft one from scratch.</Text>
        <Pressable
          onPress={() => router.navigate('/')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, styles.emptyButton, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>Browse the menu</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={type.title}>Your cart</Text>
        <Pressable onPress={confirmClear} accessibilityRole="button" hitSlop={8} style={styles.clear}>
          <Text style={styles.clearText}>Clear all</Text>
        </Pressable>
      </View>

      <FlatList
        data={lines}
        keyExtractor={(line) => line.key}
        contentContainerStyle={styles.list}
        renderItem={({ item: line }) => (
          <CartLineCard
            line={line}
            onQuantity={(quantity) => dispatch(setQuantity({ key: line.key, quantity }))}
            onRemove={() => dispatch(removeLine(line.key))}
            onEdit={() =>
              router.push({ pathname: '/meal/[id]', params: { id: String(line.menuItemId), editKey: line.key } })
            }
          />
        )}
      />

      <View style={styles.summary}>
        <View style={styles.row}>
          <Text style={styles.muted}>Subtotal ({count} {count === 1 ? 'item' : 'items'})</Text>
          <Text style={type.body}>{formatRand(subtotal)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.muted}>Delivery</Text>
          <Text style={type.body}>{deliveryFeeCents === null ? '—' : formatRand(deliveryFeeCents)}</Text>
        </View>
        <View style={[styles.row, styles.totalRow]}>
          <Text style={type.heading}>Total</Text>
          <Text style={type.heading}>{formatRand(subtotal + (deliveryFeeCents ?? 0))}</Text>
        </View>

        <Pressable
          onPress={goToCheckout}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>{user ? 'Go to checkout' : 'Sign in to check out'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { alignItems: 'center', justifyContent: 'center', padding: layout.screenPadding, gap: space(1) },
  emptyButton: { alignSelf: 'stretch', marginTop: space(2) },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: layout.screenPadding,
    paddingVertical: space(1),
  },
  clear: { minHeight: layout.tapTarget, justifyContent: 'center' },
  clearText: { ...type.label, color: colors.danger },
  list: { paddingHorizontal: layout.screenPadding, gap: space(2), paddingBottom: space(2) },
  summary: {
    padding: layout.screenPadding,
    gap: space(1),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  totalRow: { paddingTop: space(1), borderTopWidth: 1, borderTopColor: colors.border, marginBottom: space(1) },
  muted: { ...type.body, color: colors.textMuted },
  primary: {
    minHeight: layout.tapTarget,
    borderRadius: layout.radiusPill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { ...type.label, color: colors.onPrimary },
  pressed: { opacity: 0.7 },
});