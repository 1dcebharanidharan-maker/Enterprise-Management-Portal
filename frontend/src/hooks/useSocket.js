import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { getAccessToken } from '../services/axiosInstance';

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * In production (nginx proxy) the socket connects to the same origin.
 * In development the socket connects directly to the backend on :5000.
 */
function getSocketURL() {
  // If VITE_API_BASE_URL is a relative path (e.g. /api in Docker build), use current origin
  const base = import.meta.env.VITE_API_BASE_URL || '';
  if (base.startsWith('/')) return window.location.origin;
  return base.replace('/api', '') || 'http://localhost:5000';
}

/**
 * Connects to the Socket.io server and returns the socket instance.
 * Automatically disconnects on unmount or when user logs out.
 *
 * @param {object|null} user   — current auth user (null = not logged in)
 * @param {object}      handlers
 * @param {Function}    [handlers.onNotification]  — called with notification payload
 * @param {Function}    [handlers.onActivityNew]   — called with activity log payload (admin only)
 */
export default function useSocket(user, { onNotification, onActivityNew } = {}) {
  const socketRef = useRef(null);

  const connect = useCallback(() => {
    if (!user) return;
    const token = getAccessToken();
    if (!token) return;

    // Disconnect any existing socket before creating a new one
    if (socketRef.current?.connected) return;

    const socket = io(getSocketURL(), {
      auth:       { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay:    2000,
    });

    socket.on('connect', () => {
      if (import.meta.env.DEV) {
        console.log('[Socket] Connected:', socket.id);
      }
    });

    socket.on('connect_error', (err) => {
      if (import.meta.env.DEV) {
        console.warn('[Socket] Connection error:', err.message);
      }
    });

    socket.on('notification:new', (payload) => {
      onNotification?.(payload);
    });

    socket.on('activity:new', (payload) => {
      onActivityNew?.(payload);
    });

    socket.on('disconnect', (reason) => {
      if (import.meta.env.DEV) {
        console.log('[Socket] Disconnected:', reason);
      }
    });

    socketRef.current = socket;
  }, [user, onNotification, onActivityNew]);

  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [connect]);

  return socketRef.current;
}
