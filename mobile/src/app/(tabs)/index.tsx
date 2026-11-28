import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as WebBrowser from 'expo-web-browser';
import { ChevronDown, ChevronUp, Hand, RotateCcw, Shirt, Star, Truck, Wallet, Wind } from 'lucide-react-native';
import { type ComponentRef, Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { AppHeader, DiamondDots, Marquee, SectionHead } from '@/components/brand';
import { ProductCard } from '@/components/ProductCard';
import { SwipeDeck } from '@/components/SwipeDeck';
import { ErrorState, Skeleton, T, Tap } from '@/components/ui';
import { VipForm, WelcomeVip } from '@/components/VipSignup';
import { img, webUrl } from '@/lib/api';
import { CATEGORIES, categoryName } from '@/lib/catalog';
import { liveOffer, pad, useCountdown } from '@/lib/deal';
import { rupee } from '@/lib/pricing';
import type { ComboOfferDTO, HomeFeed, HomeReview, Product, SfLink, StorefrontDTO } from '@/lib/types';
import { useFetch } from '@/lib/useFetch';
import { useDoubleBackToExit } from '@/lib/useSystemBack';
import { useConfig } from '@/store/config';
import { type RecentItem, useRecent } from '@/store/recent';
import { colors, fonts, GUTTER, TAB_SPACE } from '@/theme';

const { width: W } = Dimensions.get('window');
const HERO_H = Math.round(W * 1.02);
const GAP = 8;
const HALF = (W - GUTTER * 2 - GAP) / 2;

const openShop = (category = '') => router.push({ pathname: '/(tabs)/shop', params: { category } });
const openProduct = (slug: string) => router.push({ pathname: '/product/[slug]', params: { slug } });
/** Where an admin-set banner / editorial link goes inside the app. */
const openLink = ({ linkType, linkValue }: SfLink) => {
  if (linkType === 'category') return openShop(linkValue);
  if (linkType === 'product' && linkValue) return openProduct(linkValue);
  if (linkType === 'deals') return router.navigate('/(tabs)/deals');
  if (linkType === 'url' && linkValue.startsWith('/'))
    return WebBrowser.openBrowserAsync(webUrl(linkValue), { toolbarColor: colors.bg, controlsColor: colors.brand }).catch(() => {});
  return openShop();
};

type Tile = { slug: string; label: string; image?: string };
const DEFAULT_ORDER = ['categoryRail', 'hero', 'dealStrip', 'continue', 'mood', 'categoryGrid', 'service', 'newArrivals', 'mostBought', 'editorial', 'reviews', 'tabbedGrid', 'vip'].map(
  (key) => ({ key, visible: true, title: '' }),
);

export default function Home() {
  const { data, error, loading, refreshing, refresh, reload } = useFetch<HomeFeed>('/api/mobile/home');
  const setConfig = useConfig((s) => s.set);
  const cfg = useConfig((s) => s.config);
  useDoubleBackToExit();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    if (data?.config) setConfig(data.config);
  }, [data, setConfig]);

  const products = useMemo(() => {
    const seen = new Set<string>();
    return [...(data?.featured || []), ...(data?.latest || [])].filter((p) => (seen.has(p._id) ? false : (seen.add(p._id), true)));
  }, [data]);
  const coverFor = (slug: string) => products.find((p) => p.category === slug)?.images?.[0];
  const offer = useMemo(() => liveOffer(data?.comboOffers), [data]);
  const sf: StorefrontDTO | undefined = data?.storefront;
  const tiles: Tile[] = sf?.categoryTiles?.length
    ? sf.categoryTiles.map((t) => ({ slug: t.slug, label: t.label || categoryName(t.slug), image: t.image || coverFor(t.slug) }))
    : CATEGORIES.map((c) => ({ slug: c.slug, label: c.short, image: coverFor(c.slug) }));
  const order = sf?.sections?.length ? sf.sections : DEFAULT_ORDER;
  const title = (key: string) => order.find((o) => o.key === key)?.title || undefined;

  const ticker = useMemo(
    () => [
      ...(data?.config?.announcements?.length ? data.config.announcements : []),
      `Free shipping above ${rupee(cfg.freeShippingThreshold)}`,
      'Cash on delivery across India',
      'Handcrafted in Jodhpur',
    ],
    [data, cfg.freeShippingThreshold],
  );

  // Every home section, keyed the same way as the admin's Storefront → Home sections list.
  const blocks: Record<string, ReactNode> = {
    categoryRail: <CategoryRail tiles={tiles} hasDeal={!!offer} />,
    hero: <HeroCarousel data={data} loading={loading} threshold={cfg.freeShippingThreshold} />,
    dealStrip: offer ? <DealStrip offer={offer} /> : null,
    continue: <ContinueRail title={title('continue')} />,
    mood: <MoodMosaic products={products} title={title('mood')} />,
    categoryGrid: (
      <>
        <CategoryGrid tiles={tiles} bestsellerCover={data?.featured?.[0]?.images?.[0]} newCover={data?.latest?.[0]?.images?.[0]} title={title('categoryGrid')} />
        <Tap onPress={() => openShop()} style={st.allCats}>
          <T style={{ fontFamily: fonts.medium, fontSize: 15, letterSpacing: 1.2, color: colors.ink }}>Show All Categories</T>
          <ChevronDown size={17} color={colors.ink} />
        </Tap>
      </>
    ),
    service: <ServiceBand threshold={cfg.freeShippingThreshold} />,
    newArrivals: <NewArrivals products={data?.latest || []} loading={loading} title={title('newArrivals')} />,
    mostBought: <MostBought products={data?.featured?.length ? data.featured : data?.latest || []} loading={loading} title={title('mostBought')} />,
    editorial: (
      <EditorialBanner
        editorial={sf?.editorial}
        image={sf?.editorial?.image || data?.featured?.[1]?.images?.[0] || data?.latest?.[1]?.images?.[0]}
        threshold={cfg.freeShippingThreshold}
      />
    ),
    reviews: data?.reviews?.length ? <Reviews reviews={data.reviews} title={title('reviews')} /> : null,
    tabbedGrid: <TabbedGrid products={products} loading={loading} />,
    vip: (
      <View style={st.vip}>
        <T style={{ fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 3.5, color: colors.gold }}>THE VIP LIST</T>
        <T style={{ fontFamily: fonts.semibold, fontSize: 22, color: colors.nightText, marginTop: 8, letterSpacing: 0.5 }}>{title('vip') || 'First look at every drop'}</T>
        <T style={{ fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: 'rgba(244,245,251,0.7)', marginTop: 6 }}>
          New colours, restocks and members-only offers. The first 100 get 10% off.
        </T>
        <VipForm source="app-home" dark />
      </View>
    ),
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader />
      {error && !data ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ErrorState message={error} onRetry={reload} />
        </View>
      ) : (
        <ScrollView
          ref={scroller}
          onScroll={(e) => {
            const show = e.nativeEvent.contentOffset.y > 900;
            if (show !== showTop) setShowTop(show);
          }}
          scrollEventThrottle={32}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: TAB_SPACE }}
          stickyHeaderIndices={[0]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.brand} colors={[colors.brand]} />}>
          <Marquee items={ticker} />

          {order
            .filter((o) => o.visible)
            .map((o) => (
              <Fragment key={o.key}>{blocks[o.key]}</Fragment>
            ))}
        </ScrollView>
      )}
      <BackToTop visible={showTop} onPress={() => scroller.current?.scrollTo({ y: 0, animated: true })} />
      <WelcomeVip />
    </View>
  );
}

