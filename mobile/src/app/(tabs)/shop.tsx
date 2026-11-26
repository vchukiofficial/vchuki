import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownUp, Plus, Search, X } from 'lucide-react-native';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';

const { width: W } = Dimensions.get('window');
import { AppHeader } from '@/components/brand';
import { ProductCard } from '@/components/ProductCard';
import { GRID_W } from '@/components/ProductGrid';
import { Chip, Empty, ErrorState, Skeleton, T, Tap } from '@/components/ui';
import { api, img } from '@/lib/api';
import { liveOffer } from '@/lib/deal';
import { useFetch } from '@/lib/useFetch';
import { CATEGORIES } from '@/lib/catalog';
import type { HomeFeed, Product } from '@/lib/types';
import { colors, fonts, GUTTER, radius, TAB_SPACE } from '@/theme';

type Sort = 'new' | 'low' | 'high';
const PRICES = [
  { key: 'u800', label: 'Under ₹800', min: 0, max: 799 },
  { key: '800-1000', label: '₹800–1,000', min: 800, max: 1000 },
  { key: 'o1000', label: 'Above ₹1,000', min: 1001, max: 1e9 },
];
const SORTS: { key: Sort; label: string }[] = [
  { key: 'new', label: 'Newest' },
  { key: 'low', label: 'Price: low to high' },
  { key: 'high', label: 'Price: high to low' },
];

