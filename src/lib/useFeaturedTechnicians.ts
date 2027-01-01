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
      .select('id, full_name, headline, city, country, average_rating, review_count, avatar_url, category_slug, is_available, starting_price, service_currency')
      .eq('is_available', true)
      .order('average_rating', { ascending: false })
      .limit(limit * 4)
      .then(({ data, error }) => {
        if (error) {
          setStatus('error');
          return;
        }

        const unique = new Map<string, Technician>();
        for (const row of data ?? []) {
          const category = row.category_slug
            ? String(row.category_slug).split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
            : null;

          const existing = unique.get(row.id);
          if (existing) {
            if (category && !existing.specialities.includes(category)) {
              existing.specialities.push(category);
            }
            continue;
          }

          unique.set(row.id, {
            id: row.id,
            full_name: row.full_name,
            headline: row.headline,
            specialities: category ? [category] : [],
            city: row.city,
            country: row.country,
            rating: row.average_rating === null ? null : Number(row.average_rating),
            review_count: row.review_count ?? 0,
            avatar_url: row.avatar_url,
            starting_price: row.starting_price === null ? null : Number(row.starting_price),
            service_currency: row.service_currency,
          });
        }

        setTechnicians(Array.from(unique.values()).slice(0, limit));
        setStatus('ready');
      });
  }, [limit]);

  useEffect(load, [load]);

  return { technicians, status, reload: load };
}