/** Nobero's floating "back to top" square: fades and lifts in once you've scrolled a few screens. */
function BackToTop({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: visible ? 1 : 0, useNativeDriver: true, friction: 8, tension: 90 }).start();
  }, [visible, a]);
  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[st.toTop, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
      <Tap onPress={onPress} accessibilityLabel="Back to top" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronUp size={24} color={colors.brand} strokeWidth={2} />
      </Tap>
    </Animated.View>
  );
}

/* ───────────────────────── Category rail (top) ───────────────────────── */

function CategoryRail({ tiles, hasDeal }: { tiles: Tile[]; hasDeal: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 18, gap: 18 }}>
      {hasDeal && (
        <Tap onPress={() => router.navigate('/(tabs)/deals')} style={st.railItem} accessibilityLabel="Live deal">
          <View style={[st.railImg, { backgroundColor: colors.dealBg, alignItems: 'center', justifyContent: 'center' }]}>
            <T style={{ color: colors.deal, fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1 }}>LIVE</T>
            <T style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 18, letterSpacing: 1 }}>DEAL</T>
          </View>
          <T style={st.railLabel}>Deals</T>
        </Tap>
      )}
      {tiles.map((c) => (
        <Tap key={c.slug} onPress={() => openShop(c.slug)} style={st.railItem} accessibilityLabel={c.label}>
          <View style={st.railImg}>
            {!!c.image && <Image source={{ uri: img(c.image) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
          </View>
          <T style={st.railLabel} numberOfLines={1}>
            {c.label}
          </T>
        </Tap>
      ))}
    </ScrollView>
  );
}

/* ───────────────────────── Hero banner carousel ───────────────────────── */

type Slide = { key: string; image?: string; video?: string; kicker: string; title: string; sub: string; cta: string; category?: string; go?: () => void };

const CATEGORY_COPY: Record<string, { kicker: string; title: string; sub: string }> = {
  'linen-full-sleeve': { kicker: 'NEW SEASON', title: 'LINEN\nFULL SLEEVE', sub: 'Breathable cotton-linen · Made in Jodhpur' },
  'linen-half-sleeve': { kicker: 'SUMMER READY', title: 'HALF\nSLEEVE', sub: 'Light, airy, cut for Indian summers' },
  'kurta-full-sleeve': { kicker: 'THE FESTIVE EDIT', title: 'SHORT\nKURTAS', sub: 'Festive, quietly' },
  'kurta-half-sleeve': { kicker: 'EVERYDAY ETHNIC', title: 'KURTA\nHALF SLEEVE', sub: 'Ethnic ease for every day' },
};

function HeroCarousel({ data, loading, threshold }: { data: HomeFeed | null; loading: boolean; threshold: number }) {
  const slides = useMemo<Slide[]>(() => {
    const banners = data?.storefront?.heroBanners || [];
    if (banners.length) {
      return banners.map((b) => ({ key: b.id, image: b.image, kicker: b.kicker, title: b.title, sub: b.subtitle, cta: b.ctaLabel || 'SHOP NOW', go: () => openLink(b) }));
    }
    const all = [...(data?.featured || []), ...(data?.latest || [])];
    const out: Slide[] = [
      {
        key: 'brand',
        video: data?.heroVideos?.[0]?.url,
        image: all[0]?.images?.[0],
        kicker: "INDIA'S LINEN, FROM JODHPUR",
        title: 'LINEN THAT\nBREATHES',
        sub: `Shirts & short kurtas · Free shipping above ${rupee(threshold)}`,
        cta: 'SHOP NOW',
      },
    ];
    for (const c of CATEGORIES) {
      const p = all.find((x) => x.category === c.slug);
      if (p?.images?.[0]) out.push({ key: c.slug, image: p.images[1] || p.images[0], category: c.slug, cta: 'SHOP NOW', ...CATEGORY_COPY[c.slug] });
    }
    return out;
  }, [data, threshold]);

  const x = useRef(new Animated.Value(0)).current;
  const list = useRef<FlatList<Slide>>(null);
  const [active, setActive] = useState(0);
  const paused = useRef(false);
  const activeRef = useRef(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => {
      if (paused.current) return;
      const next = (activeRef.current + 1) % slides.length;
      activeRef.current = next;
      list.current?.scrollToOffset({ offset: next * W, animated: true });
      setActive(next);
    }, 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  if (loading && !data) return <Skeleton style={{ width: W, height: HERO_H, borderRadius: 0 }} />;

  return (
    <View>
      <Animated.FlatList
        ref={list as any}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.key}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => (paused.current = true)}
        onMomentumScrollEnd={(e) => {
          paused.current = false;
          activeRef.current = Math.round(e.nativeEvent.contentOffset.x / W);
          setActive(activeRef.current);
        }}
        getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })}
        renderItem={({ item, index }) => <HeroSlide slide={item} index={index} x={x} />}
      />
      <DiamondDots count={slides.length} active={active} />
    </View>
  );
}

