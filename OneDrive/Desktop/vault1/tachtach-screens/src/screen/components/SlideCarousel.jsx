import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fonts, slideTransition } from '../styles/tokens.js';
import ZmanimSlide from './slides/ZmanimSlide.jsx';
import LimudimSlide from './slides/LimudimSlide.jsx';
import HayomYomSlide from './slides/HayomYomSlide.jsx';
import TextSlide from './slides/TextSlide.jsx';
import ImageSlide from './slides/ImageSlide.jsx';
import PirkeiAvosSlide from './slides/PirkeiAvosSlide.jsx';

const SLIDE_LABELS = {
  ZMANIM: 'זמנים',
  LIMUDIM: 'לימודים',
  HAYOM_YOM: 'היום יום',
  PIRKEI_AVOS: 'פרקי אבות',
  IMAGE_SLIDE: 'תמונה',
  TEXT_SLIDE: 'הודעה',
};

export default function SlideCarousel({ currentSlide, currentIndex, enabledSlides, progress, cache, tokens, activeBoards }) {
  if (!currentSlide) return null;

  // If board messages are active, show those instead
  if (activeBoards?.length > 0) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '40px' }}>
        {activeBoards.map(board => (
          <div key={board.id} style={{
            padding: '24px',
            background: tokens.surface,
            border: `1px solid ${tokens.goldBd}`,
            borderRadius: '4px',
            marginBottom: '16px',
          }}>
            {board.target && (
              <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '14px', color: tokens.gold, marginBottom: '8px' }}>
                {board.target}
              </div>
            )}
            <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '28px', fontWeight: 500, color: tokens.text, lineHeight: 1.4 }}>
              {board.textHe || board.textEn || board.text}
            </div>
            {board.textEn && board.textHe && (
              <div style={{ fontFamily: fonts.englishBody, fontSize: '16px', color: tokens.dim, marginTop: '8px', direction: 'ltr' }}>
                {board.textEn}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  const label = currentSlide.title || SLIDE_LABELS[currentSlide.type] || '';

  function renderSlide(slide) {
    switch (slide.type) {
      case 'ZMANIM': return <ZmanimSlide cache={cache} tokens={tokens} />;
      case 'LIMUDIM': return <LimudimSlide cache={cache} tokens={tokens} />;
      case 'HAYOM_YOM': return <HayomYomSlide cache={cache} tokens={tokens} />;
      case 'PIRKEI_AVOS': return <PirkeiAvosSlide cache={cache} tokens={tokens} />;
      case 'IMAGE_SLIDE': return <ImageSlide slide={slide} tokens={tokens} />;
      case 'TEXT_SLIDE': return <TextSlide slide={slide} tokens={tokens} />;
      default: return null;
    }
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Category chip -- top right */}
      <div style={{
        position: 'absolute',
        top: '16px',
        left: '16px',
        zIndex: 5,
        padding: '3px 12px',
        background: tokens.goldBg,
        border: `1px solid ${tokens.goldBd}`,
        borderRadius: '3px',
      }}>
        <span style={{
          fontFamily: fonts.hebrewPrimary,
          fontSize: '13px',
          fontWeight: 500,
          color: tokens.gold,
          letterSpacing: '0.04em',
        }}>
          {label}
        </span>
      </div>

      {/* Slide content with AnimatePresence */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentSlide.id}-${currentIndex}`}
          initial={slideTransition.initial}
          animate={slideTransition.animate}
          exit={slideTransition.exit}
          transition={slideTransition.transition}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '48px 40px 32px',
          }}
        >
          {renderSlide(currentSlide)}
        </motion.div>
      </AnimatePresence>

    </div>
  );
}
