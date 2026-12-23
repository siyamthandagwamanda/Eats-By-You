// import { useEffect, useRef } from 'react';
import { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Chip from '../Chip';
import { colors, layout, space } from '../../theme/tokens';

type SectionTabsProps = {
  titles: string[];
  activeIndex: number;
  onSelect: (index: number) => void;
};

export default function SectionTabs({ titles, activeIndex, onSelect }: SectionTabsProps) {
const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);  const tabX = useRef<number[]>([]); 

 
  useEffect(() => {
    const x = tabX.current[activeIndex];
    if (x !== undefined) {
      scrollRef.current?.scrollTo({ x: Math.max(0, x - layout.screenPadding), animated: true });
    }
  }, [activeIndex]);

  return (
    <View style={styles.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
      >
        {titles.map((title, index) => (
          <View key={title} onLayout={(event) => (tabX.current[index] = event.nativeEvent.layout.x)}>
            <Chip label={title} selected={index === activeIndex} onPress={() => onSelect(index)} />
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {titles.map((title, index) => (
          <View key={title} style={[styles.dot, index === activeIndex && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space(1),
  },
  strip: {
    paddingHorizontal: layout.screenPadding,
    gap: space(1),
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.primary,
  },
});