function HeroSlide({ slide, index, x }: { slide: Slide; index: number; x: Animated.Value }) {
  const range = [(index - 1) * W, index * W, (index + 1) * W];
  const imgShift = x.interpolate({ inputRange: range, outputRange: [-W * 0.12, 0, W * 0.12], extrapolate: 'clamp' });
  const textShift = x.interpolate({ inputRange: range, outputRange: [W * 0.35, 0, -W * 0.35], extrapolate: 'clamp' });
  const textFade = x.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' });

  return (
    <Tap haptic={false} onPress={() => (slide.go ? slide.go() : openShop(slide.category))} style={{ width: W, height: HERO_H, overflow: 'hidden', backgroundColor: colors.night }} accessibilityLabel={`${slide.title.replace('\n', ' ')}. ${slide.cta}`}>
      <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: -W * 0.12, width: W * 1.24, transform: [{ translateX: imgShift }] }}>
        {!!slide.image && <Image source={{ uri: img(slide.image) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />}
        {!!slide.video && <HeroVideo url={slide.video} />}
      </Animated.View>
      <LinearGradient colors={['rgba(8,10,30,0.72)', 'rgba(8,10,30,0.25)', 'rgba(8,10,30,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', 'rgba(8,10,30,0.45)']} locations={[0.6, 1]} style={StyleSheet.absoluteFill} />

      <View style={st.stamp}>
        <T style={st.stampSmall}>HAND</T>
        <T style={st.stampBig}>MADE</T>
        <T style={st.stampSmall}>JODHPUR</T>
      </View>

      <Animated.View style={[st.heroCopy, { opacity: textFade, transform: [{ translateX: textShift }] }]}>
        <T style={st.heroKicker}>{slide.kicker}</T>
        <T style={st.heroTitle}>{slide.title}</T>
        <View style={st.heroRule} />
        <T style={st.heroSub}>{slide.sub}</T>
        <View style={st.heroCta}>
          <T style={{ fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1.2, color: colors.goldInk, lineHeight: 16 }}>{slide.cta}</T>
        </View>
      </Animated.View>
    </Tap>
  );
}

