import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatRand } from '../../utils/money';
import { colors, layout, space, type } from '../../theme/tokens';
import type { MenuCard } from '../../types/api';

type FoodCardProps = {
  item: MenuCard;
  width: number;
  onOpen: (item: MenuCard) => void;
};

function actionLabel(item: MenuCard): string {
  if (item.isCraft) return 'Start crafting';
  if (item.isEditable) return 'Make it yours';
  return 'View';
}

export default function FoodCard({ item, width, onOpen }: FoodCardProps) {
  const badge = item.isCraft ? 'Craft your own' : item.isEditable ? 'Make it yours' : null;

  return (
    <View style={[styles.card, { width }]}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.image} accessibilityLabel={item.name} />
      ) : (
        <View style={[styles.image, styles.placeholder]} accessibilityElementsHidden>
          <Text style={styles.placeholderText}>No image yet</Text>
        </View>
      )}

      <View style={styles.body}>
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}

        <Text style={type.heading} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.price}>
            {item.isCraft ? 'from ' : ''}
            {formatRand(item.priceCents)}
          </Text>
          <Pressable
            onPress={() => onOpen(item)}
            accessibilityRole="button"
            accessibilityLabel={`${actionLabel(item)}: ${item.name}`}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>{actionLabel(item)}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: layout.radius,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 16 / 10,
  },
  placeholder: {
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    ...type.caption,
    color: colors.textMuted,
  },
  body: {
    padding: space(2),
    gap: space(1),
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: space(1),
    paddingVertical: 2,
    borderRadius: layout.radiusPill,
    borderWidth: 1,
    borderColor: colors.text,
  },
  badgeText: {
    ...type.caption,
    fontWeight: '600',
    color: colors.text,
  },
  description: {
    ...type.body,
    color: colors.textMuted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space(1),
  },
  price: {
    ...type.heading,
  },
  button: {
    minHeight: layout.tapTarget,
    paddingHorizontal: space(2),
    borderRadius: layout.radiusPill,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  buttonText: {
    ...type.label,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.7,
  },
});