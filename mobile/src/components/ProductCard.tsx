import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, Star } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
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
  const second = product.images?.[1];
  const rated = !!product.reviewCount && !!product.rating;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${product.name}, ${rupee(product.basePrice)}`}
      onPress={() => router.push({ pathname: '/product/[slug]', params: { slug: product.slug } })}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        openProductActions(product);
      }}
      delayLongPress={350}
      accessibilityHint="Long-press to share"
      style={({ pressed }) => [st.card, { width, opacity: pressed ? 0.92 : 1 }]}>
      <View style={[st.imageWell, { height: width * 1.42 }]}>
        <Image
          source={{ uri: img(product.images?.[0]) }}
          placeholder={second ? { uri: img(second) } : undefined}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          recyclingKey={product._id}
        />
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
              <T style={st.save}>{rupee(save)} OFF</T>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, backgroundColor: colors.surface },
  imageWell: { overflow: 'hidden', backgroundColor: colors.sand },
  flag: { position: 'absolute', left: 0, top: 10, backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 5 },
  flagText: { color: colors.goldInk, fontFamily: fonts.medium, fontSize: 10.5, letterSpacing: 1.6, lineHeight: 13 },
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
  ratingText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.inkSoft, lineHeight: 15 },
  body: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 12 },
  name: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, lineHeight: 19 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, marginTop: 5 },
  price: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] },
  strike: { fontFamily: fonts.body, fontSize: 12, color: colors.faint, textDecorationLine: 'line-through' },
  save: { fontFamily: fonts.semibold, fontSize: 12, color: colors.save },
});
