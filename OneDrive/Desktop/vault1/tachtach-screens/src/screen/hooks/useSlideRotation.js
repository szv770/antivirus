import { useState, useEffect, useRef, useCallback } from 'react';

export function useSlideRotation(slides, messages) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);
  const progressRef = useRef(null);
  const startTimeRef = useRef(null);

  // Filter to enabled slides only
  const enabledSlides = slides.filter(s => s.enabled);

  // Check for active takeover message (pauses everything)
  const activeTakeover = messages.find(m =>
    m.type === 'takeover' &&
    (!m.expiresAt || new Date(m.expiresAt) > new Date())
  );

  // Check for active board messages (replace slide content)
  const activeBoards = messages.filter(m =>
    m.type === 'board' &&
    (!m.expiresAt || new Date(m.expiresAt) > new Date())
  );

  const currentSlide = enabledSlides[currentIndex] || enabledSlides[0];
  const duration = (currentSlide?.duration || 13) * 1000;

  const advance = useCallback(() => {
    if (enabledSlides.length === 0) return;
    setCurrentIndex(prev => (prev + 1) % enabledSlides.length);
    setProgress(0);
    startTimeRef.current = Date.now();
  }, [enabledSlides.length]);

  // Slide timer
  useEffect(() => {
    if (isPaused || activeTakeover || enabledSlides.length === 0) {
      clearInterval(timerRef.current);
      cancelAnimationFrame(progressRef.current);
      return;
    }

    startTimeRef.current = Date.now();

    timerRef.current = setTimeout(advance, duration);

    // Progress bar animation
    const animate = () => {
      if (startTimeRef.current) {
        const elapsed = Date.now() - startTimeRef.current;
        setProgress(Math.min(elapsed / duration, 1));
      }
      progressRef.current = requestAnimationFrame(animate);
    };
    progressRef.current = requestAnimationFrame(animate);

    return () => {
      clearTimeout(timerRef.current);
      cancelAnimationFrame(progressRef.current);
    };
  }, [currentIndex, isPaused, activeTakeover, duration, advance, enabledSlides.length]);

  // Reset index if it's out of bounds
  useEffect(() => {
    if (currentIndex >= enabledSlides.length && enabledSlides.length > 0) {
      setCurrentIndex(0);
    }
  }, [enabledSlides.length, currentIndex]);

  return {
    currentSlide,
    currentIndex,
    enabledSlides,
    progress,
    isPaused,
    setIsPaused,
    activeTakeover,
    activeBoards,
    advance,
  };
}
