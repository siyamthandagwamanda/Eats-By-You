import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, layout, type } from '../theme/tokens';

type CounterProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label?: string; 
};

export default function Counter({ value, onChange, min = 1, max = 50, label = 'quantity' }: CounterProps) {
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.row} accessibilityRole="adjustable" accessibilityLabel={`${label}, ${value}`}>
      <Pressable
        onPress={() => onChange(value - 1)}
        disabled={!canDecrease}
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${label}`}
        style={({ pressed }) => [styles.button, !canDecrease && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.symbol}>−</Text>
      </Pressable>

      <Text style={styles.value}>{value}</Text>

      <Pressable
        onPress={() => onChange(value + 1)}
        disabled={!canIncrease}
        accessibilityRole="button"
        accessibilityLabel={`Increase ${label}`}
        style={({ pressed }) => [styles.button, !canIncrease && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.symbol}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: layout.radiusPill,
  },
  button: {
    width: layout.tapTarget,
    height: layout.tapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: {
    fontSize: 22,
    color: colors.text,
  },
  value: {
    ...type.label,
    minWidth: 28,
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  pressed: {
    opacity: 0.6,
  },
});