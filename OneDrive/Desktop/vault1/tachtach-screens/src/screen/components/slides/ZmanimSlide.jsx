import React from 'react';
import { fonts } from '../../styles/tokens.js';
import { ZMANIM_DISPLAY } from '../../../shared/constants.js';

function parseTimeToMinutes(timeStr) {
  const match = timeStr?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let h = parseInt(match[1]);
  const m = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + m;
}

function getNextZmanKey(allTimes, currentMinutes) {
  let earliest = null;
  let earliestKey = null;

  for (const z of ZMANIM_DISPLAY) {
    const mins = parseTimeToMinutes(allTimes[z.k]);
    if (mins === null) continue;
    if (mins > currentMinutes && (earliest === null || mins < earliest)) {
      earliest = mins;
      earliestKey = z.k;
    }
  }
  return earliestKey;
}

function getZmanState(key, timeStr, allTimes) {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const zmanMinutes = parseTimeToMinutes(timeStr);

  if (zmanMinutes === null) return 'upcoming';

  const nextKey = getNextZmanKey(allTimes, currentMinutes);

  if (key === nextKey) return 'next';
  if (zmanMinutes < currentMinutes - 30) return 'past';
  if (zmanMinutes < currentMinutes) return 'justPassed';
  return 'upcoming';
}

function ZmanRow({ zman, time, state, tokens }) {
  const isNext = state === 'next';
  const isPast = state === 'past';
  const isJustPassed = state === 'justPassed';

  const rowOpacity = isPast ? 0.2 : isJustPassed ? 0.4 : 1;

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '8px 16px',
      borderRadius: isNext ? '4px' : '0',
      opacity: rowOpacity,
      ...(isNext ? {
        background: tokens.goldBg,
        border: `1px solid ${tokens.goldBd}`,
        boxShadow: `0 0 20px ${tokens.goldBg}, inset 0 0 12px ${tokens.goldBg}`,
      } : {}),
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
        <span style={{
          fontFamily: fonts.hebrewPrimary,
          fontSize: '20px',
          fontWeight: 500,
          color: isNext ? tokens.gold : tokens.text,
        }}>
          {zman.he}
        </span>
        <span style={{
          fontFamily: fonts.englishBody,
          fontSize: '11px',
          color: isNext ? tokens.gold : tokens.dim,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          direction: 'ltr',
          display: 'inline-block',
        }}>
          {zman.en}
        </span>
      </div>
      <span style={{
        fontFamily: fonts.englishDisplay,
        fontWeight: 300,
        fontSize: '22px',
        color: isNext ? tokens.gold : tokens.text,
        direction: 'ltr',
        letterSpacing: '0.02em',
      }}>
        {time}
      </span>
    </div>
  );
}

export default function ZmanimSlide({ cache, tokens }) {
  const todayZmanim = cache?.zmanim?.today || {};
  const tomorrowZmanim = cache?.zmanim?.tomorrow;

  // Check if after sunset
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const sunsetMinutes = parseTimeToMinutes(todayZmanim.sunset);
  const afterSunset = sunsetMinutes !== null && currentMinutes > sunsetMinutes;

  return (
    <div style={{ width: '100%', maxWidth: '600px' }}>
      {/* Today's zmanim */}
      {ZMANIM_DISPLAY.map(z => {
        const time = todayZmanim[z.k];
        if (!time) return null;

        const state = getZmanState(z.k, time, todayZmanim);

        return (
          <ZmanRow
            key={z.k}
            zman={z}
            time={time}
            state={state}
            tokens={tokens}
          />
        );
      })}

      {/* Tomorrow's zmanim (shown after sunset) */}
      {afterSunset && tomorrowZmanim && (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '12px',
            margin: '20px 0 12px', padding: '0 16px',
          }}>
            <div style={{ flex: 1, height: '1px', background: `linear-gradient(to right, transparent, ${tokens.muted})` }} />
            <span style={{
              fontFamily: fonts.hebrewPrimary,
              fontSize: '14px',
              color: tokens.copper,
              fontWeight: 500,
              display: 'inline-block',
              padding: '2px 12px',
              background: 'rgba(184,128,58,0.08)',
              border: '1px solid rgba(184,128,58,0.2)',
              borderRadius: '3px',
            }}>
              למחר
            </span>
            <div style={{ flex: 1, height: '1px', background: `linear-gradient(to left, transparent, ${tokens.muted})` }} />
          </div>
          {ZMANIM_DISPLAY.slice(0, 5).map(z => {
            const time = tomorrowZmanim[z.k];
            if (!time) return null;
            return (
              <div key={`tmrw-${z.k}`} style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', padding: '6px 16px',
              }}>
                <span style={{ fontFamily: fonts.hebrewPrimary, fontSize: '18px', fontWeight: 500, color: tokens.copper }}>
                  {z.he}
                </span>
                <span style={{ fontFamily: fonts.englishDisplay, fontWeight: 300, fontSize: '20px', color: tokens.copper, direction: 'ltr' }}>
                  {time}
                </span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
