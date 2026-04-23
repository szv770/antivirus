import { useEffect, useRef, useCallback } from 'react';

export function useSSE(onEvent) {
  const esRef = useRef(null);
  const reconnectDelay = useRef(2000);

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
    }

    const es = new EventSource('/stream');
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(parsed);
        reconnectDelay.current = 2000; // reset on success
      } catch (err) {
        console.error('[SSE] Parse error:', err);
      }
    };

    es.onerror = () => {
      es.close();
      esRef.current = null;
      // Exponential backoff up to 30s
      const delay = reconnectDelay.current;
      reconnectDelay.current = Math.min(delay * 1.5, 30000);
      setTimeout(connect, delay);
    };
  }, [onEvent]);

  useEffect(() => {
    connect();
    return () => {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [connect]);
}
