import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/users/me/notifications');
      const data = res.data || [];
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.is_read).length);
    } catch {
      // silently fail — user may not be logged in
    }
  }, []);

  const markAsRead = useCallback(async (id) => {
    try {
      await api.put(`/users/me/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.put('/users/me/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read', err);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('skillswap_token');
    if (!token) return;

    setLoading(true);
    fetchNotifications().finally(() => setLoading(false));

    // Poll every 30 seconds
    intervalRef.current = setInterval(fetchNotifications, 30000);
    return () => clearInterval(intervalRef.current);
  }, [fetchNotifications]);

  return { notifications, unreadCount, loading, fetchNotifications, markAsRead, markAllRead };
}
