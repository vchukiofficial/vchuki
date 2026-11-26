import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Tabs } from 'expo-router/tabs';
import { Compass, Flame, Home, ShoppingBag, User } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from '@/components/ui';
import { useCartCount } from '@/store/cart';
import { colors, fonts } from '@/theme';

/** Visible tabs, in order. `wishlist` stays a route (opened from the header heart) but has no tab. */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- static asset, same as the rest of the app
const MARK = require('../../../assets/images/logo-mark-dark.png');

const TABS = {
  index: { Icon: Home, label: 'HOME' },
  shop: { Icon: Compass, label: 'CATEGORIES' },
  deals: { Icon: Flame, label: 'DEALS' },
  account: { Icon: User, label: 'ACCOUNT' },
  bag: { Icon: ShoppingBag, label: 'CART' },
} as const;
type TabName = keyof typeof TABS;

function TabBar({ state, emitter, navigateToTab }: any) {
  const insets = useSafeAreaInsets();
  const bag = useCartCount();
  const visible = state.routes.filter((r: any) => r.name in TABS);
  const activeName = state.routes[state.index]?.name;
  const activeIdx = Math.max(0, visible.findIndex((r: any) => r.name === activeName));
  const slide = useRef(new Animated.Value(activeIdx)).current;
  const [barW, setBarW] = useState(0);

  useEffect(() => {
    Animated.spring(slide, { toValue: activeIdx, useNativeDriver: true, friction: 9, tension: 90 }).start();
  }, [activeIdx, slide]);

  const onDeals = activeName === 'deals';

  return (
    <View
      style={[st.wrap, { paddingBottom: Math.max(insets.bottom, 8) }, onDeals && { backgroundColor: colors.dealBg, borderColor: 'rgba(130,155,255,0.2)' }]}
      onLayout={(e) => setBarW(e.nativeEvent.layout.width)}>
      {/* sliding indicator on the top edge */}
      {activeName in TABS && (
        <Animated.View
          style={[
            st.indicator,
            {
              width: `${100 / visible.length}%`,
              backgroundColor: onDeals ? colors.deal : colors.brand,
              transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, barW / visible.length] }) }],
            },
          ]}
        />
      )}
      <View style={st.row}>
        {visible.map((route: any) => {
          const name = route.name as TabName;
          const { Icon, label } = TABS[name];
          const focused = activeName === name;
          const tint = onDeals ? (focused ? colors.white : 'rgba(255,255,255,0.45)') : focused ? colors.brand : colors.muted;
          const isDeals = name === 'deals';
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={name === 'bag' && bag ? `Cart, ${bag} items` : label}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}
              style={st.tab}>
              <View>
                {name === 'index' ? (
                  <Image source={MARK} style={{ width: 24, height: 23 }} contentFit="contain" tintColor={tint} />
                ) : isDeals ? (
                  <Flame size={26} strokeWidth={1.4} color={onDeals ? colors.deal : colors.brand} fill={colors.gold} />
                ) : (
                  <Icon size={23} strokeWidth={focused ? 1.7 : 1.3} color={tint} />
                )}
                {name === 'bag' && bag > 0 && (
                  <View style={st.badge}>
                    <T style={{ color: colors.white, fontSize: 9, fontFamily: fonts.bold, lineHeight: 11 }}>{bag > 9 ? '9+' : bag}</T>
                  </View>
                )}
              </View>
              <T style={{ marginTop: 5, fontSize: 10.5, letterSpacing: 0.6, color: tint, fontFamily: focused ? fonts.semibold : fonts.medium, lineHeight: 13 }}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs backBehavior="history" tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="deals" />
      <Tabs.Screen name="account" />
      <Tabs.Screen name="bag" />
      <Tabs.Screen name="wishlist" />
    </Tabs>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.bar, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  indicator: { position: 'absolute', top: -1, left: 0, height: 2 },
  row: { flexDirection: 'row', paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.live,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
});
