import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Counter from '../Counter';
import { formatRand } from '../../utils/money';
import type { CartLine } from '../../slices/cartSlice';
import { colors, layout, space, type } from '../../theme/tokens';

type CartLineCardProps = {
  line: CartLine;
  onQuantity: (quantity: number) => void; 
  onRemove: () => void;
  onEdit: () => void;
};

function kindLabel(line: CartLine): string {
  if (line.isCraft) return 'Crafted';
  return Object.keys(line.selection.ingredients).length > 0 ? 'Edited' : 'Menu';
}

export default function CartLineCard({ line, onQuantity, onRemove, onEdit }: CartLineCardProps) {
  return (
    <View style={styles.card}>
      {line.imageUrl ? (
        <Image source={{ uri: line.imageUrl }} style={styles.image} accessibilityLabel={line.name} />
      ) : (
        <View style={[styles.image, styles.placeholder]} />
      )}

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{kindLabel(line)}</Text>
          </View>
          <Pressable
            onPress={onRemove}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${line.name} from cart`}
            style={styles.trash}
          >
            <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        <Text style={type.label} numberOfLines={1}>
          {line.name}
        </Text>
        {line.summary ? (
          <Text style={styles.summary} numberOfLines={2}>
            {line.summary}
          </Text>
        ) : null}

        <Pressable onPress={onEdit} accessibilityRole="link" hitSlop={8} style={styles.editLink}>
          <Text style={styles.editText}>Edit options</Text>
        </Pressable>

        <View style={styles.bottomRow}>
          <Counter value={line.quantity} onChange={onQuantity} min={0} label={`${line.name} quantity`} />
          <Text style={type.heading}>{formatRand(line.unitPriceCents * line.quantity)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space(2),
    padding: space(2),
    backgroundColor: colors.surface,
    borderRadius: layout.radius,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: space(1),
  },
  placeholder: {
    backgroundColor: colors.border,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: space(1),
    paddingVertical: 2,
    borderRadius: layout.radiusPill,
    borderWidth: 1,
    borderColor: colors.text,
  },
  badgeText: {
    ...type.caption,
    fontWeight: '600',
  },
  trash: {
    width: layout.tapTarget,
    height: layout.tapTarget,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  summary: {
    ...type.caption,
    color: colors.textMuted,
  },
  editLink: {
    alignSelf: 'flex-start',
    minHeight: 32,
    justifyContent: 'center',
  },
  editText: {
    ...type.label,
    textDecorationLine: 'underline',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space(1),
  },
});