import { useState, useEffect, useRef, useCallback } from 'react';

export const ReadyState = {
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3,
};

export function useWebSocket(url, options = {}) {
  const { onMessage, onOpen, onClose, onError, reconnectAttempts = 5, reconnectInterval = 2000 } = options;
  const [readyState, setReadyState] = useState(ReadyState.CLOSED);
  const [lastMessage, setLastMessage] = useState(null);
  const wsRef = useRef(null);
  const reconnectCount = useRef(0);
  const reconnectTimer = useRef(null);
  const shouldReconnect = useRef(true);

  const connect = useCallback(() => {
    if (!url) return;
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      setReadyState(ReadyState.CONNECTING);

      ws.onopen = (event) => {
        setReadyState(ReadyState.OPEN);
        reconnectCount.current = 0;
        onOpen && onOpen(event);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          onMessage && onMessage(data);
        } catch {
          setLastMessage(event.data);
          onMessage && onMessage(event.data);
        }
      };

      ws.onclose = (event) => {
        setReadyState(ReadyState.CLOSED);
        onClose && onClose(event);
        if (shouldReconnect.current && reconnectCount.current < reconnectAttempts) {
          reconnectCount.current += 1;
          reconnectTimer.current = setTimeout(() => {
            connect();
          }, reconnectInterval * reconnectCount.current);
        }
      };

      ws.onerror = (event) => {
        onError && onError(event);
      };
    } catch (err) {
      console.error('WebSocket connection error:', err);
    }
  }, [url, onOpen, onClose, onMessage, onError, reconnectAttempts, reconnectInterval]);

  useEffect(() => {
    shouldReconnect.current = true;
    connect();
    return () => {
      shouldReconnect.current = false;
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const sendMessage = useCallback((data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const message = typeof data === 'string' ? data : JSON.stringify(data);
      wsRef.current.send(message);
      return true;
    }
    return false;
  }, []);

  const disconnect = useCallback(() => {
    shouldReconnect.current = false;
    clearTimeout(reconnectTimer.current);
    if (wsRef.current) {
      wsRef.current.close();
    }
  }, []);

  return { sendMessage, lastMessage, readyState, disconnect };
}