export default function Shop() {
  const params = useLocalSearchParams<{ category?: string; focus?: string }>();
  const [category, setCategory] = useState<string>(params.category || '');
  // Landing view is the category browser; a category, search or deep link opens the product list.
  const [browse, setBrowse] = useState(!params.category && !params.focus);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [sort, setSort] = useState<Sort>('new');
  const [sortOpen, setSortOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [items, setItems] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const req = useRef(0);

  // Deep links from Home ("Shop by style", search icon)
  useEffect(() => {
    if (params.category !== undefined) {
      setCategory(params.category || '');
      setBrowse(false);
    }
  }, [params.category]);
  useEffect(() => {
    if (params.focus) {
      setBrowse(false);
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [params.focus]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (p: number, mode: 'reset' | 'more' | 'refresh') => {
      const id = ++req.current;
      mode === 'more' ? setMore(true) : mode === 'refresh' ? setRefreshing(true) : setLoading(true);
      try {
        const qs = new URLSearchParams({ page: String(p), limit: '12' });
        if (category) qs.set('category', category);
        if (debounced) qs.set('search', debounced);
        const res = await api<{ products: Product[]; pagination: { page: number; pages: number; total: number } }>(`/api/products?${qs}`);
        if (id !== req.current) return;
        setItems((prev) => (p === 1 ? res.products : [...prev, ...res.products.filter((n) => !prev.some((o) => o._id === n._id))]));
        setPage(res.pagination.page);
        setPages(res.pagination.pages);
        setTotal(res.pagination.total);
        setError(null);
      } catch (e: any) {
        if (id === req.current) setError(e.message);
      } finally {
        if (id === req.current) {
          setLoading(false);
          setMore(false);
          setRefreshing(false);
        }
      }
    },
    [category, debounced],
  );

  useEffect(() => {
    load(1, 'reset');
  }, [load]);

  const sorted = useMemo(() => {
    const range = PRICES.find((r) => r.key === price);
    const base = range ? items.filter((p) => p.basePrice >= range.min && p.basePrice <= range.max) : items;
    if (sort === 'new') return base;
    const copy = [...base];
    copy.sort((a, b) => (sort === 'low' ? a.basePrice - b.basePrice : b.basePrice - a.basePrice));
    return copy;
  }, [items, sort, price]);

  const heading = CATEGORIES.find((c) => c.slug === category)?.name || 'All products';

  if (browse) {
    return (
      <View style={{ flex: 1 }}>
        <AppHeader title="Categories" />
        <CategoryBrowser
          onPick={(slug) => {
            setCategory(slug);
            setBrowse(false);
          }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <AppHeader
        title={heading}
        onBack={() => {
          setBrowse(true);
          setCategory('');
          setQuery('');
          setPrice('');
        }}
      />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 4 }}>
        <View style={st.search}>
          <Search size={18} color={colors.muted} strokeWidth={1.7} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Search linen, kurta, colour…"
            placeholderTextColor={colors.faint}
            style={st.searchInput}
            returnKeyType="search"
            autoCorrect={false}
            selectionColor={colors.accent}
          />
          {!!query && (
            <Tap onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
              <X size={17} color={colors.muted} />
            </Tap>
          )}
        </View>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingVertical: 14 }}>
          <Chip label="All" active={!category} onPress={() => setCategory('')} />
          {CATEGORIES.map((c) => (
            <Chip key={c.slug} label={c.short} active={category === c.slug} onPress={() => setCategory(c.slug)} />
          ))}
        </ScrollView>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingBottom: 12 }}>
        {PRICES.map((r) => (
          <Chip key={r.key} label={r.label} active={price === r.key} onPress={() => setPrice(price === r.key ? '' : r.key)} />
        ))}
      </ScrollView>
      <View style={{ zIndex: 30 }}>
      <View style={st.toolbar}>
        <T v="caption">{loading ? 'Loading…' : price ? `${sorted.length} of ${total} styles` : `${total} ${total === 1 ? 'style' : 'styles'}`}</T>
        <Tap onPress={() => setSortOpen((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} hitSlop={8}>
          <ArrowDownUp size={14} color={colors.ink} />
          <T v="caption" style={{ color: colors.ink, fontFamily: fonts.semibold }}>
            {SORTS.find((s) => s.key === sort)?.label}
          </T>
        </Tap>
      </View>
      {sortOpen && (
        <View style={st.sortMenu}>
          {SORTS.map((s) => (
            <Tap
              key={s.key}
              onPress={() => {
                setSort(s.key);
                setSortOpen(false);
              }}
              style={st.sortItem}>
              <T v="small" style={{ color: colors.ink, fontFamily: sort === s.key ? fonts.semibold : fonts.body }}>
                {s.label}
              </T>
            </Tap>
          ))}
        </View>
      )}
      </View>

      {error && !items.length ? (
        <ErrorState message={error} onRetry={() => load(1, 'reset')} />
      ) : loading && !items.length ? (
        <View style={st.skeletons}>
          {[0, 1, 2, 3].map((k) => (
            <Skeleton key={k} style={{ width: GRID_W, height: GRID_W * 1.3 + 50 }} />
          ))}
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(p) => p._id}
          numColumns={2}
          columnWrapperStyle={{ gap: 8, paddingHorizontal: GUTTER }}
          contentContainerStyle={{ paddingBottom: TAB_SPACE, rowGap: 10, paddingTop: 4 }}
          renderItem={({ item }) => <ProductCard product={item} width={GRID_W} />}
          onEndReachedThreshold={0.6}
          onEndReached={() => {
            if (!more && !loading && page < pages) load(page + 1, 'more');
          }}
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={colors.accent} />}
          ListFooterComponent={more ? <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} /> : undefined}
          ListEmptyComponent={
            <Empty
              icon={<Search size={30} color={colors.accentDeep} strokeWidth={1.5} />}
              title="Nothing matches yet"
              body={debounced ? `No styles for “${debounced}”. Try another colour or style.` : 'This collection is restocking soon.'}
            />
          }
        />
      )}
    </View>
  );
}

/* ───────────── Category browser (Nobero-style: list on the left, picture tiles on the right) ───────────── */

type Tile = { key: string; label: string; image?: string; onPress: () => void };

