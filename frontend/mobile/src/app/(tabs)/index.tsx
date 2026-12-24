import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import HomeHeader from '../../components/menu/HomeHeader';
import SectionTabs from '../../components/menu/SectionTabs';
import MenuPage from '../../components/menu/MenuPage';
import { fetchMenu } from '../../slices/menuSlice';
import { useAppDispatch, useAppSelector } from '../../hooks/storeHooks';
import { colors, layout, space, type } from '../../theme/tokens';
import type { MenuCard } from '../../types/api';
import { router } from 'expo-router';

type Page = {
  item: MenuCard;
  sectionIndex: number;
  sectionName: string;
  positionInSection: number;
  sectionSize: number;
};

export default function HomeScreen() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { sections, loading, error } = useAppSelector((state) => state.menu);

  const pagerRef = useRef<ComponentRef<typeof PagerView>>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  useEffect(() => {
    if (sections.length === 0) {
      dispatch(fetchMenu());
    }
  }, [dispatch, sections.length]);


  const { pages, sectionStart } = useMemo(() => {
    const allPages: Page[] = [];
    const starts: number[] = [];
    sections.forEach((section, sectionIndex) => {
      starts.push(allPages.length);
      section.items.forEach((item, index) => {
        allPages.push({
          item,
          sectionIndex,
          sectionName: section.name,
          positionInSection: index + 1,
          sectionSize: section.items.length,
        });
      });
    });
    return { pages: allPages, sectionStart: starts };
  }, [sections]);

  const activeSection = pages[pageIndex]?.sectionIndex ?? 0;

  function goToPage(index: number) {
    pagerRef.current?.setPage(index);
    setPageIndex(index);
  }

  function handleSearch() {
    Keyboard.dismiss();
    const query = search.trim().toLowerCase();
    if (query === '') {
      setSearchMessage(null);
      return;
    }
    const match = pages.findIndex((page) => page.item.name.toLowerCase().includes(query));
    if (match === -1) {
      setSearchMessage(`No meal matches “${search.trim()}”`);
      return;
    }
    setSearchMessage(null);
    goToPage(match);
  }


  function openMeal(item: MenuCard) {
    router.push({ pathname: '/meal/[id]', params: { id: String(item.id) } });
  }

  function openAddress() {
    Alert.alert('Delivery address', user ? 'You choose your address at checkout.' : 'Sign-in comes in a later step.');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <HomeHeader
        firstName={user?.name ?? null}
        addressLine={user ? 'Choose at checkout' : null}
        search={search}
        onSearchChange={(text) => {
          setSearch(text);
          setSearchMessage(null);
        }}
        onSearchSubmit={handleSearch}
        onPressAddress={openAddress}
        searchMessage={searchMessage}
      />

      {loading && pages.length === 0 ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error && pages.length === 0 ? (
        <View style={styles.centre}>
          <Text style={styles.error}>{error}</Text>
          <Pressable
            onPress={() => dispatch(fetchMenu())}
            accessibilityRole="button"
            style={({ pressed }) => [styles.retry, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.tabs}>
            <SectionTabs
              titles={sections.map((section) => section.name)}
              activeIndex={activeSection}
              onSelect={(index) => goToPage(sectionStart[index])}
            />
          </View>

          <PagerView
            ref={pagerRef}
            style={styles.pager}
            initialPage={0}
            onPageSelected={(event) => setPageIndex(event.nativeEvent.position)}
          >
            {pages.map((page, index) => (
              <View key={page.item.id} collapsable={false}>
                <MenuPage
                  item={page.item}
                  sectionName={page.sectionName}
                  positionInSection={page.positionInSection}
                  sectionSize={page.sectionSize}
                  isLastPage={index === pages.length - 1}
                  onOpen={openMeal}
                />
              </View>
            ))}
          </PagerView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabs: {
    paddingVertical: space(1),
  },
  pager: {
    flex: 1,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.screenPadding,
    gap: space(2),
  },
  error: {
    ...type.body,
    color: colors.danger,
    textAlign: 'center',
  },
  retry: {
    minHeight: layout.tapTarget,
    paddingHorizontal: space(3),
    borderRadius: layout.radiusPill,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  retryText: {
    ...type.label,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.7,
  },
});