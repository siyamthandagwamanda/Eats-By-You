import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import IngredientEditor from './IngredientEditor';
import OptionGroupPicker from './OptionGroupPicker';
import Counter from '../Counter';
import { formatRand } from '../../utils/money';
import {
  chosenCount,
  emptySelection,
  missingChoices,
  selectionSummary,
  setIngredient,
  toggleOption,
  unitPriceCents,
  type MealSelection,
} from '../../utils/mealSelection';
import { colors, layout, space, type } from '../../theme/tokens';
import type { MenuItemDetail, OptionGroup } from '../../types/api';

type Step = { kind: 'ingredients'; title: string } | { kind: 'group'; title: string; group: OptionGroup } | { kind: 'review'; title: string };

type CustomiseSheetProps = {
  meal: MenuItemDetail;
  open: boolean;
  onClose: () => void;
  onSubmit: (selection: MealSelection) => void;
  initialSelection?: MealSelection; 
  submitLabel?: string;             
};

export default function CustomiseSheet({
  meal,
  open,
  onClose,
  onSubmit,
  initialSelection,
  submitLabel = 'Add to cart',
}: CustomiseSheetProps) {
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const [selection, setSelection] = useState<MealSelection>(initialSelection ?? emptySelection());
  const [stepIndex, setStepIndex] = useState(0);


  const steps = useMemo<Step[]>(() => {
    const list: Step[] = [];
    if (meal.isEditable) list.push({ kind: 'ingredients', title: 'Ingredients' });
    for (const group of meal.optionGroups) list.push({ kind: 'group', title: group.title, group });
    list.push({ kind: 'review', title: 'Review' });
    return list;
  }, [meal]);


  useEffect(() => {
    if (open) {
      setSelection(initialSelection ?? emptySelection());
      setStepIndex(0);
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [open, initialSelection]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />,
    [],
  );

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const totalCents = unitPriceCents(meal, selection) * selection.quantity;

 
  const stepProblem =
    step.kind === 'group' && chosenCount(selection, step.group) < step.group.minSelect
      ? `Choose at least ${step.group.minSelect} for ${step.group.title}`
      : null;
  const missing = isLast ? missingChoices(meal, selection) : [];

  function goNext() {
    if (isLast) {
      if (missing.length === 0) onSubmit(selection);
      return;
    }
    setStepIndex((index) => index + 1);
  }

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={['85%']}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      onDismiss={onClose}
    >
      <BottomSheetView style={styles.container}>
     
        <View style={styles.header}>
          <Text style={type.heading}>{meal.isCraft ? `Craft your ${meal.name.replace('Build your ', '')}` : 'Make it yours'}</Text>
          <View style={styles.steps}>
            {steps.map((item, index) => (
              <View key={item.title} style={styles.stepItem}>
                <View style={[styles.dot, index === stepIndex && styles.dotActive, index < stepIndex && styles.dotDone]} />
                <Text style={[styles.stepLabel, index === stepIndex && styles.stepLabelActive]} numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
            ))}
          </View>
        </View>

    
        <BottomSheetScrollView contentContainerStyle={styles.body}>
          {step.kind === 'ingredients' ? (
            <>
              <Text style={styles.helper}>You can remove or double what's already in this meal.</Text>
              <IngredientEditor
                recipe={meal.recipe}
                selection={selection}
                onChange={(id, choice) => setSelection((current) => setIngredient(current, id, choice))}
              />
            </>
          ) : null}

          {step.kind === 'group' ? (
            <OptionGroupPicker
              group={step.group}
              selection={selection}
              onToggle={(optionId) => setSelection((current) => toggleOption(current, step.group, optionId))}
            />
          ) : null}

          {step.kind === 'review' ? (
            <View style={styles.review}>
              <Text style={type.heading}>{meal.name}</Text>
              <Text style={styles.helper}>{selectionSummary(meal, selection) || 'As it comes'}</Text>
              <View style={styles.quantityRow}>
                <Text style={type.label}>Quantity</Text>
                <Counter
                  value={selection.quantity}
                  onChange={(quantity) => setSelection((current) => ({ ...current, quantity }))}
                />
              </View>
              {missing.map((message) => (
                <Text key={message} style={styles.problem}>
                  {message}
                </Text>
              ))}
            </View>
          ) : null}
        </BottomSheetScrollView>

    
        <View style={styles.footer}>
          <Text style={styles.total}>
            {stepProblem ?? `Running total: ${formatRand(totalCents)}`}
          </Text>
          <View style={styles.buttons}>
            {stepIndex > 0 ? (
              <Pressable
                onPress={() => setStepIndex((index) => index - 1)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
              >
                <Text style={type.label}>Back</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={goNext}
              disabled={stepProblem !== null || (isLast && missing.length > 0)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primary,
                (stepProblem !== null || (isLast && missing.length > 0)) && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryText}>
                {isLast ? `${submitLabel} · ${formatRand(totalCents)}` : `Next: ${steps[stepIndex + 1].title}`}
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: layout.screenPadding,
    gap: space(1),
    paddingBottom: space(1),
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  steps: {
    flexDirection: 'row',
    gap: space(1),
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 20,
    backgroundColor: colors.primary,
  },
  dotDone: {
    backgroundColor: colors.textMuted,
  },
  stepLabel: {
    ...type.caption,
    color: colors.textMuted,
  },
  stepLabelActive: {
    color: colors.text,
    fontWeight: '600',
  },
  body: {
    padding: layout.screenPadding,
    gap: space(2),
  },
  helper: {
    ...type.body,
    color: colors.textMuted,
  },
  review: {
    gap: space(2),
  },
  quantityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  problem: {
    ...type.label,
    color: colors.danger,
  },
  footer: {
    padding: layout.screenPadding,
    gap: space(1),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  total: {
    ...type.label,
    color: colors.textMuted,
  },
  buttons: {
    flexDirection: 'row',
    gap: space(1),
  },
  secondary: {
    minHeight: layout.tapTarget,
    paddingHorizontal: space(2),
    borderRadius: layout.radiusPill,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  primary: {
    flex: 1,
    minHeight: layout.tapTarget,
    borderRadius: layout.radiusPill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space(2),
  },
  primaryText: {
    ...type.label,
    color: colors.onPrimary,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});