function HeroVideo({ url }: { url: string }) {
  const player = useVideoPlayer(img(url)!, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

/* ───────────────────────── Live deal strip ───────────────────────── */

function DealStrip({ offer }: { offer: ComboOfferDTO }) {
  const left = useCountdown(offer.validTo);
  if (left.done) return null;
  const clock = left.days > 0 ? `${left.days}d ${pad(left.hours)}h ${pad(left.minutes)}m` : `${pad(left.hours)}:${pad(left.minutes)}:${pad(left.seconds)}`;
  return (
    <Tap onPress={() => router.navigate('/(tabs)/deals')} style={st.dealStrip} accessibilityLabel={`${offer.title}, ends in ${clock}`}>
      <LinearGradient colors={[colors.dealBg2, colors.dealBg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={st.livePill}>
        <T style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.6, lineHeight: 13 }}>● LIVE</T>
      </View>
      <View style={{ flex: 1 }}>
        <T numberOfLines={1} style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 0.6 }}>
          {offer.title.toUpperCase()} · {offer.discount}% OFF
        </T>
        <T style={{ color: 'rgba(255,255,255,0.6)', fontFamily: fonts.medium, fontSize: 11.5, marginTop: 2 }}>Ends in</T>
      </View>
      <T style={{ color: colors.deal, fontFamily: fonts.bold, fontSize: 20, fontVariant: ['tabular-nums'] }}>{clock}</T>
    </Tap>
  );
}

/* ───────────────────────── Continue where you left ───────────────────────── */

function ContinueRail({ title }: { title?: string }) {
  const items = useRecent((s) => s.items);
  if (!items.length) return null;
  const w = W * 0.29;
  return (
    <View style={{ marginTop: 26 }}>
      <SectionHead title={title || 'Continue where you left'} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 1 }}>
        {items.map((p: RecentItem) => (
          <Tap key={p._id} onPress={() => openProduct(p.slug)} style={{ width: w, height: w * 1.48, backgroundColor: colors.sand }} accessibilityLabel={`${p.name}, ${rupee(p.basePrice)}`}>
            {!!p.image && <Image source={{ uri: img(p.image) }} style={StyleSheet.absoluteFill} contentFit="cover" />}
            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} locations={[0.6, 1]} style={StyleSheet.absoluteFill} />
            <T style={{ position: 'absolute', left: 10, bottom: 10, color: colors.white, fontFamily: fonts.semibold, fontSize: 16 }}>{rupee(p.basePrice)}</T>
          </Tap>
        ))}
      </ScrollView>
    </View>
  );
}

/* ───────────────────────── Match the mood (fabric mosaic) ───────────────────────── */

const ZOOMS = [
  { s: 2.1, pos: { top: '18%', left: '50%' } },
  { s: 1.8, pos: { top: '30%', left: '30%' } },
  { s: 2.4, pos: { top: '85%', left: '55%' } },
  { s: 1.9, pos: { top: '35%', left: '15%' } },
  null, // centre: the product itself
  { s: 2.6, pos: { top: '60%', left: '50%' } },
  { s: 2.2, pos: { top: '50%', left: '80%' } },
  { s: 2.0, pos: { top: '95%', left: '40%' } },
] as const;

