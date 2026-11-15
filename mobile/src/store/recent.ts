import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Product } from '@/lib/types';

/** "Continue where you left" — the last products opened on this phone (newest first). */
export type RecentItem = Pick<Product, '_id' | 'slug' | 'name' | 'basePrice' | 'comparePrice' | 'category'> & { image?: string };

interface RecentState {
  items: RecentItem[];
  push: (p: Product) => void;
}

export const useRecent = create<RecentState>()(
  persist(
    (set, get) => ({
      items: [],
      push: (p) => {
        const item: RecentItem = {
          _id: p._id,
          slug: p.slug,
          name: p.name,
          basePrice: p.basePrice,
          comparePrice: p.comparePrice,
          category: p.category,
          image: p.images?.[0],
        };
        set({ items: [item, ...get().items.filter((i) => i._id !== p._id)].slice(0, 12) });
      },
    }),
    { name: 'vchuki-recent', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
