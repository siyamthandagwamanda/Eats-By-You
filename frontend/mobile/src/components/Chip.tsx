import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, layout, space, type } from '../theme/tokens';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  detail?: string;    
  struck?: boolean;   
  disabled?: boolean;
};

export default function Chip({ label, selected = false, onPress, detail, struck = false, disabled = false }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || onPress === undefined}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, selected && styles.selectedText, struck && styles.struck]} numberOfLines={1}>
        {label}
      </Text>
      {detail ? <Text style={[styles.detail, selected && styles.selectedText]}>{detail}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: layout.tapTarget,
    paddingHorizontal: space(2),
    borderRadius: layout.radiusPill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    ...type.label,
    color: colors.text,
  },
  detail: {
    ...type.caption,
    color: colors.textMuted,
  },
  selectedText: {
    color: colors.onPrimary,
  },
  struck: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
});