function MoodMosaic({ products, title }: { products: Product[]; title?: string }) {
  const pages = useMemo(() => {
    const out: { slug: string; name: string; hero: string; tiles: string[] }[] = [];
    for (const c of CATEGORIES) {
      const ps = products.filter((p) => p.category === c.slug && p.images?.length);
      if (!ps.length) continue;
      const pool = [...new Set(ps.flatMap((p) => p.images))];
      const tiles = Array.from({ length: 8 }, (_, i) => pool[i % pool.length]);
      out.push({ slug: c.slug, name: c.name, hero: ps[0].images[0], tiles });
    }
    return out;
  }, [products]);
  const [active, setActive] = useState(0);
  if (!pages.length) return null;
  const tile = W / 3;

  return (
    <View style={{ marginTop: 30 }}>
      <SectionHead title={title || 'Match the mood'} />
      <FlatList
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.slug}
        onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / W))}
        renderItem={({ item }) => (
          <View style={{ width: W, flexDirection: 'row', flexWrap: 'wrap' }}>
            {ZOOMS.map((z, i) =>
              z ? (
                <Tap key={i} haptic={false} onPress={() => openShop(item.slug)} style={{ width: tile, height: tile, overflow: 'hidden', backgroundColor: colors.sand }}>
                  <Image source={{ uri: img(item.tiles[i]) }} style={[StyleSheet.absoluteFill, { transform: [{ scale: z.s }] }]} contentFit="cover" contentPosition={z.pos as any} />
                </Tap>
              ) : (
                <Tap key={i} haptic={false} onPress={() => openShop(item.slug)} style={{ width: tile, height: tile, backgroundColor: colors.white, padding: 10 }}>
                  <Image source={{ uri: img(item.hero) }} style={{ flex: 1 }} contentFit="contain" />
                </Tap>
              ),
            )}
            <Tap onPress={() => openShop(item.slug)} style={{ width: tile, height: tile, justifyContent: 'center', paddingHorizontal: 14 }}>
              <T style={{ fontFamily: fonts.body, fontSize: 19, lineHeight: 25, color: colors.ink, letterSpacing: 0.4 }}>{item.name.replace('Linen ', 'Linen\n').replace('Short Kurta ', 'Short Kurta\n')}</T>
              <T style={{ fontFamily: fonts.medium, fontSize: 13.5, color: colors.ink, textDecorationLine: 'underline', marginTop: 8 }}>View all</T>
            </Tap>
          </View>
        )}
      />
      <DiamondDots count={pages.length} active={active} />
    </View>
  );
}

/* ───────────────────────── Shop by category grid ───────────────────────── */

function CategoryGrid({ tiles, bestsellerCover, newCover, title }: { tiles: Tile[]; bestsellerCover?: string; newCover?: string; title?: string }) {
  const items = [
    ...tiles.map((c) => ({ key: c.slug, label: c.label, image: c.image, onPress: () => openShop(c.slug) })),
    { key: 'best', label: 'Bestsellers', image: bestsellerCover, onPress: () => openShop() },
    { key: 'new', label: 'New In', image: newCover, onPress: () => openShop() },
  ];
  const w = (W - GUTTER * 2 - 16) / 3;
  return (
    <View style={{ marginTop: 20 }}>
      <SectionHead title={title || 'Shop by category'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: GUTTER, columnGap: 8, rowGap: 22 }}>
        {items.map((it) => (
          <Tap key={it.key} onPress={it.onPress} style={{ width: w, alignItems: 'center' }} accessibilityLabel={it.label}>
            <View style={{ width: w, height: w * 1.05, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.sand }}>
              {!!it.image && <Image source={{ uri: img(it.image) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
            </View>
            <T numberOfLines={1} style={{ marginTop: 10, fontFamily: fonts.body, fontSize: 15, color: colors.ink }}>
              {it.label}
            </T>
          </Tap>
        ))}
      </View>
    </View>
  );
}

/* ───────────────────────── Service band ───────────────────────── */

function ServiceBand({ threshold }: { threshold: number }) {
  const items = [
    { Icon: Wallet, label: 'Cash on\nDelivery' },
    { Icon: Truck, label: `Free Shipping\nabove ${rupee(threshold)}` },
    { Icon: RotateCcw, label: 'Easy\nReturns' },
  ];
  return (
    <View style={st.band}>
      {items.map(({ Icon, label }, i) => (
        <View key={i} style={[st.bandItem, i > 0 && { borderLeftWidth: 1, borderColor: '#D8D8DE' }]}>
          <Icon size={24} color={colors.inkSoft} strokeWidth={1.3} />
          <T style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.ink }}>{label}</T>
        </View>
      ))}
    </View>
  );
}

/* ───────────────────────── New arrivals — swipe stack ───────────────────────── */

