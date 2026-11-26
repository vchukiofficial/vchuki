import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { ShoppingBag } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Logo } from '@/components/brand';
import { Jharokha } from '@/components/Jharokha';
import { SwipeDeck } from '@/components/SwipeDeck';
import { T, Tap } from '@/components/ui';
import { VipForm } from '@/components/VipSignup';
import { api, img } from '@/lib/api';
import { categoryName } from '@/lib/catalog';
import { liveOffer, pad, useCountdown, windowLabel } from '@/lib/deal';
import { rupee } from '@/lib/pricing';
import type { ComboOfferDTO, HomeFeed, Product } from '@/lib/types';
import { useFetch } from '@/lib/useFetch';
import { useCartCount } from '@/store/cart';
import { colors, fonts, GUTTER, TAB_SPACE } from '@/theme';

const { width: W } = Dimensions.get('window');
const CARD_W = Math.min(W * 0.66, 300);
const CARD_H = CARD_W * 1.62;

export default function Deals() {
  const insets = useSafeAreaInsets();
  const { data, loading, refreshing, refresh } = useFetch<HomeFeed>('/api/mobile/home');
  const offer = useMemo(() => liveOffer(data?.comboOffers), [data]);
  const bag = useCartCount();
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.dealBg }}>
      <LinearGradient colors={[colors.dealBg2, colors.dealBg, colors.dealBg]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      {/* soft indigo wash behind the headline */}
      <LinearGradient colors={['rgba(56,90,235,0.30)', 'rgba(56,90,235,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0.45 }} style={StyleSheet.absoluteFill} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: TAB_SPACE + 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.white} />}>
        <View style={st.topRow}>
          <Logo color={colors.white} size={0.9} />
          <Tap onPress={() => router.push('/(tabs)/bag')} accessibilityLabel={`Bag, ${bag} items`} style={st.squareBtn}>
            <ShoppingBag size={20} color={colors.white} strokeWidth={1.5} />
            {bag > 0 && (
              <View style={st.bagDot}>
                <T style={{ color: colors.white, fontSize: 9, fontFamily: fonts.bold, lineHeight: 11 }}>{bag}</T>
              </View>
            )}
          </Tap>
        </View>

        {offer ? <LiveDeal offer={offer} /> : <NoDeal loading={loading && !data} />}
      </ScrollView>
    </View>
  );
}

function LiveDeal({ offer }: { offer: ComboOfferDTO }) {
  const left = useCountdown(offer.validTo);
  const [products, setProducts] = useState<Product[]>([]);
  const [index, setIndex] = useState(0);
  const enter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let alive = true;
    const cat = offer.categories?.[0];
    const qs = new URLSearchParams({ page: '1', limit: '12' });
    if (cat) qs.set('category', cat);
    const pinned = (offer.dealProductSlugs || []).filter(Boolean);
    (async () => {
      let list = await api<{ products: Product[] }>(`/api/products?${qs}`).then((r) => r.products || []).catch(() => [] as Product[]);
      // An offer category with no products yet (or a legacy category name) still shows the newest pieces.
      if (!list.length) list = await api<{ products: Product[] }>('/api/products?page=1&limit=12').then((r) => r.products || []).catch(() => [] as Product[]);
      // Admin-picked products lead, in the admin's order; anything not in this category list is fetched one by one.
      const missing = pinned.filter((slug) => !list.some((p) => p.slug === slug));
      const extra = await Promise.all(
        missing.map((slug) => api<{ product: Product }>(`/api/mobile/products/${encodeURIComponent(slug)}`).then((d) => d.product).catch(() => null)),
      );
      const all = [...list, ...(extra.filter(Boolean) as Product[])];
      const lead = pinned.map((slug) => all.find((p) => p.slug === slug)).filter(Boolean) as Product[];
      const rest = all.filter((p) => !pinned.includes(p.slug));
      if (alive) setProducts([...lead, ...rest]);
    })();
    return () => {
      alive = false;
    };
  }, [offer]);

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 8, tension: 40 }).start();
  }, [enter]);

  const words = (offer.dealHeadline || offer.title).toUpperCase().split(' ');
  const mid = Math.ceil(words.length / 2);
  const cats = (offer.categories || []).map(categoryName);
  const units = left.days > 0
    ? [
        [left.days, 'DAYS'],
        [left.hours, 'HRS'],
        [left.minutes, 'MIN'],
      ]
    : left.hours > 0
      ? [
          [left.hours, 'HRS'],
          [left.minutes, 'MIN'],
          [left.seconds, 'SEC'],
        ]
      : [
          [left.minutes, 'MIN'],
          [left.seconds, 'SEC'],
        ];

  return (
    <Animated.View style={{ opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
      <View style={st.heroRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <T style={st.title}>{words.slice(0, mid).join(' ')}</T>
          {words.length > 1 && <T style={st.title}>{words.slice(mid).join(' ')}</T>}
          <View style={st.window}>
            <T style={st.windowText}>{windowLabel(offer)}</T>
          </View>
        </View>
        {offer.dealImage ? (
          <View style={st.archImg}>
            <Image source={{ uri: img(offer.dealImage) }} style={StyleSheet.absoluteFill} contentFit="cover" />
          </View>
        ) : (
          <Jharokha width={W * 0.3} />
        )}
      </View>

      <View style={{ paddingHorizontal: GUTTER + 8, marginTop: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LivePill />
          <T style={st.endsIn}>{left.done ? 'DEAL HAS ENDED' : 'DEAL ENDS IN'}</T>
          <LinearGradient colors={['rgba(120,150,255,0.6)', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 1, width: 60 }} />
        </View>
        {!left.done && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 8 }} accessibilityLabel={`Ends in ${units.map(([n, u]) => `${n} ${u}`).join(' ')}`}>
            {units.map(([n, u]) => (
              <View key={u as string} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                <T style={st.digits}>{pad(n as number)}</T>
                <T style={st.unit}>{u}</T>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* stage */}
      <View style={st.stage}>
        <LinearGradient colors={['transparent', colors.deal, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={st.stageLine} />
        <LinearGradient colors={['rgba(40,70,200,0.28)', 'rgba(40,70,200,0)']} style={st.stageFloor} />
      </View>

      <T style={st.catTitle}>{(cats.length ? cats.join(' + ') : 'The edit').toUpperCase()}</T>
      <T style={st.catSub}>
        {offer.dealSubtitle ? `${offer.dealSubtitle} · ` : ''}
        {offer.discount}% off · Buy {offer.minQty}+{offer.sizeGroup && offer.sizeGroup !== 'all' ? ` · Sizes ${offer.sizeGroup}` : ''}
      </T>

      {products.length > 0 ? (
        <>
          <View style={{ marginTop: 22 }}>
            <SwipeDeck
              items={products}
              mode="coverflow"
              cardW={CARD_W}
              cardH={CARD_H}
              keyOf={(p) => p._id}
              label={(p) => `${p.name}, ${rupee(p.basePrice)}`}
              onIndexChange={setIndex}
              onPress={(p) => router.push({ pathname: '/product/[slug]', params: { slug: p.slug } })}
              renderCard={(p) => <DealCard product={p} />}
            />
          </View>
          <View style={st.progressTrack}>
            <View style={[st.progressFill, { width: `${((index + 1) / products.length) * 100}%` }]} />
          </View>
          <T style={st.counter}>
            {pad(index + 1)} / {pad(products.length)} · swipe to explore
          </T>
        </>
      ) : (
        <View style={{ height: CARD_H, marginTop: 22, alignItems: 'center', justifyContent: 'center' }}>
          <View style={[st.cardShell, { width: CARD_W, height: CARD_H, opacity: 0.4 }]} />
        </View>
      )}

      <View style={st.how}>
        <T style={st.howTitle}>HOW IT WORKS</T>
        <T style={st.howBody}>{offer.description}</T>
        <T style={[st.howBody, { marginTop: 6, color: 'rgba(255,255,255,0.5)' }]}>The discount applies automatically in your bag.</T>
        <Tap
          onPress={() => router.push({ pathname: '/(tabs)/shop', params: { category: offer.categories?.[0] || '' } })}
          style={st.cta}
          accessibilityRole="button">
          <T style={st.ctaText}>SHOP THE DEAL</T>
        </Tap>
      </View>
    </Animated.View>
  );
}

function DealCard({ product }: { product: Product }) {
  const off = product.comparePrice && product.comparePrice > product.basePrice ? product.comparePrice - product.basePrice : 0;
  return (
    <View style={[st.cardShell, { flex: 1 }]}>
      <View style={{ flex: 1, backgroundColor: '#E9EAF0' }}>
        <Image source={{ uri: img(product.images?.[0]) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={product._id} />
      </View>
      <View style={st.cardFoot}>
        <T numberOfLines={1} style={{ color: colors.white, fontFamily: fonts.medium, fontSize: 16, textAlign: 'center' }}>
          {product.name}
        </T>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
          <T style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.semibold, fontSize: 15 }}>{rupee(product.basePrice)}</T>
          {off > 0 && (
            <T style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12.5, textDecorationLine: 'line-through' }}>{rupee(product.comparePrice!)}</T>
          )}
        </View>
      </View>
    </View>
  );
}

function LivePill() {
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 0.25, duration: 650, useNativeDriver: true }),
        Animated.timing(o, { toValue: 1, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return (
    <View style={st.live}>
      <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white, opacity: o }} />
      <T style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.6, lineHeight: 15 }}>LIVE</T>
    </View>
  );
}

function NoDeal({ loading }: { loading: boolean }) {
  return (
    <View style={{ paddingHorizontal: GUTTER + 8, marginTop: 28 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <T style={st.title}>{loading ? 'LOADING' : 'NEXT DROP'}</T>
          <T style={st.title}>{loading ? 'DEALS…' : 'SOON'}</T>
        </View>
        <Jharokha width={W * 0.3} />
      </View>
      {!loading && (
        <>
          <T style={[st.howBody, { marginTop: 24, fontSize: 15 }]}>
            No deal is live right now. Join the VIP list and we&apos;ll tell you the moment the next one opens — members get first access.
          </T>
          <View style={{ marginTop: 18 }}>
            <VipForm source="app-deals" dark />
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: GUTTER + 8 },
  squareBtn: { width: 46, height: 46, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  bagDot: { position: 'absolute', top: 6, right: 6, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: colors.live, alignItems: 'center', justifyContent: 'center' },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: GUTTER + 8, marginTop: 28 },
  title: { fontFamily: fonts.serifBold, fontSize: 40, lineHeight: 48, color: colors.white, letterSpacing: 1 },
  window: { alignSelf: 'flex-start', marginTop: 14, borderWidth: 1, borderColor: 'rgba(130,155,255,0.55)', backgroundColor: 'rgba(40,60,170,0.25)', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 },
  windowText: { color: '#DCE3FF', fontFamily: fonts.semibold, fontSize: 12.5, letterSpacing: 1.6 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.live, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 2 },
  endsIn: { color: colors.white, fontFamily: fonts.medium, fontSize: 14, letterSpacing: 0.8 },
  digits: { color: colors.deal, fontFamily: fonts.bold, fontSize: 58, lineHeight: 64, fontVariant: ['tabular-nums'], textShadowColor: 'rgba(59,224,123,0.45)', textShadowRadius: 18 },
  unit: { color: colors.deal, fontFamily: fonts.medium, fontSize: 14, marginLeft: 5, marginBottom: 10 },
  stage: { marginTop: 30, height: 40, alignItems: 'center' },
  stageLine: { height: 1.5, width: W * 0.8 },
  stageFloor: { height: 34, width: W * 0.9, opacity: 0.8 },
  catTitle: { color: colors.white, textAlign: 'center', fontFamily: fonts.bold, fontSize: 26, letterSpacing: 1.6, textShadowColor: colors.deal, textShadowRadius: 10, marginTop: -16, paddingHorizontal: GUTTER },
  catSub: { color: 'rgba(255,255,255,0.75)', textAlign: 'center', fontFamily: fonts.medium, fontSize: 14, marginTop: 6 },
  archImg: { width: W * 0.3, height: W * 0.3 * 1.3, borderTopLeftRadius: W * 0.15, borderTopRightRadius: W * 0.15, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.gold, backgroundColor: colors.dealBg2 },
  cardShell: { borderWidth: 1, borderColor: 'rgba(130,155,255,0.35)', backgroundColor: '#070B26', overflow: 'hidden' },
  cardFoot: { paddingVertical: 16, paddingHorizontal: 12, borderTopWidth: 1, borderColor: 'rgba(130,155,255,0.25)' },
  progressTrack: { alignSelf: 'center', width: 120, height: 2, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 4 },
  progressFill: { height: 2, backgroundColor: colors.deal },
  counter: { color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontFamily: fonts.medium, fontSize: 12, letterSpacing: 1, marginTop: 10 },
  how: { marginTop: 34, marginHorizontal: GUTTER + 4, padding: 20, borderWidth: 1, borderColor: 'rgba(130,155,255,0.25)', backgroundColor: 'rgba(15,25,80,0.45)' },
  howTitle: { color: colors.deal, fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 2.4 },
  howBody: { color: 'rgba(255,255,255,0.82)', fontFamily: fonts.body, fontSize: 14, lineHeight: 21, marginTop: 8 },
  cta: { marginTop: 18, backgroundColor: colors.gold, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 2 },
  ctaText: { color: colors.goldInk, fontFamily: fonts.bold, fontSize: 14, letterSpacing: 1.8 },
});
