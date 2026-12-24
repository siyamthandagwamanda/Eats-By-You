import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import CustomiseSheet from '../../components/meal/CustomizeSheet';
import Chip from '../../components/Chip';
import { ApiError, apiRequest } from '../../utils/apiRequest';
import { formatRand } from '../../utils/money';
import { selectionSummary, unitPriceCents, type MealSelection } from '../../utils/mealSelection';
import { addToCart, replaceLine } from '../../slices/cartSlice';
import { useAppDispatch, useAppSelector } from '../../hooks/storeHooks';
import { colors, layout, space, type } from '../../theme/tokens';
import type { MenuItemDetail } from '../../types/api';

export default function MealScreen() {
  const { id, editKey } = useLocalSearchParams<{ id: string; editKey?: string }>();
  const dispatch = useAppDispatch();
  const editingLine = useAppSelector((state) => state.cart.lines.find((line) => line.key === editKey));

  const [meal, setMeal] = useState<MenuItemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    apiRequest<{ item: MenuItemDetail }>(`/menu/items/${id}`)
      .then(({ item }) => {
        setMeal(item);
        if (editKey) setSheetOpen(true); 
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load this meal.'));
  }, [id, editKey]);


  const initialSelection = useMemo<MealSelection | undefined>(
    () => (editingLine ? { ...editingLine.selection, quantity: editingLine.quantity } : undefined),
    [editingLine],
  );

  function handleSubmit(selection: MealSelection) {
    if (!meal) return;
    const line = {
      menuItemId: meal.id,
      name: meal.name,
      imageUrl: meal.imageUrl,
      isCraft: meal.isCraft,
      selection,
      summary: selectionSummary(meal, selection),
      unitPriceCents: unitPriceCents(meal, selection),
      quantity: selection.quantity,
    };
    setSheetOpen(false);

    if (editingLine) {
      dispatch(replaceLine({ oldKey: editingLine.key, line }));
      router.back();
      return;
    }

    dispatch(addToCart(line));
    Alert.alert('Added to cart', `${selection.quantity} × ${meal.name}`, [
      { text: 'Keep browsing', style: 'cancel', onPress: () => router.back() },
      { text: 'View cart', onPress: () => router.replace('/cart') },
    ]);
  }

  if (error) {
    return (
      <SafeAreaView style={styles.centre}>
        <Text style={styles.error}>{error}</Text>
        <Pressable onPress={() => router.back()} style={styles.secondary} accessibilityRole="button">
          <Text style={type.label}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (!meal) {
    return (
      <SafeAreaView style={styles.centre}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const actionLabel = meal.isCraft ? 'Start crafting' : meal.isEditable ? 'Make it yours' : 'Choose & add';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {meal.imageUrl ? (
          <Image source={{ uri: meal.imageUrl }} style={styles.image} accessibilityLabel={meal.name} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Text style={styles.muted}>No image yet</Text>
          </View>
        )}

        <View style={styles.titleRow}>
          <Text style={[type.title, styles.flex]}>{meal.name}</Text>
          <Text style={type.heading}>
            {meal.isCraft ? 'from ' : ''}
            {formatRand(meal.priceCents)}
          </Text>
        </View>
        <Text style={styles.muted}>{meal.description}</Text>

        {meal.recipe.length > 0 ? (
          <View style={styles.section}>
            <Text style={type.label}>What's inside</Text>
            <View style={styles.chips}>
              {meal.recipe.map((ingredient) => (
                <Chip key={ingredient.ingredientId} label={ingredient.name} />
              ))}
            </View>
            {meal.isEditable ? <Text style={styles.caption}>Tap “{actionLabel}” to remove or double ingredients.</Text> : null}
          </View>
        ) : null}

        {meal.optionGroups.length > 0 ? (
          <View style={styles.section}>
            <Text style={type.label}>{meal.isCraft ? 'Build it step by step' : 'Choose your'}</Text>
            <Text style={styles.muted}>{meal.optionGroups.map((group) => group.title).join(' · ')}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={() => setSheetOpen(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>{editingLine ? 'Edit options' : actionLabel}</Text>
        </Pressable>
      </View>

      <CustomiseSheet
        meal={meal}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSubmit}
        initialSelection={initialSelection}
        submitLabel={editingLine ? 'Update cart' : 'Add to cart'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space(2), padding: layout.screenPadding },
  topBar: { paddingHorizontal: layout.screenPadding },
  back: { minHeight: layout.tapTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  backText: { ...type.label },
  content: { padding: layout.screenPadding, gap: space(2) },
  image: { width: '100%', height: 200, borderRadius: layout.radius },
  placeholder: { backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space(1) },
  flex: { flex: 1 },
  muted: { ...type.body, color: colors.textMuted },
  caption: { ...type.caption, color: colors.textMuted },
  section: { gap: space(1) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1) },
  footer: { padding: layout.screenPadding, borderTopWidth: 1, borderTopColor: colors.border },
  primary: {
    minHeight: layout.tapTarget,
    borderRadius: layout.radiusPill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { ...type.label, color: colors.onPrimary },
  secondary: {
    minHeight: layout.tapTarget,
    paddingHorizontal: space(2),
    borderRadius: layout.radiusPill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  error: { ...type.body, color: colors.danger, textAlign: 'center' },
  pressed: { opacity: 0.7 },
});