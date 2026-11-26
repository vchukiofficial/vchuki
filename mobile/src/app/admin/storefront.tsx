import { Image } from 'expo-image';
import { ArrowDown, ArrowUp, Check, ImagePlus, Plus, Trash2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { confirm, HeaderAction, Segments, SectionLabel, StudioHeader } from '@/components/admin';
import { Chip, ErrorState, Skeleton, T, Tap } from '@/components/ui';
import { toast } from '@/components/Toast';
import { api, img } from '@/lib/api';
import { CATEGORIES } from '@/lib/catalog';
import type { SfLinkType } from '@/lib/types';
import { pickAndUpload } from '@/lib/upload';
import { colors, fonts, GUTTER, radius } from '@/theme';

/** Same shape the website admin saves (lib/storefront-shared.ts). */
interface Banner {
  id: string;
  active: boolean;
  image: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  linkType: SfLinkType;
  linkValue: string;
  startsAt: string | null;
  endsAt: string | null;
}
interface Storefront {
  announcements: string[];
  heroBanners: Banner[];
  sections: { key: string; visible: boolean; title: string }[];
  categoryTiles: unknown[];
  editorial: unknown;
}

const SECTION_NAMES: Record<string, string> = {
  categoryRail: 'Category rail',
  hero: 'Hero banners',
  dealStrip: 'Live deal strip',
  continue: 'Continue where you left',
  mood: 'Match the mood',
  categoryGrid: 'Shop by category',
  service: 'Service strip',
  newArrivals: 'New arrivals',
  mostBought: 'Most bought',
  editorial: 'Editorial banner',
  reviews: 'Customer reviews',
  tabbedGrid: 'Product grid with tabs',
  vip: 'VIP sign-up',
};

type Tab = 'banners' | 'sections' | 'ticker';
const uid = () => Math.random().toString(36).slice(2, 10);
function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/**
 * Studio → Storefront: banners, home-section order and the announcement bar, from the phone.
 * Category tiles and the editorial banner are edited on the website (vchuki.com/admin/storefront).
 */
export default function StorefrontStudio() {
  const [saved, setSaved] = useState<Storefront | null>(null);
  const [sf, setSf] = useState<Storefront | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('banners');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError(null);
    api<{ storefront: Storefront }>('/api/admin/storefront')
      .then((d) => {
        setSaved(d.storefront);
        setSf(d.storefront);
      })
      .catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const dirty = useMemo(() => JSON.stringify(sf) !== JSON.stringify(saved), [sf, saved]);

  async function save() {
    if (!sf) return;
    setSaving(true);
    try {
      const body = { storefront: { ...sf, announcements: sf.announcements.map((a) => a.trim()).filter(Boolean) } };
      const d = await api<{ storefront: Storefront }>('/api/admin/storefront', { method: 'PUT', body });
      setSaved(d.storefront);
      setSf(d.storefront);
      toast('Storefront saved');
    } catch (e: any) {
      toast(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  const setBanner = (i: number, p: Partial<Banner>) => {
    if (sf) setSf({ ...sf, heroBanners: sf.heroBanners.map((b, k) => (k === i ? { ...b, ...p } : b)) });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StudioHeader
        title="Storefront"
        subtitle={dirty ? 'Unsaved changes' : 'Banners, sections and the announcement bar'}
        right={
          dirty ? (
            <HeaderAction label="Save" onPress={save} icon={saving ? <ActivityIndicator color={colors.onAccent} /> : <Check size={20} color={colors.onAccent} />} />
          ) : null
        }
      />
      {error && !sf ? (
        <ErrorState message={error} onRetry={load} />
      ) : !sf ? (
        <View style={{ padding: GUTTER, gap: 12 }}>
          <Skeleton style={{ height: 180 }} />
          <Skeleton style={{ height: 180 }} />
        </View>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View>
            <Segments
              items={[
                { key: 'banners', label: 'Banners', count: sf.heroBanners.length },
                { key: 'sections', label: 'Home sections' },
                { key: 'ticker', label: 'Announcement bar' },
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            {tab === 'banners' && (
              <>
                <T v="small" style={{ marginBottom: 12 }}>
                  Shown in this order on the home screen. With no live banners the app builds automatic ones from your products.
                </T>
                {sf.heroBanners.map((b, i) => (
                  <View key={b.id} style={st.card}>
                    <Tap
                      onPress={async () => {
                        try {
                          const [url] = await pickAndUpload();
                          if (url) setBanner(i, { image: url });
                        } catch (e: any) {
                          toast(e.message || 'Upload failed');
                        }
                      }}
                      style={st.bannerImg}
                      accessibilityLabel={b.image ? 'Replace banner image' : 'Add banner image'}>
                      {b.image ? (
                        <Image source={{ uri: img(b.image) }} style={StyleSheet.absoluteFill} contentFit="cover" />
                      ) : (
                        <View style={{ alignItems: 'center', gap: 6 }}>
                          <ImagePlus size={22} color={colors.muted} />
                          <T v="caption">Add image</T>
                        </View>
                      )}
                      {!!b.image && (
                        <View style={st.bannerCopy}>
                          <T style={{ color: colors.white, fontFamily: fonts.semibold, fontSize: 9, letterSpacing: 1.6 }}>{b.kicker}</T>
                          <T style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 20, lineHeight: 22 }}>{b.title}</T>
                        </View>
                      )}
                    </Tap>
                    <View style={st.rowBetween}>
                      <T v="title">Banner {i + 1}</T>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Switch value={b.active} onValueChange={(active) => setBanner(i, { active })} trackColor={{ true: colors.brand, false: colors.line }} thumbColor={colors.white} />
                        <Tap onPress={() => setSf({ ...sf, heroBanners: move(sf.heroBanners, i, -1) })} style={st.iconBox} accessibilityLabel="Move up">
                          <ArrowUp size={16} color={colors.ink} />
                        </Tap>
                        <Tap onPress={() => setSf({ ...sf, heroBanners: move(sf.heroBanners, i, 1) })} style={st.iconBox} accessibilityLabel="Move down">
                          <ArrowDown size={16} color={colors.ink} />
                        </Tap>
                        <Tap
                          onPress={() => confirm('Delete banner?', 'It will disappear from the home screen after you save.', 'Delete', () => setSf({ ...sf, heroBanners: sf.heroBanners.filter((_, k) => k !== i) }))}
                          style={st.iconBox}
                          accessibilityLabel="Delete banner">
                          <Trash2 size={16} color={colors.danger} />
                        </Tap>
                      </View>
                    </View>
                    <Input label="Small line above" value={b.kicker} max={60} onChange={(kicker) => setBanner(i, { kicker })} />
                    <Input label="Headline (new line = 2 lines)" value={b.title} max={80} multiline onChange={(title) => setBanner(i, { title })} />
                    <Input label="Subtitle" value={b.subtitle} max={140} onChange={(subtitle) => setBanner(i, { subtitle })} />
                    <Input label="Button text" value={b.ctaLabel} max={24} onChange={(ctaLabel) => setBanner(i, { ctaLabel })} />
                    <T v="caption" style={st.label}>
                      OPENS
                    </T>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                      <Chip label="All products" active={b.linkType === 'shop'} onPress={() => setBanner(i, { linkType: 'shop', linkValue: '' })} />
                      <Chip label="Deals" active={b.linkType === 'deals'} onPress={() => setBanner(i, { linkType: 'deals', linkValue: '' })} />
                      {CATEGORIES.map((c) => (
                        <Chip key={c.slug} label={c.short} active={b.linkType === 'category' && b.linkValue === c.slug} onPress={() => setBanner(i, { linkType: 'category', linkValue: c.slug })} />
                      ))}
                    </ScrollView>
                    {(b.startsAt || b.endsAt) && (
                      <T v="caption" style={{ marginTop: 10 }}>
                        Scheduled on the website{b.startsAt ? ` · from ${new Date(b.startsAt).toLocaleString('en-IN')}` : ''}
                        {b.endsAt ? ` · until ${new Date(b.endsAt).toLocaleString('en-IN')}` : ''}
                      </T>
                    )}
                  </View>
                ))}
                {sf.heroBanners.length < 10 && (
                  <Tap
                    onPress={() =>
                      setSf({
                        ...sf,
                        heroBanners: [
                          ...sf.heroBanners,
                          { id: uid(), active: true, image: '', kicker: 'NEW SEASON', title: 'LINEN\nTHAT BREATHES', subtitle: '', ctaLabel: 'SHOP NOW', linkType: 'shop', linkValue: '', startsAt: null, endsAt: null },
                        ],
                      })
                    }
                    style={st.add}>
                    <Plus size={18} color={colors.brand} />
                    <T style={{ fontFamily: fonts.semibold, color: colors.brand, letterSpacing: 1 }}>ADD BANNER</T>
                  </Tap>
                )}
              </>
            )}

            {tab === 'sections' && (
              <>
                <T v="small" style={{ marginBottom: 12 }}>
                  Top to bottom, as on the home screen. Switch a section off to hide it.
                </T>
                <View style={st.card}>
                  {sf.sections.map((s, i) => (
                    <View key={s.key} style={[st.sectionRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line }]}>
                      <T style={{ width: 22, color: colors.muted, fontFamily: fonts.semibold, fontSize: 12 }}>{i + 1}</T>
                      <T style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: s.visible ? colors.ink : colors.faint }}>{SECTION_NAMES[s.key] || s.key}</T>
                      <Switch
                        value={s.visible}
                        onValueChange={(visible) => setSf({ ...sf, sections: sf.sections.map((x, k) => (k === i ? { ...x, visible } : x)) })}
                        trackColor={{ true: colors.brand, false: colors.line }}
                        thumbColor={colors.white}
                      />
                      <Tap onPress={() => setSf({ ...sf, sections: move(sf.sections, i, -1) })} style={st.iconBox} accessibilityLabel="Move up">
                        <ArrowUp size={16} color={colors.ink} />
                      </Tap>
                      <Tap onPress={() => setSf({ ...sf, sections: move(sf.sections, i, 1) })} style={st.iconBox} accessibilityLabel="Move down">
                        <ArrowDown size={16} color={colors.ink} />
                      </Tap>
                    </View>
                  ))}
                </View>
                <SectionLabel>Category tiles & editorial banner</SectionLabel>
                <T v="small">Edit these on the website: vchuki.com/admin/storefront.</T>
              </>
            )}

            {tab === 'ticker' && (
              <>
                <View style={st.ticker}>
                  <T numberOfLines={1} style={{ color: colors.white, fontFamily: fonts.medium, fontSize: 12.5, textAlign: 'center' }}>
                    {sf.announcements.join('   •   ') || '—'}
                  </T>
                </View>
                {sf.announcements.map((a, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
                    <TextInput
                      value={a}
                      maxLength={120}
                      onChangeText={(v) => setSf({ ...sf, announcements: sf.announcements.map((x, k) => (k === i ? v : x)) })}
                      style={[st.input, { flex: 1 }]}
                      placeholder="Cash on delivery across India"
                      placeholderTextColor={colors.faint}
                    />
                    <Tap onPress={() => setSf({ ...sf, announcements: sf.announcements.filter((_, k) => k !== i) })} style={st.iconBox} accessibilityLabel="Remove message">
                      <Trash2 size={16} color={colors.danger} />
                    </Tap>
                  </View>
                ))}
                {sf.announcements.length < 8 && (
                  <Tap onPress={() => setSf({ ...sf, announcements: [...sf.announcements, ''] })} style={[st.add, { marginTop: 14 }]}>
                    <Plus size={18} color={colors.brand} />
                    <T style={{ fontFamily: fonts.semibold, color: colors.brand, letterSpacing: 1 }}>ADD MESSAGE</T>
                  </Tap>
                )}
                <T v="caption" style={{ marginTop: 12 }}>
                  Only promises you keep. The app adds free-shipping and Jodhpur lines automatically.
                </T>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function Input({ label, value, onChange, max, multiline }: { label: string; value: string; onChange: (v: string) => void; max: number; multiline?: boolean }) {
  return (
    <View style={{ marginTop: 10 }}>
      <T v="caption" style={st.label}>
        {label.toUpperCase()}
      </T>
      <TextInput
        value={value}
        onChangeText={onChange}
        maxLength={max}
        multiline={multiline}
        style={[st.input, multiline && { height: 64, paddingTop: 10, textAlignVertical: 'top' }]}
        placeholderTextColor={colors.faint}
        selectionColor={colors.brand}
      />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, borderRadius: radius.md, padding: 12, marginBottom: 14 },
  bannerImg: { height: 150, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.sand, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  bannerCopy: { position: 'absolute', left: 12, bottom: 12, right: 60, backgroundColor: 'rgba(8,10,30,0.35)', padding: 6, borderRadius: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBox: { width: 32, height: 32, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.semibold, fontSize: 10.5, letterSpacing: 1.2, marginBottom: 5, marginTop: 4 },
  input: { height: 44, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 14.5, color: colors.ink, backgroundColor: colors.white },
  add: { height: 50, borderWidth: 1.2, borderColor: colors.brand, borderStyle: 'dashed', borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  ticker: { backgroundColor: colors.brand, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.sm },
});
