import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { store } from '../store';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { restoreSession } from '../slices/authSlice';
import { colors } from '../theme/tokens';


function RootNavigator() {
  const dispatch = useAppDispatch();
  const restored = useAppSelector((state) => state.auth.restored);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);


  if (!restored) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <RootNavigator />
    </Provider>
  );
}