function CategoryBrowser({ onPick }: { onPick: (slug: string) => void }) {
  const { data } = useFetch<HomeFeed>('/api/mobile/home');
  const [group, setGroup] = useState('all');
  const all = useMemo(() => [...(data?.featured || []), ...(data?.latest || [])], [data]);
  const sfTile = (slug: string) => data?.storefront?.categoryTiles?.find((t) => t.slug === slug);
  const cover = (slug: string) => sfTile(slug)?.image || all.find((p) => p.category === slug)?.images?.[0];
  const offer = liveOffer(data?.comboOffers);

  const tile = (slug: string): Tile => {
    const c = CATEGORIES.find((x) => x.slug === slug);
    return { key: slug, label: sfTile(slug)?.label || c?.short || slug, image: cover(slug), onPress: () => onPick(slug) };
  };
  const shirts = CATEGORIES.filter((c) => c.slug.startsWith('linen')).map((c) => tile(c.slug));
  const kurtas = CATEGORIES.filter((c) => c.slug.startsWith('kurta')).map((c) => tile(c.slug));
  const groups: { key: string; label: string; star?: boolean; tiles: Tile[] }[] = [
    { key: 'all', label: 'ALL', tiles: [...shirts, ...kurtas, { key: 'every', label: 'Shop all', image: all[0]?.images?.[1] || all[0]?.images?.[0], onPress: () => onPick('') }] },
    { key: 'shirts', label: 'LINEN SHIRTS', tiles: shirts },
    { key: 'kurtas', label: 'SHORT KURTAS', tiles: kurtas },
    { key: 'new', label: 'NEW IN', tiles: (data?.latest || []).slice(0, 6).map((p) => ({ key: p._id, label: p.name, image: p.images?.[0], onPress: () => router.push({ pathname: '/product/[slug]', params: { slug: p.slug } }) })) },
    ...(offer ? [{ key: 'deals', label: 'DEALS', star: true, tiles: [{ key: 'deal', label: offer.dealHeadline || offer.title, image: offer.dealImage || cover(offer.categories?.[0] || ''), onPress: () => router.navigate('/(tabs)/deals') }] }] : []),
  ];
  const current = groups.find((g) => g.key === group) || groups[0];
  const railW = Math.min(W * 0.38, 170);
  const tileW = Math.floor((W - railW - 10 - GUTTER - 10) / 2); // left pad 10, right pad GUTTER, gap 10

  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <ScrollView style={st.rail} contentContainerStyle={{ paddingBottom: TAB_SPACE }} showsVerticalScrollIndicator={false}>
        {groups.map((g) => {
          const on = g.key === current.key;
          return (
            <Tap key={g.key} onPress={() => setGroup(g.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.railItem, on && st.railItemOn]}>
              {on && <View style={st.railBar} />}
              <T style={{ fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 13, letterSpacing: 0.8, color: on ? colors.ink : colors.muted }}>
                {g.label}
                {g.star ? ' ★' : ''}
              </T>
            </Tap>
          );
        })}
      </ScrollView>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 10, paddingRight: GUTTER, paddingBottom: TAB_SPACE }} showsVerticalScrollIndicator={false}>
        <T style={{ fontFamily: fonts.medium, fontSize: 13, letterSpacing: 1.2, color: colors.ink, marginBottom: 12, marginLeft: 2 }}>{current.label.replace(' ★', '')}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 18 }}>
          {current.tiles.map((t) => (
            <Tap key={t.key} onPress={t.onPress} style={{ width: tileW }} accessibilityLabel={t.label}>
              <View style={[st.tileImg, { width: tileW, height: tileW * 1.36 }]}>
                {!!t.image && <Image source={{ uri: img(t.image) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
                <View style={st.plus}>
                  <Plus size={13} color={colors.white} strokeWidth={2} />
                </View>
              </View>
              <T numberOfLines={2} style={{ marginTop: 8, textAlign: 'center', fontFamily: fonts.medium, fontSize: 12, letterSpacing: 0.8, color: colors.ink, textTransform: 'uppercase' }}>
                {t.label}
              </T>
            </Tap>
          ))}
        </View>
        {!current.tiles.length && <T v="small" style={{ marginTop: 20 }}>Nothing here yet.</T>}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  rail: { width: '38%', maxWidth: 170, flexGrow: 0, backgroundColor: '#F7F7FA', borderRightWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  railItem: { paddingHorizontal: 16, paddingVertical: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  railItemOn: { backgroundColor: colors.white },
  railBar: { position: 'absolute', left: 0, top: 12, bottom: 12, width: 3, backgroundColor: colors.brand },
  tileImg: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.sand },
  plus: { position: 'absolute', right: 8, bottom: 8, width: 22, height: 22, borderRadius: 11, borderWidth: 1.2, borderColor: colors.white, backgroundColor: 'rgba(22,22,29,0.25)', alignItems: 'center', justifyContent: 'center' },
  search: {
    marginTop: 10,
    height: 46,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: colors.ink, height: 48 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: GUTTER, paddingBottom: 12 },
  sortMenu: {
    position: 'absolute',
    right: GUTTER,
    top: 28,
    zIndex: 30,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  sortItem: { paddingHorizontal: 16, paddingVertical: 11 },
  skeletons: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: GUTTER, rowGap: 24 },
});
