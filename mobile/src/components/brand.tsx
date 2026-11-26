import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronLeft, Heart, Search, ShoppingBag } from 'lucide-react-native';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCartCount } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';
import { colors, fonts, GUTTER } from '@/theme';
import { T, Tap } from './ui';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- static asset, same as the rest of the app
const MARK = require('../../assets/images/logo-mark-dark.png');

/** VCHUKI lock-up: the arch-V mark stacked over a tracked wordmark, in brand indigo. */
export function Logo({ color = colors.brand, size = 1 }: { color?: string; size?: number }) {
  return (
    <View style={{ alignItems: 'center' }} accessibilityRole="image" accessibilityLabel="VCHUKI">
      <Image source={MARK} style={{ width: 26 * size, height: 25 * size }} contentFit="contain" tintColor={color} />
      <T style={{ fontFamily: fonts.semibold, fontSize: 11.5 * size, letterSpacing: 3.2 * size, color, marginTop: 3 * size, lineHeight: 14 * size }}>
        VCHUKI
      </T>
    </View>
  );
}

/** White retail header: logo left, search · saved · bag right. */
export function AppHeader({ title, onBack }: { title?: string; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const bag = useCartCount();
  const saved = useWishlist((s) => s.ids.length);
  return (
    <View style={[s.header, { paddingTop: insets.top + 8 }]}>
      <View style={{ flex: 1, alignItems: 'flex-start', flexDirection: 'row', gap: 4 }}>
        {onBack && (
          <Tap onPress={onBack} accessibilityLabel="Back" hitSlop={8} style={{ marginLeft: -8, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
            <ChevronLeft size={24} color={colors.brand} strokeWidth={1.6} />
          </Tap>
        )}
        {title ? (
          <T numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 22, color: colors.brand, flexShrink: 1, paddingTop: 2 }}>{title}</T>
        ) : (
          <Tap onPress={() => router.navigate('/(tabs)')} accessibilityLabel="VCHUKI home" haptic={false}>
            <Logo />
          </Tap>
        )}
      </View>
      <HeaderIcon label="Search" onPress={() => router.push({ pathname: '/(tabs)/shop', params: { focus: String(Date.now()) } })}>
        <Search size={23} color={colors.brand} strokeWidth={1.6} />
      </HeaderIcon>
      <HeaderIcon label={`Saved, ${saved} items`} onPress={() => router.push('/(tabs)/wishlist')} count={saved}>
        <Heart size={22} color={colors.brand} strokeWidth={1.6} />
      </HeaderIcon>
      <HeaderIcon label={`Bag, ${bag} items`} onPress={() => router.push('/(tabs)/bag')} count={bag}>
        <ShoppingBag size={22} color={colors.brand} strokeWidth={1.6} />
      </HeaderIcon>
    </View>
  );
}

function HeaderIcon({ children, onPress, label, count = 0 }: { children: ReactNode; onPress: () => void; label: string; count?: number }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} accessibilityRole="button" hitSlop={6} style={s.hIcon}>
      {children}
      {count > 0 && (
        <View style={s.hBadge}>
          <T style={{ color: colors.white, fontSize: 9, fontFamily: fonts.bold, lineHeight: 11 }}>{count > 9 ? '9+' : count}</T>
        </View>
      )}
    </Tap>
  );
}

/** Indigo ticker bar — continuously scrolling store promises. */
export function Marquee({ items }: { items: string[] }) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0); // width of ONE copy of the text
  const unit = items.join('     •     ') + '     •     ';
  useEffect(() => {
    if (!w) return;
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, { toValue: -w, duration: w * 22, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [w, x]);
  if (!items.length) return null;
  return (
    <View style={s.marquee} accessibilityRole="text" accessibilityLabel={items.join('. ')}>
      <ScrollView horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
        {/* one text node holding two copies: sliding by exactly one copy's width loops seamlessly */}
        <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: x }] }}>
          <T numberOfLines={1} style={[s.marqueeText, { flexShrink: 0 }]} onLayout={(e) => setW(e.nativeEvent.layout.width / 3)}>
            {unit}
            {unit}
            {unit}
          </T>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/** Nobero-style rotated-square pager dots. */
export function DiamondDots({ count, active, dark }: { count: number; active: number; dark?: boolean }) {
  if (count < 2) return null;
  const on = dark ? colors.white : colors.inkSoft;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 9, paddingVertical: 12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={{
            width: 7,
            height: 7,
            transform: [{ rotate: '45deg' }],
            borderWidth: 1,
            borderColor: on,
            backgroundColor: i === active ? on : 'transparent',
          }}
        />
      ))}
    </View>
  );
}

/** Uppercase retail section head with an optional underlined "View all". */
export function SectionHead({ title, action, onAction, center, eyebrow }: { title: string; action?: string; onAction?: () => void; center?: boolean; eyebrow?: string }) {
  return (
    <View style={[s.sHead, center && { flexDirection: 'column', alignItems: 'center' }]}>
      <View style={center ? { alignItems: 'center' } : { flex: 1 }}>
        {!!eyebrow && <T style={s.eyebrow}>{eyebrow}</T>}
        <T style={[s.sTitle, center && { textAlign: 'center' }]}>{title}</T>
      </View>
      {!!action && (
        <Tap onPress={onAction} hitSlop={10}>
          <T style={s.action}>{action}</T>
        </Tap>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: GUTTER + 4,
    paddingBottom: 10,
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    gap: 4,
  },
  hIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  hBadge: {
    position: 'absolute',
    top: 4,
    right: 3,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: colors.live,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  marquee: { backgroundColor: colors.brand, height: 38, justifyContent: 'center', overflow: 'hidden' },
  marqueeText: { color: colors.white, fontFamily: fonts.medium, fontSize: 13, letterSpacing: 0.3, lineHeight: 18 },
  sHead: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: GUTTER + 4, marginBottom: 16 },
  eyebrow: { fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 3.5, color: colors.muted, marginBottom: 6 },
  sTitle: { fontFamily: fonts.medium, fontSize: 19, letterSpacing: 1.4, color: colors.ink, textTransform: 'uppercase' },
  action: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink, textDecorationLine: 'underline' },
});
