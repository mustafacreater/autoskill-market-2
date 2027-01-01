import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Session } from '@supabase/supabase-js';

export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'in_progress' | 'completed' | 'cancelled';

export interface UpcomingBooking {
  id: string;
  description: string;
  status: BookingStatus;
  scheduled_at: string;
}

export function useUpcomingBookings(session: Session | null, sessionLoading: boolean) {
  const [bookings, setBookings] = useState<UpcomingBooking[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(() => {
    if (!session || !supabase) {
      setBookings([]);
      setStatus('ready');
      return;
    }

    setStatus('loading');
    supabase
      .from('bookings')
      .select('id, description, status, scheduled_at')
      .eq('customer_id', session.user.id)
      .gte('scheduled_at', new Date().toISOString())
      .not('status', 'in', '(cancelled,declined)')
      .order('scheduled_at', { ascending: true })
      .limit(5)
      .then(({ data, error }) => {
        if (error) {
          setStatus('error');
          return;
        }

        const rows: UpcomingBooking[] = (data ?? [])
          .filter((row) => row.scheduled_at !== null)
          .map((row) => ({
            id: row.id,
            description: row.description,
            status: row.status,
            scheduled_at: row.scheduled_at!,
          }));

        setBookings(rows);
        setStatus('ready');
      });
  }, [session]);

  useEffect(load, [load, sessionLoading]);

  return { bookings, status, reload: load };
}
