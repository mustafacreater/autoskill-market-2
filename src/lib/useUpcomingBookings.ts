import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Session } from '@supabase/supabase-js';

export type BookingStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export interface UpcomingBooking {
  id: string;
  service_type: string;
  status: BookingStatus;
  scheduled_at: string;
  technician: { full_name: string } | null;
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
      .select('id, service_type, status, scheduled_at, technician:technicians(full_name)')
      .eq('user_id', session.user.id)
      .gte('scheduled_at', new Date().toISOString())
      .neq('status', 'cancelled')
      .order('scheduled_at', { ascending: true })
      .limit(5)
      .then(({ data, error }) => {
        if (error) {
          setStatus('error');
          return;
        }
        const rows: UpcomingBooking[] = (data ?? []).map((row) => ({
          id: row.id,
          service_type: row.service_type,
          status: row.status,
          scheduled_at: row.scheduled_at,
          technician: Array.isArray(row.technician) ? row.technician[0] ?? null : row.technician,
        }));
        setBookings(rows);
        setStatus('ready');
      });
  }, [session]);

  useEffect(load, [load, sessionLoading]);

  return { bookings, status, reload: load };
}
