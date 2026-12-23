import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, layout, space, type } from '../../theme/tokens';

type HomeHeaderProps = {
  firstName: string | null;     
  addressLine: string | null;   
  search: string;
  onSearchChange: (text: string) => void;
  onSearchSubmit: () => void;
  onPressAddress: () => void;
  searchMessage?: string | null; 
};

export default function HomeHeader({
  firstName,
  addressLine,
  search,
  onSearchChange,
  onSearchSubmit,
  onPressAddress,
  searchMessage,
}: HomeHeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={styles.wordmark}>EatsByYou</Text>
      <Text style={type.title}>
        {firstName ? `Hi ${firstName}, what are we crafting?` : 'Hi there, what are we crafting?'}
      </Text>

      <Pressable
        onPress={onPressAddress}
        accessibilityRole="button"
        accessibilityLabel={addressLine ? `Deliver to ${addressLine}. Change address` : 'Sign in to set your delivery address'}
        style={({ pressed }) => [styles.addressRow, pressed && styles.pressed]}
      >
        <View style={styles.addressText}>
          <Text style={styles.caption}>DELIVER TO</Text>
          <Text style={type.label} numberOfLines={1}>
            {addressLine ?? 'Sign in to set your delivery address'}
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <TextInput
        value={search}
        onChangeText={onSearchChange}
        onSubmitEditing={onSearchSubmit}
        placeholder="Search meals"
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Search meals"
        style={styles.search}
      />
      {searchMessage ? <Text style={styles.searchMessage}>{searchMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space(1),
    gap: space(1),
  },
  wordmark: {
    ...type.label,
    color: colors.textMuted,
  },
  addressRow: {
    minHeight: layout.tapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: space(1),
  },
  addressText: {
    flex: 1,
  },
  caption: {
    ...type.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 24,
    color: colors.textMuted,
    paddingLeft: space(1),
  },
  search: {
    minHeight: layout.tapTarget,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: layout.radius,
    paddingHorizontal: space(2),
    ...type.body,
    color: colors.text,
  },
  searchMessage: {
    ...type.caption,
    color: colors.danger,
  },
  pressed: {
    opacity: 0.7,
  },
});