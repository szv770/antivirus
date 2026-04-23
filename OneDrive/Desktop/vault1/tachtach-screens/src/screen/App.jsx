import React, { useState, useEffect, useCallback } from 'react';
import { getTokens } from './styles/tokens.js';
import { useSSE } from './hooks/useSSE.js';
import { useClock } from './hooks/useClock.js';
import { useSlideRotation } from './hooks/useSlideRotation.js';
import { useMessages } from './hooks/useMessages.js';
import Layout from './components/Layout.jsx';
import Clock from './components/Clock.jsx';
import HebrewDate from './components/HebrewDate.jsx';
import PinnedNotes from './components/PinnedNotes.jsx';
import SlideCarousel from './components/SlideCarousel.jsx';
import Banner from './components/messages/Banner.jsx';
import Takeover from './components/messages/Takeover.jsx';
import HiddenAccess from './components/HiddenAccess.jsx';

export default function App() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const clock = useClock();

  // Fetch initial state
  useEffect(() => {
    fetch('/api/state')
      .then(res => res.json())
      .then(data => {
        setState(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('[App] Failed to fetch initial state:', err);
        setLoading(false);
      });
  }, []);

  // SSE event handler
  const handleSSE = useCallback((event) => {
    const { type, data } = event;
    switch (type) {
      case 'settings-update':
        setState(prev => prev ? { ...prev, settings: data } : prev);
        break;
      case 'slides-update':
        setState(prev => prev ? { ...prev, slides: data } : prev);
        break;
      case 'messages-update':
        setState(prev => prev ? { ...prev, messages: data } : prev);
        break;
      case 'pinned-update':
        setState(prev => prev ? { ...prev, pinned: data } : prev);
        break;
      case 'cache-refresh':
        setState(prev => prev ? { ...prev, cache: data } : prev);
        break;
      case 'screen-command':
        handleScreenCommand(data);
        break;
      case 'connected':
        break;
      default:
        break;
    }
  }, []);

  useSSE(handleSSE);

  const handleScreenCommand = (data) => {
    switch (data?.action) {
      case 'pause':
        slideRotation.setIsPaused(true);
        break;
      case 'resume':
        slideRotation.setIsPaused(false);
        break;
      case 'advance':
        slideRotation.advance();
        break;
      case 'blank':
        // Toggle blank screen
        setState(prev => prev ? { ...prev, _blank: !prev._blank } : prev);
        break;
    }
  };

  // Message management with auto-expiry
  const { banners, boards, takeovers } = useMessages(state?.messages);

  // Slide rotation
  const slideRotation = useSlideRotation(state?.slides || [], state?.messages || []);

  // Resolve theme tokens
  const settings = state?.settings || {};
  const tokens = getTokens(settings.theme, settings.customTheme);
  const visibility = settings.visibility || {};

  // Loading state
  if (loading) {
    return (
      <div style={{
        width: '100%', height: '100vh',
        background: '#12100C',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#EFE3C0',
        fontFamily: "'Frank Ruhl Libre', Georgia, serif",
        fontSize: '18px',
      }}>
        Loading...
      </div>
    );
  }

  // Blank screen mode
  if (state?._blank) {
    return <div style={{ width: '100%', height: '100vh', background: '#000' }} />;
  }

  // Active takeover
  const activeTakeover = takeovers.find(t =>
    !t.expiresAt || new Date(t.expiresAt) > new Date()
  );

  const leftColumn = (
    <>
      {visibility.clock !== false && (
        <Clock formatted={clock.formatted} ampm={clock.ampm} seconds={clock.seconds} tokens={tokens} />
      )}
      <HebrewDate
        hebrewDate={state?.cache?.hebrewDate}
        parsha={state?.cache?.parsha}
        omer={state?.cache?.omer}
        tokens={tokens}
        visibility={visibility}
      />
      <PinnedNotes
        pinned={state?.pinned}
        tokens={tokens}
        visibility={visibility}
      />
    </>
  );

  const rightColumn = (
    <SlideCarousel
      currentSlide={slideRotation.currentSlide}
      currentIndex={slideRotation.currentIndex}
      enabledSlides={slideRotation.enabledSlides}
      progress={slideRotation.progress}
      cache={state?.cache || {}}
      tokens={tokens}
      activeBoards={boards.filter(b => !b.expiresAt || new Date(b.expiresAt) > new Date())}
    />
  );

  const progressDots = slideRotation.enabledSlides.length > 1 ? (
    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
      {slideRotation.enabledSlides.map((_, i) => (
        <div
          key={i}
          style={{
            width: i === slideRotation.currentIndex ? '18px' : '6px',
            height: '6px',
            borderRadius: '3px',
            background: i === slideRotation.currentIndex ? tokens.gold : tokens.muted,
            transition: 'width 0.3s ease, background 0.3s ease',
          }}
        />
      ))}
    </div>
  ) : null;

  const banner = banners.length > 0 ? (
    <Banner
      banners={banners.filter(b => !b.expiresAt || new Date(b.expiresAt) > new Date())}
      tokens={tokens}
    />
  ) : null;

  return (
    <>
      <Layout
        leftColumn={leftColumn}
        rightColumn={rightColumn}
        progressDots={progressDots}
        banner={banner}
        theme={settings.theme}
        tokens={tokens}
      />
      <Takeover takeover={activeTakeover} tokens={tokens} />
      <HiddenAccess tokens={tokens} />
    </>
  );
}
