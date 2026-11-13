import { supabase } from '@/lib/supabase';
import type { NotificationType } from '@/types/database';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

interface Row {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export const notificationsService = {
  async list(): Promise<AppNotification[]> {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, title, body, link, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(30)
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      link: r.link,
      readAt: r.read_at,
      createdAt: r.created_at,
    }));
  },

  async markAllRead(): Promise<void> {
    const { error } = await supabase.rpc('mark_notifications_read', {
      p_notification_id: undefined,
    });
    if (error) throw error;
  },

  async markRead(id: string): Promise<void> {
    const { error } = await supabase.rpc('mark_notifications_read', {
      p_notification_id: id,
    });
    if (error) throw error;
  },
};
