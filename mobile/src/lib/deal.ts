import { useEffect, useState } from 'react';
import type { ComboOfferDTO } from './types';

/** The offer that's live right now and ends soonest — a real, admin-set offer with a real end time. */
export function liveOffer(offers?: ComboOfferDTO[] | null, now = Date.now()): ComboOfferDTO | null {
  const live = (offers || []).filter((o) => {
    const end = o.validTo ? Date.parse(o.validTo) : NaN;
    const start = o.validFrom ? Date.parse(o.validFrom) : 0;
    return Number.isFinite(end) && end > now && start <= now;
  });
  live.sort((a, b) => Date.parse(a.validTo!) - Date.parse(b.validTo!));
  return live[0] || null;
}

export interface Remaining {
  done: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

/** Ticks once a second until `endsAt`. */
export function useCountdown(endsAt?: string | null): Remaining {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const total = Math.max(0, (endsAt ? Date.parse(endsAt) : 0) - now);
  const s = Math.floor(total / 1000);
  return {
    done: total <= 0,
    total,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

export const pad = (n: number) => String(n).padStart(2, '0');

/** "Today 8 – 11 PM" / "Till 18 Nov, 11 PM" style window label. */
export function windowLabel(o: ComboOfferDTO): string {
  const end = new Date(o.validTo!);
  const today = new Date();
  const sameDay = end.toDateString() === today.toDateString();
  const time = end.toLocaleTimeString('en-IN', { hour: 'numeric', minute: end.getMinutes() ? '2-digit' : undefined, hour12: true }).toUpperCase();
  if (sameDay) return `ENDS TODAY · ${time}`;
  const date = end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).toUpperCase();
  return `TILL ${date} · ${time}`;
}