const DECK_W = W * 0.62;
const DECK_H = DECK_W * 1.38;

function NewArrivals({ products, loading, title }: { products: Product[]; loading: boolean; title?: string }) {
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [i, fade]);
  const items = products.slice(0, 8);
  if (loading && !items.length) return <Skeleton style={{ marginTop: 34, alignSelf: 'center', width: DECK_W, height: DECK_H }} />;
  if (!items.length) return null;
  const p = items[Math.min(i, items.length - 1)];
  const save = p.comparePrice && p.comparePrice > p.basePrice ? p.comparePrice : 0;

  return (
    <View style={{ marginTop: 32 }}>
      <SectionHead title={title || 'New arrivals'} action="View all" onAction={() => openShop()} />
      <SwipeDeck
        items={items}
        mode="stack"
        cardW={DECK_W}
        cardH={DECK_H}
        keyOf={(x) => x._id}
        label={(x) => `${x.name}, ${rupee(x.basePrice)}`}
        onIndexChange={setI}
        onPress={(x) => openProduct(x.slug)}
        renderCard={(x) => (
          <View style={{ flex: 1, backgroundColor: '#E9E9EE', borderWidth: 1, borderColor: '#D6D6DD', overflow: 'hidden' }}>
            <Image source={{ uri: img(x.images?.[0]) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={x._id} />
            <View style={st.newTag}>
              <T style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 10.5, letterSpacing: 1.6, lineHeight: 13 }}>NEW</T>
            </View>
          </View>
        )}
      />
      <Animated.View style={{ alignItems: 'center', marginTop: 14, paddingHorizontal: GUTTER * 2, opacity: fade }}>
        <T numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: 17, color: colors.ink }}>
          {p.name}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
          <T style={{ fontFamily: fonts.bold, fontSize: 19, color: colors.ink }}>{rupee(p.basePrice)}</T>
          {!!save && <T style={{ fontSize: 14, color: colors.faint, textDecorationLine: 'line-through' }}>{rupee(save)}</T>}
        </View>
      </Animated.View>
      <DiamondDots count={items.length} active={i} />
    </View>
  );
}

/* ───────────────────────── Most bought — paged pairs ───────────────────────── */

function MostBought({ products, loading, title }: { products: Product[]; loading: boolean; title?: string }) {
  const pages = useMemo(() => {
    const out: Product[][] = [];
    for (let k = 0; k < Math.min(products.length, 8); k += 2) out.push(products.slice(k, k + 2));
    return out;
  }, [products]);
  const [active, setActive] = useState(0);
  return (
    <View style={{ marginTop: 30 }}>
      <SectionHead title={title || 'Most bought'} action="View all" onAction={() => openShop()} />
      {loading && !pages.length ? (
        <View style={{ flexDirection: 'row', gap: GAP, paddingHorizontal: GUTTER }}>
          <Skeleton style={{ width: HALF, height: HALF * 1.42 + 64 }} />
          <Skeleton style={{ width: HALF, height: HALF * 1.42 + 64 }} />
        </View>
      ) : (
        <FlatList
          data={pages}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(pg) => pg[0]._id}
          onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item }) => (
            <View style={{ width: W, flexDirection: 'row', gap: GAP, paddingHorizontal: GUTTER }}>
              {item.map((p) => (
                <ProductCard key={p._id} product={p} width={HALF} />
              ))}
            </View>
          )}
        />
      )}
      <DiamondDots count={pages.length} active={active} />
    </View>
  );
}

/* ───────────────────────── Editorial banner ───────────────────────── */

