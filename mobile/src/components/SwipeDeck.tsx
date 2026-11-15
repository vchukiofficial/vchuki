import * as Haptics from 'expo-haptics';
import { type ReactNode, useRef } from 'react';
import { Animated, Dimensions, Pressable, StyleSheet, View } from 'react-native';
import { shadow } from '@/theme';

const { width: SCREEN_W } = Dimensions.get('window');

/**
 * Swipeable card deck, driven by one native-thread scroll value.
 *
 * A transparent paging ScrollView sits on top and owns the gesture (so momentum, paging and
 * accessibility come for free); every card underneath is absolutely positioned and reads its
 * transform from `rel` = how many pages it is away from the front. That keeps the animation at
 * 60fps on low-end Android without a gesture library.
 *
 *  stack     — cards pile up behind the front one (offset up-right, slightly smaller);
 *              a swiped card slides left and parks as a sliver at the edge.
 *  coverflow — cards sit side by side; neighbours shrink, dim and turn toward the centre.
 */
export function SwipeDeck<T>({
  items,
  mode,
  cardW,
  cardH,
  renderCard,
  onPress,
  onIndexChange,
  keyOf,
  label,
}: {
  items: T[];
  mode: 'stack' | 'coverflow';
  cardW: number;
  cardH: number;
  renderCard: (item: T, index: number) => ReactNode;
  onPress?: (item: T, index: number) => void;
  onIndexChange?: (index: number) => void;
  keyOf: (item: T, index: number) => string;
  label: (item: T) => string;
}) {
  const W = SCREEN_W;
  const x = useRef(new Animated.Value(0)).current;
  const last = useRef(0);
  const lift = mode === 'stack' ? 30 : 0; // headroom for the pile peeking above
  const height = cardH + lift + (mode === 'stack' ? 16 : 24);
  const left = (W - cardW) / 2;

  const styleFor = (i: number) => {
    // rel: 3,2,1 (still to come) · 0 (front) · -1,-2 (already swiped)
    const inputRange = [(i - 3) * W, (i - 2) * W, (i - 1) * W, i * W, (i + 1) * W, (i + 2) * W];
    if (mode === 'stack') {
      const park = -(cardW * 0.5 + cardW * 0.45 + 14);
      return {
        zIndex: items.length - i,
        opacity: x.interpolate({ inputRange, outputRange: [0, 0.75, 1, 1, 0.55, 0], extrapolate: 'clamp' }),
        transform: [
          { translateX: x.interpolate({ inputRange, outputRange: [42, 28, 14, 0, park, park * 1.8], extrapolate: 'clamp' }) },
          { translateY: x.interpolate({ inputRange, outputRange: [-30, -20, -10, 0, 0, 0], extrapolate: 'clamp' }) },
          { scale: x.interpolate({ inputRange, outputRange: [0.9, 0.93, 0.965, 1, 0.9, 0.85], extrapolate: 'clamp' }) },
          { rotate: x.interpolate({ inputRange, outputRange: ['0deg', '0deg', '0deg', '0deg', '-3deg', '-6deg'], extrapolate: 'clamp' }) },
        ],
      };
    }
    const step = cardW * 0.5 + cardW * 0.86 * 0.5 + 14;
    return {
      zIndex: 1,
      opacity: x.interpolate({ inputRange, outputRange: [0, 0.35, 0.6, 1, 0.6, 0.35], extrapolate: 'clamp' }),
      transform: [
        { perspective: 900 },
        { translateX: x.interpolate({ inputRange, outputRange: [3 * step, 2 * step, step, 0, -step, -2 * step], extrapolate: 'clamp' }) },
        { scale: x.interpolate({ inputRange, outputRange: [0.8, 0.82, 0.86, 1, 0.86, 0.82], extrapolate: 'clamp' }) },
        { rotateY: x.interpolate({ inputRange, outputRange: ['-24deg', '-20deg', '-14deg', '0deg', '14deg', '20deg'], extrapolate: 'clamp' }) },
      ],
    };
  };

  return (
    <View style={{ height, width: W }}>
      {items.map((item, i) => (
        <Animated.View
          key={keyOf(item, i)}
          pointerEvents="none"
          style={[
            { position: 'absolute', top: lift, left, width: cardW, height: cardH },
            mode === 'stack' && shadow.card,
            styleFor(i),
          ]}>
          {renderCard(item, i)}
        </Animated.View>
      ))}
      <Animated.ScrollView
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFill}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
          useNativeDriver: true,
          listener: (e: any) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / W);
            if (i !== last.current && i >= 0 && i < items.length) {
              last.current = i;
              Haptics.selectionAsync().catch(() => {});
              onIndexChange?.(i);
            }
          },
        })}>
        {items.map((item, i) => (
          <Pressable
            key={keyOf(item, i)}
            accessibilityRole="link"
            accessibilityLabel={label(item)}
            onPress={() => onPress?.(item, i)}
            style={{ width: W, height }}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}
