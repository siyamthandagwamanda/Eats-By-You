import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppSelector } from '../../hooks/storeHooks';
import { colors, layout, type } from '../../theme/tokens';

export default function ProfileScreen() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={type.title}>Profile</Text>
      <Text style={styles.muted}>{user ? `Signed in as ${user.email}` : 'Sign in to see your profile.'}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: layout.screenPadding },
  muted: { ...type.body, color: colors.textMuted },
});