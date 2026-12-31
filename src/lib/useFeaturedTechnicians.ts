import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export interface Technician {
  id: string;
  full_name: string;
  headline: string | null;
  specialities: string[];
  city: string | null;
  country: string | null;
  rating: number | null;
  review_count: number;
  verified: boolean;
  avatar_url: string | null;
  starting_price: number | null;
  service_currency: string | null;
}

export function useFeaturedTechnicians(limit = 6) {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'unconfigured'>('loading');

  const load = useCallback(() => {
    if (!supabase) {
      setStatus('unconfigured');
      return;
    }

    setStatus('loading');
    supabase
      .from('marketplace_technicians')
      .select('id, full_name, headline, city, country, average_rating, review_count, is_available, service_title, starting_price, service_currency, avatar_url')
      .eq('is_available', true)
      .order('average_rating', { ascending: false, nullsFirst: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (error) {
          setStatus('error');
          return;
        }

        const unique = new Map<string, Technician>();
        for (const row of data ?? []) {
          if (!row.id || unique.has(row.id)) continue;
          unique.set(row.id, {
            id: row.id,
            full_name: row.full_name ?? 'Service professional',
            headline: row.headline,
            specialities: row.service_title ? [row.service_title] : [],
            city: row.city,
            country: row.country,
            rating: row.average_rating === null ? null : Number(row.average_rating),
            review_count: row.review_count ?? 0,
            // The public directory view does not expose verification status.
            // Do not display a verification badge without an authoritative field.
            verified: false,
            avatar_url: row.avatar_url,
            starting_price: row.starting_price === null ? null : Number(row.starting_price),
            service_currency: row.service_currency?.trim() ?? null,
          });
        }

        setTechnicians(Array.from(unique.values()).slice(0, limit));
        setStatus('ready');
      });
  }, [limit]);

  useEffect(load, [load]);

  return { technicians, status, reload: load };
}