function EditorialBanner({ image, threshold, editorial }: { image?: string; threshold: number; editorial?: StorefrontDTO['editorial'] }) {
  const e = editorial;
  const perks = [
    { Icon: Wind, label: 'Breathable\nCotton-Linen' },
    { Icon: Hand, label: 'Hand-finished\nin Jodhpur' },
    { Icon: Shirt, label: `Free shipping\nabove ${rupee(threshold)}` },
  ];
  return (
    <View style={{ marginTop: 34 }}>
      <Tap haptic={false} onPress={() => (e ? openLink(e) : openShop())} style={{ height: W * 1.0, backgroundColor: '#E9DFD2', overflow: 'hidden' }} accessibilityLabel={`${(e?.title || 'Linen edit').replace('\n', ' ')}. ${e?.ctaLabel || 'Explore now'}`}>
        {!!image && <Image source={{ uri: img(image) }} style={[StyleSheet.absoluteFill, { right: W * 0.38 }]} contentFit="cover" transition={300} />}
        <LinearGradient colors={['rgba(233,223,210,0)', 'rgba(233,223,210,1)']} start={{ x: 0.38, y: 0.5 }} end={{ x: 0.62, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', right: GUTTER + 6, top: W * 0.2, width: W * 0.4 }}>
          <T style={{ fontFamily: fonts.medium, fontSize: 13, letterSpacing: 3.4, color: '#3B2C20' }}>{e?.kicker || 'SHOP THE'}</T>
          <T style={{ fontFamily: fonts.condensedHeavy, fontSize: 58, lineHeight: 56, color: '#3B2C20', letterSpacing: 0, marginTop: 6 }}>{e?.title || 'LINEN\nEDIT'}</T>
          <View style={{ height: 1, backgroundColor: '#3B2C20', width: '85%', marginTop: 14 }} />
          <T style={{ fontFamily: fonts.body, fontSize: 14.5, lineHeight: 22, color: '#4A3A2E', marginTop: 12 }}>{e?.body || 'Cut for Indian summers.\nWorn all day.'}</T>
          <T style={{ fontFamily: fonts.medium, fontSize: 16, color: '#3B2C20', textDecorationLine: 'underline', marginTop: 16 }}>{e?.ctaLabel || 'Explore Now'}</T>
        </View>
      </Tap>
      <View style={st.perks}>
        {perks.map(({ Icon, label }) => (
          <View key={label} style={{ flex: 1, alignItems: 'center' }}>
            <View style={st.perkIcon}>
              <Icon size={26} color={colors.ink} strokeWidth={1.3} />
            </View>
            <T style={{ marginTop: 10, textAlign: 'center', fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.ink }}>{label}</T>
          </View>
        ))}
      </View>
      <Tap onPress={() => WebBrowser.openBrowserAsync(webUrl('/about'), { toolbarColor: colors.bg, controlsColor: colors.brand }).catch(() => {})} style={{ alignSelf: 'center', marginTop: 4 }}>
        <T style={{ fontFamily: fonts.medium, fontSize: 13.5, color: colors.brand, textDecorationLine: 'underline' }}>Read our story</T>
      </Tap>
    </View>
  );
}

/* ───────────────────────── Reviews ───────────────────────── */

function Reviews({ reviews, title }: { reviews: HomeReview[]; title?: string }) {
  return (
    <View style={{ marginTop: 40 }}>
      <SectionHead center eyebrow="LOVED BY CUSTOMERS" title={title || 'Worn. Tested. Trusted.'} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={W * 0.8 + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12 }}>
        {reviews.map((r) => (
          <Tap key={r._id} haptic={false} onPress={() => r.product?.slug && openProduct(r.product.slug)} style={st.review}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                {!!r.product?.category && (
                  <View style={st.reviewTag}>
                    <T style={{ color: colors.white, fontFamily: fonts.medium, fontSize: 12, lineHeight: 15 }}>{categoryName(r.product.category)}</T>
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: 4, marginTop: 14 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={14} color={colors.white} fill={n <= r.rating ? colors.white : 'transparent'} strokeWidth={1.4} />
                  ))}
                </View>
                <T numberOfLines={2} style={{ color: colors.white, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 14 }}>
                  {r.comment || `Loved my ${r.product?.name || 'VCHUKI piece'}.`}
                </T>
                <T style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.body, fontSize: 13.5, textDecorationLine: 'underline', marginTop: 10 }}>Read more</T>
              </View>
              {!!r.images?.[0] && (
                <View style={{ width: 62, height: 74, marginTop: 30 }}>
                  <View style={[st.reviewPhoto, { transform: [{ rotate: '8deg' }], opacity: 0.6 }]} />
                  <Image source={{ uri: img(r.images[0]) }} style={[st.reviewPhoto, { transform: [{ rotate: '-3deg' }] }]} contentFit="cover" />
                </View>
              )}
            </View>
            <T style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.body, fontSize: 14, marginTop: 'auto', paddingTop: 18 }}>
              - {r.userName}
              {r.verifiedPurchase ? '  ·  Verified buyer' : ''}
            </T>
          </Tap>
        ))}
      </ScrollView>
    </View>
  );
}

/* ───────────────────────── Tabbed product grid ───────────────────────── */

