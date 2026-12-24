import { StyleSheet, Text, View } from 'react-native';
import Chip from '../Chip';
import { formatAddOn } from '../../utils/money';
import { chosenCount } from '../../../src/utils/mealSelection';
import type { MealSelection } from '../../../src/utils/mealSelection';
import { colors, space, type } from '../../theme/tokens';
import type { OptionGroup } from '../../types/api';

type OptionGroupPickerProps = {
  group: OptionGroup;
  selection: MealSelection;
  onToggle: (optionId: number) => void;
};


function helperText(group: OptionGroup): string {
  const { minSelect: min, maxSelect: max } = group;
  const howMany =
    min === 0 ? (max === 1 ? 'Optional' : `Optional · up to ${max}`)
    : min === max ? `Choose ${min}`
    : `Pick ${min} to ${max}`;
  const price = group.priceMode === 'included' ? 'included in the price' : 'adds to the price';
  return `${howMany} · ${price}`;
}

export default function OptionGroupPicker({ group, selection, onToggle }: OptionGroupPickerProps) {
  const count = chosenCount(selection, group);
  const atMax = group.kind === 'multi' && count >= group.maxSelect;

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <Text style={type.heading}>{group.title}</Text>
        {group.kind === 'multi' ? (
          <Text style={styles.count}>
            {count} of {group.maxSelect} selected
          </Text>
        ) : null}
      </View>
      <Text style={styles.helper}>{helperText(group)}</Text>

      <View style={styles.options}>
        {group.options.map((option) => {
          const selected = selection.optionIds.includes(option.id);
          return (
            <Chip
              key={option.id}
              label={option.label}
              detail={group.priceMode === 'addon' ? formatAddOn(option.priceCents) : undefined}
              selected={selected}
              disabled={atMax && !selected}
              onPress={() => onToggle(option.id)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: space(1),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  count: {
    ...type.label,
    color: colors.textMuted,
  },
  helper: {
    ...type.caption,
    color: colors.textMuted,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space(1),
    marginTop: space(1),
  },
});