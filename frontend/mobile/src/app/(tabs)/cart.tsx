import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, layout, type } from '../../theme/tokens';

export default function CartScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <Text style={type.title}>Your cart</Text>
      <Text style={styles.muted}>Coming in the cart step.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: layout.screenPadding },
  muted: { ...type.body, color: colors.textMuted },
});