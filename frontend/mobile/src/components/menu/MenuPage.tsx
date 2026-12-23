import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import FoodCard from '../menu/FootCard';
import { colors, layout, space, type } from '../../theme/tokens';
import type { MenuCard } from '../../types/api';

type MenuPageProps = {
  item: MenuCard;
  sectionName: string;
  positionInSection: number; 
  sectionSize: number;
  isLastPage: boolean;
  onOpen: (item: MenuCard) => void;
};


export default function MenuPage({ item, sectionName, positionInSection, sectionSize, isLastPage, onOpen }: MenuPageProps) {
  const { width } = useWindowDimensions();
  const cardWidth = width - layout.screenPadding * 2;

  return (
    <View style={styles.page}>
      <FoodCard item={item} width={cardWidth} onOpen={onOpen} />

      <View style={styles.footer}>
        <Text style={styles.counter}>
          {positionInSection} of {sectionSize} · {sectionName}
        </Text>
        {!isLastPage ? <Text style={styles.hint}>Swipe for more →</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
    justifyContent: 'center',
    gap: space(2),
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counter: {
    ...type.label,
    color: colors.text,
  },
  hint: {
    ...type.caption,
    color: colors.textMuted,
  },
});