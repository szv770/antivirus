import { useState, useEffect, useCallback } from 'react';

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const method = (options.method || 'GET').toUpperCase();
  if (method !== 'GET') {
    headers['X-CSRF-Token'] = getCsrfToken();
  }
  const res = await fetch(path, { ...options, headers, credentials: 'same-origin' });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `${res.status} ${res.statusText}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export default function useAdminState() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchState = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiFetch('/api/state');
      setState(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchState(); }, [fetchState]);

  // --- Settings ---
  const updateSettings = useCallback(async (settings) => {
    const result = await apiFetch('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    setState(prev => ({ ...prev, settings: result || settings }));
  }, []);

  // --- Slides ---
  const updateSlides = useCallback(async (slides) => {
    const result = await apiFetch('/api/slides', {
      method: 'PUT',
      body: JSON.stringify(slides),
    });
    setState(prev => ({ ...prev, slides: result || slides }));
  }, []);

  const createSlide = useCallback(async (slide) => {
    const result = await apiFetch('/api/slides', {
      method: 'POST',
      body: JSON.stringify(slide),
    });
    setState(prev => ({ ...prev, slides: [...(prev.slides || []), result] }));
    return result;
  }, []);

  const deleteSlide = useCallback(async (id) => {
    await apiFetch(`/api/slides/${id}`, { method: 'DELETE' });
    setState(prev => ({
      ...prev,
      slides: (prev.slides || []).filter(s => s.id !== id),
    }));
  }, []);

  // --- Messages ---
  const createMessage = useCallback(async (message) => {
    const result = await apiFetch('/api/messages', {
      method: 'POST',
      body: JSON.stringify(message),
    });
    setState(prev => ({ ...prev, messages: [...(prev.messages || []), result] }));
    return result;
  }, []);

  const deleteMessage = useCallback(async (id) => {
    await apiFetch(`/api/messages/${id}`, { method: 'DELETE' });
    setState(prev => ({
      ...prev,
      messages: (prev.messages || []).filter(m => m.id !== id),
    }));
  }, []);

  // --- Pinned ---
  const createPinned = useCallback(async (pinned) => {
    const result = await apiFetch('/api/pinned', {
      method: 'POST',
      body: JSON.stringify(pinned),
    });
    setState(prev => ({ ...prev, pinned: [...(prev.pinned || []), result] }));
    return result;
  }, []);

  const updatePinned = useCallback(async (id, data) => {
    const result = await apiFetch(`/api/pinned/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    setState(prev => ({
      ...prev,
      pinned: (prev.pinned || []).map(p => p.id === id ? (result || { ...p, ...data }) : p),
    }));
  }, []);

  const deletePinned = useCallback(async (id) => {
    await apiFetch(`/api/pinned/${id}`, { method: 'DELETE' });
    setState(prev => ({
      ...prev,
      pinned: (prev.pinned || []).filter(p => p.id !== id),
    }));
  }, []);

  // --- Custom Days ---
  const createCustomDay = useCallback(async (day) => {
    const result = await apiFetch('/api/custom-days', {
      method: 'POST',
      body: JSON.stringify(day),
    });
    setState(prev => ({ ...prev, customDays: [...(prev.customDays || []), result] }));
    return result;
  }, []);

  const deleteCustomDay = useCallback(async (id) => {
    await apiFetch(`/api/custom-days/${id}`, { method: 'DELETE' });
    setState(prev => ({
      ...prev,
      customDays: (prev.customDays || []).filter(d => d.id !== id),
    }));
  }, []);

  // --- Refresh & Screen Commands ---
  const refresh = useCallback(async () => {
    await apiFetch('/api/refresh', { method: 'POST' });
    await fetchState();
  }, [fetchState]);

  const screenCommand = useCallback(async (command) => {
    await apiFetch(`/api/screen/${command}`, { method: 'POST' });
  }, []);

  return {
    state,
    loading,
    error,
    retry: fetchState,
    updateSettings,
    updateSlides,
    createSlide,
    deleteSlide,
    createMessage,
    deleteMessage,
    createPinned,
    updatePinned,
    deletePinned,
    createCustomDay,
    deleteCustomDay,
    refresh,
    screenCommand,
  };
}
