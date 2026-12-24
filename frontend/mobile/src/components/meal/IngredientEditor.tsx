import { StyleSheet, Text, View } from 'react-native';
import Chip from '../Chip';
import Counter from '../Counter';
import { formatAddOn } from '../../utils/money';
import type { IngredientChoice, MealSelection } from '../../utils/mealSelection';
import { colors, space, type } from '../../theme/tokens';
import type { RecipeIngredient } from '../../types/api';

type IngredientEditorProps = {
  recipe: RecipeIngredient[];
  selection: MealSelection;
  onChange: (ingredientId: number, choice: IngredientChoice) => void;
};


export default function IngredientEditor({ recipe, selection, onChange }: IngredientEditorProps) {
  return (
    <View style={styles.list}>
      {recipe.map((ingredient) => {
        const choice = selection.ingredients[ingredient.ingredientId] ?? { action: 'regular' };
        const canRemove = ingredient.removable;
        const canExtra = ingredient.maxExtra > 0;
        const fixed = !canRemove && !canExtra;

        return (
          <View key={ingredient.ingredientId} style={styles.row}>
            <View style={styles.nameRow}>
              <Text style={[type.body, choice.action === 'remove' && styles.struck]}>{ingredient.name}</Text>
              {!canRemove ? <Text style={styles.note}>{fixed ? 'Always included' : "Can't remove"}</Text> : null}
            </View>

            {!fixed ? (
              <View style={styles.choices}>
                <Chip
                  label="Remove"
                  selected={choice.action === 'remove'}
                  disabled={!canRemove}
                  onPress={() => onChange(ingredient.ingredientId, { action: 'remove' })}
                />
                <Chip
                  label="Regular"
                  selected={choice.action === 'regular'}
                  onPress={() => onChange(ingredient.ingredientId, { action: 'regular' })}
                />
                <Chip
                  label="Extra"
                  detail={canExtra ? formatAddOn(ingredient.extraPriceCents) : undefined}
                  selected={choice.action === 'extra'}
                  disabled={!canExtra}
                  onPress={() => onChange(ingredient.ingredientId, { action: 'extra', quantity: 1 })}
                />
              </View>
            ) : null}

            {choice.action === 'extra' && ingredient.maxExtra > 1 ? (
              <View style={styles.extraRow}>
                <Text style={styles.note}>How many extra? (max {ingredient.maxExtra})</Text>
                <Counter
                  value={choice.quantity}
                  min={1}
                  max={ingredient.maxExtra}
                  label={`extra ${ingredient.name}`}
                  onChange={(quantity) => onChange(ingredient.ingredientId, { action: 'extra', quantity })}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: space(2),
  },
  row: {
    gap: space(1),
    paddingBottom: space(2),
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  choices: {
    flexDirection: 'row',
    gap: space(1),
    flexWrap: 'wrap',
  },
  extraRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  note: {
    ...type.caption,
    color: colors.textMuted,
  },
  struck: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
});