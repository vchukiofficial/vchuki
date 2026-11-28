import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, Star } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { img } from '@/lib/api';
import { rupee } from '@/lib/pricing';
import type { Product } from '@/lib/types';
import { useAuth } from '@/store/auth';
import { useWishlist } from '@/store/wishlist';
import { colors, fonts } from '@/theme';
import { openProductActions } from './ProductActions';
import { T } from './ui';

/**
 * Retail product card: bordered tile, gold BESTSELLER flag on featured products,
 * rating chip on the photo, then name · price · strike · green "₹X OFF".
 */
export function ProductCard({ product, width }: { product: Product; width: number }) {
  const signedIn = useAuth((s) => !!s.token);
  const saved = useWishlist((s) => s.ids.includes(product._id));
  const toggle = useWishlist((s) => s.toggle);
  const save = product.comparePrice && product.comparePrice > product.basePrice ? product.comparePrice - product.basePrice : 0;
  const photos = (product.images || []).filter(Boolean).slice(0, 5);
  const [shown, setShown] = useState(0);
  const open = () => router.push({ pathname: '/product/[slug]', params: { slug: product.slug } });
  const rated = !!product.reviewCount && !!product.rating;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${product.name}, ${rupee(product.basePrice)}`}
      onPress={open}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        openProductActions(product);
      }}
      delayLongPress={350}
      accessibilityHint="Long-press to share"
      style={({ pressed }) => [st.card, { width, opacity: pressed ? 0.92 : 1 }]}>
      <View style={[st.imageWell, { height: width * 1.42 }]}>
        {photos.length > 1 ? (
          // Swipe through the photos right on the card, like Nobero; the pill shows which one you're on
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(u, i) => `${i}-${u}`}
            onMomentumScrollEnd={(e) => setShown(Math.round(e.nativeEvent.contentOffset.x / width))}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item }) => (
              <Pressable onPress={open} style={{ width, height: width * 1.42 }}>
                <Image source={{ uri: img(item) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} recyclingKey={item} />
              </Pressable>
            )}
          />
        ) : (
          <Image source={{ uri: img(photos[0]) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} recyclingKey={product._id} />
        )}
        {photos.length > 1 && (
          <View style={st.pager} pointerEvents="none">
            {photos.map((_, i) => (
              <View key={i} style={i === shown ? st.pagerOn : st.pagerDot} />
            ))}
          </View>
        )}
        {product.isFeatured && (
          <View style={st.flag}>
            <T style={st.flagText}>BESTSELLER</T>
          </View>
        )}
        <Pressable
          accessibilityLabel={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          hitSlop={8}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            toggle(product._id, signedIn);
          }}
          style={st.heart}>
          <Heart size={16} strokeWidth={1.7} color={saved ? colors.danger : colors.ink} fill={saved ? colors.danger : 'transparent'} />
        </Pressable>
        {rated && (
          <View style={st.rating}>
            <Star size={12} color="#E8A317" fill="#E8A317" />
            <T style={st.ratingText}>
              {product.rating!.toFixed(1)} <T style={{ color: colors.faint, fontSize: 12 }}>|</T> {product.reviewCount}
            </T>
          </View>
        )}
      </View>
      <View style={st.body}>
        <T numberOfLines={1} style={st.name}>
          {product.name}
        </T>
        <View style={st.priceRow}>
          <T style={st.price}>{rupee(product.basePrice)}</T>
          {save > 0 && (
            <>
              <T style={st.strike}>{rupee(product.comparePrice!)}</T>
              <T numberOfLines={1} style={st.save}>{rupee(save)} OFF</T>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  pager: { position: 'absolute', right: 8, bottom: 9, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(40,40,46,0.62)', borderRadius: 8, paddingHorizontal: 5, paddingVertical: 4 },
  pagerOn: { width: 12, height: 4, borderRadius: 2, backgroundColor: colors.white },
  pagerDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.6)' },
  card: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.surface },
  imageWell: { overflow: 'hidden', backgroundColor: colors.sand },
  flag: { position: 'absolute', left: 0, top: 10, backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 5 },
  flagText: { color: colors.goldInk, fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 1.8, lineHeight: 14 },
  heart: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rating: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.glass,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 4,
  },
  ratingText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.brand, lineHeight: 16 },
  body: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 12 },
  name: { fontFamily: fonts.body, fontSize: 15, color: '#4A4E78', lineHeight: 20, letterSpacing: 0.2 },
  // One line, always — every card in a row stays the same height, like Nobero's grid
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'nowrap', columnGap: 5, marginTop: 5, overflow: 'hidden' },
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, fontVariant: ['tabular-nums'] },
  strike: { fontFamily: fonts.body, fontSize: 12, color: colors.faint, textDecorationLine: 'line-through' },
  save: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.save, flexShrink: 1 },
});
