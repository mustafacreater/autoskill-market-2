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
      .from('technicians')
      .select(
        'id, full_name, headline, specialities, city, country, rating, review_count, verified, avatar_url',
      )
      .eq('is_featured', true)
      .order('rating', { ascending: false, nullsFirst: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (error) {
          setStatus('error');
          return;
        }
        setTechnicians(data ?? []);
        setStatus('ready');
      });
  }, [limit]);

  useEffect(load, [load]);

  return { technicians, status, reload: load };
}