function TabbedGrid({ products, loading }: { products: Product[]; loading: boolean }) {
  const tabs = [{ slug: '', label: 'ALL' }, ...CATEGORIES.map((c) => ({ slug: c.slug, label: c.short.toUpperCase() }))].filter(
    (t) => !t.slug || products.some((p) => p.category === t.slug),
  );
  const [tab, setTab] = useState('');
  const shown = (tab ? products.filter((p) => p.category === tab) : products).slice(0, 6);

  return (
    <View style={{ marginTop: 40 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER + 4, gap: 26 }}>
        {tabs.map((t) => (
          <Tap key={t.label} haptic onPress={() => setTab(t.slug)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.slug }}>
            <T style={{ fontFamily: fonts.body, fontSize: 19, letterSpacing: 1.2, color: tab === t.slug ? colors.ink : colors.muted }}>{t.label}</T>
            <View style={{ height: 2, marginTop: 8, backgroundColor: tab === t.slug ? colors.ink : 'transparent', width: '55%' }} />
          </Tap>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: GUTTER, marginTop: 18 }}>
        {loading && !shown.length
          ? [0, 1, 2, 3].map((k) => <Skeleton key={k} style={{ width: HALF, height: HALF * 1.42 + 64 }} />)
          : shown.map((p) => <ProductCard key={p._id} product={p} width={HALF} />)}
      </View>
      <Tap onPress={() => openShop(tab)} style={st.viewAll}>
        <T style={{ fontFamily: fonts.semibold, fontSize: 13.5, letterSpacing: 1.6, color: colors.brand }}>VIEW ALL {tab ? categoryName(tab).toUpperCase() : 'PRODUCTS'}</T>
      </Tap>
    </View>
  );
}

const st = StyleSheet.create({
  toTop: { position: 'absolute', right: 14, bottom: TAB_SPACE + 4, width: 48, height: 48, borderRadius: 6, backgroundColor: colors.white, shadowColor: '#0B0F2E', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  railItem: { alignItems: 'center', width: 82 },
  railImg: { width: 82, height: 92, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.sand },
  railLabel: { marginTop: 8, fontFamily: fonts.body, fontSize: 14.5, color: colors.ink },
  stamp: {
    position: 'absolute',
    top: 18,
    right: 18,
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: colors.gold,
    backgroundColor: 'rgba(30,35,80,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-10deg' }],
  },
  stampSmall: { color: colors.gold, fontFamily: fonts.semibold, fontSize: 8.5, letterSpacing: 1.8, lineHeight: 11 },
  stampBig: { color: colors.white, fontFamily: fonts.bold, fontSize: 17, letterSpacing: 1, lineHeight: 20 },
  heroCopy: { position: 'absolute', left: GUTTER + 8, bottom: 36, width: W * 0.68 },
  heroKicker: { color: colors.white, fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 2.4 },
  heroTitle: { color: colors.white, fontFamily: fonts.condensedHeavy, fontSize: 52, lineHeight: 52, letterSpacing: 0.2, marginTop: 6 },
  heroRule: { height: 2, width: 48, backgroundColor: colors.gold, marginTop: 14 },
  heroSub: { color: 'rgba(255,255,255,0.88)', fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19, marginTop: 10 },
  heroCta: { alignSelf: 'flex-start', marginTop: 18, backgroundColor: colors.gold, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  dealStrip: { marginHorizontal: GUTTER, marginTop: 8, height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12, overflow: 'hidden', borderRadius: 4 },
  livePill: { backgroundColor: colors.live, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 2 },
  allCats: {
    marginTop: 32,
    marginHorizontal: W * 0.22,
    height: 50,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  band: { flexDirection: 'row', backgroundColor: colors.sand, marginTop: 26, paddingVertical: 20 },
  bandItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 6 },
  newTag: { position: 'absolute', top: 12, left: 0, backgroundColor: colors.brand, paddingHorizontal: 9, paddingVertical: 4 },
  perks: { flexDirection: 'row', backgroundColor: '#F4EFE9', paddingVertical: 22, paddingHorizontal: GUTTER, marginBottom: 14 },
  perkIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#E6D6C4', alignItems: 'center', justifyContent: 'center' },
  review: { width: W * 0.8, minHeight: 250, backgroundColor: colors.review, padding: 20 },
  reviewTag: { alignSelf: 'flex-start', backgroundColor: '#3A3A40', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 3 },
  reviewPhoto: { position: 'absolute', width: 56, height: 68, borderWidth: 2, borderColor: colors.white, backgroundColor: '#555' },
  viewAll: { marginTop: 24, marginHorizontal: GUTTER, height: 50, borderWidth: 1, borderColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  vip: { marginTop: 40, marginHorizontal: GUTTER, backgroundColor: colors.night, padding: 24, borderRadius: 4 },
});
