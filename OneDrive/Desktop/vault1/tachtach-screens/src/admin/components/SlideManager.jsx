import React, { useState, useRef } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary, buttonSecondary } from '../styles/admin-tokens.js';

const BUILT_IN_TYPES = ['ZMANIM', 'LIMUDIM', 'HAYOM_YOM', 'PIRKEI_AVOS'];

const BUILT_IN_LABELS = {
  ZMANIM: '\u05D6\u05DE\u05E0\u05D9\u05DD',
  LIMUDIM: '\u05DC\u05D9\u05DE\u05D5\u05D3\u05D9\u05DD',
  HAYOM_YOM: '\u05D4\u05D9\u05D5\u05DD \u05D9\u05D5\u05DD',
  PIRKEI_AVOS: '\u05E4\u05E8\u05E7\u05D9 \u05D0\u05D1\u05D5\u05EA',
};

const TEMPLATES = [
  { value: 'headline', label: 'Headline' },
  { value: 'quote', label: 'Quote' },
  { value: 'info', label: 'Info' },
  { value: 'announcement', label: 'Announcement' },
];

function ToggleSwitch({ on, onChange }) {
  return (
    <div
      onClick={onChange}
      style={{
        width: 36, height: 20, borderRadius: '10px',
        background: on ? colors.gold : colors.muted,
        position: 'relative', cursor: 'pointer',
        transition: 'background .2s', flexShrink: 0,
      }}
    >
      <div style={{
        width: 16, height: 16, borderRadius: '8px',
        background: colors.bg, position: 'absolute',
        top: 2, left: on ? 18 : 2, transition: 'left .2s',
      }} />
    </div>
  );
}

export default function SlideManager({ slides = [], onUpdate, onCreate, onDelete }) {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    template: 'headline', titleHe: '', titleEn: '', bodyHe: '', bodyEn: '', attribution: '', duration: 12,
  });
  const dragItem = useRef(null);
  const dragOver = useRef(null);

  const handleToggle = (index) => {
    const updated = slides.map((s, i) =>
      i === index ? { ...s, enabled: !s.enabled } : s
    );
    onUpdate(updated);
  };

  const handleDuration = (index, dur) => {
    const updated = slides.map((s, i) =>
      i === index ? { ...s, duration: Number(dur) || 0 } : s
    );
    onUpdate(updated);
  };

  const handleDragStart = (index) => { dragItem.current = index; };
  const handleDragEnter = (index) => { dragOver.current = index; };
  const handleDragEnd = () => {
    if (dragItem.current === null || dragOver.current === null) return;
    const reordered = [...slides];
    const [removed] = reordered.splice(dragItem.current, 1);
    reordered.splice(dragOver.current, 0, removed);
    dragItem.current = null;
    dragOver.current = null;
    onUpdate(reordered);
  };

  const handleCreate = async () => {
    await onCreate({
      type: 'custom',
      template: form.template,
      titleHe: form.titleHe,
      titleEn: form.titleEn,
      bodyHe: form.bodyHe,
      bodyEn: form.bodyEn,
      attribution: form.attribution || undefined,
      duration: form.duration,
    });
    setForm({ template: 'headline', titleHe: '', titleEn: '', bodyHe: '', bodyEn: '', attribution: '', duration: 12 });
    setShowCreate(false);
  };

  const getLabel = (slide) => {
    if (BUILT_IN_TYPES.includes(slide.type)) return BUILT_IN_LABELS[slide.type] || slide.type;
    return slide.titleHe || slide.titleEn || slide.template || 'Custom';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: adminFonts.hebrewDisplay, fontSize: '24px', color: colors.gold }}>
          {'\u05E9\u05E7\u05D5\u05E4\u05D9\u05D5\u05EA'}
        </h2>
        <button style={buttonPrimary} onClick={() => setShowCreate(!showCreate)}>
          + New Slide
        </button>
      </div>

      {/* Slide list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {slides.map((slide, idx) => (
          <div
            key={slide.id || idx}
            draggable
            onDragStart={() => handleDragStart(idx)}
            onDragEnter={() => handleDragEnter(idx)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => e.preventDefault()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 14px',
              background: colors.surface,
              borderRadius: '4px',
              cursor: 'grab',
            }}
          >
            <span style={{ color: colors.muted, fontSize: '18px', cursor: 'grab', userSelect: 'none' }}>
              {'\u2261'}
            </span>
            <ToggleSwitch on={slide.enabled !== false} onChange={() => handleToggle(idx)} />
            <span style={{
              flex: 1,
              fontFamily: adminFonts.hebrewPrimary,
              fontSize: '14px',
              color: colors.text,
              direction: 'rtl',
            }}>
              {getLabel(slide)}
            </span>
            <input
              type="number"
              value={slide.duration || 0}
              onChange={(e) => handleDuration(idx, e.target.value)}
              style={{ ...inputStyle, width: '56px', textAlign: 'center', padding: '4px' }}
            />
            {!BUILT_IN_TYPES.includes(slide.type) && (
              <button
                onClick={() => onDelete(slide.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: colors.danger,
                  fontSize: '18px',
                  cursor: 'pointer',
                  padding: '0 4px',
                }}
              >
                {'\u00D7'}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Create form */}
      {showCreate && (
        <div style={{
          marginTop: '24px',
          padding: '20px',
          background: colors.surface,
          borderRadius: '4px',
          border: `1px solid ${colors.muted}`,
        }}>
          <h3 style={{
            fontFamily: adminFonts.englishBody,
            fontSize: '16px',
            color: colors.text,
            marginBottom: '16px',
          }}>
            New Slide
          </h3>

          {/* Template selector */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Template</label>
            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
              {TEMPLATES.map(t => (
                <button
                  key={t.value}
                  onClick={() => setForm(f => ({ ...f, template: t.value }))}
                  style={{
                    ...buttonSecondary,
                    padding: '6px 14px',
                    fontSize: '13px',
                    background: form.template === t.value ? colors.goldBg : 'transparent',
                    borderColor: form.template === t.value ? colors.gold : colors.muted,
                    color: form.template === t.value ? colors.gold : colors.text,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title inputs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Title (Hebrew)</label>
              <textarea
                value={form.titleHe}
                onChange={(e) => setForm(f => ({ ...f, titleHe: e.target.value }))}
                rows={2}
                style={{ ...inputStyle, marginTop: '4px', resize: 'vertical', direction: 'rtl' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Title (English)</label>
              <textarea
                value={form.titleEn}
                onChange={(e) => setForm(f => ({ ...f, titleEn: e.target.value }))}
                rows={2}
                style={{ ...inputStyle, marginTop: '4px', resize: 'vertical' }}
              />
            </div>
          </div>

          {/* Body inputs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Body (Hebrew)</label>
              <textarea
                value={form.bodyHe}
                onChange={(e) => setForm(f => ({ ...f, bodyHe: e.target.value }))}
                rows={3}
                style={{ ...inputStyle, marginTop: '4px', resize: 'vertical', direction: 'rtl' }}
              />
            </div>
            <div>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Body (English)</label>
              <textarea
                value={form.bodyEn}
                onChange={(e) => setForm(f => ({ ...f, bodyEn: e.target.value }))}
                rows={3}
                style={{ ...inputStyle, marginTop: '4px', resize: 'vertical' }}
              />
            </div>
          </div>

          {/* Attribution for quote */}
          {form.template === 'quote' && (
            <div style={{ marginBottom: '12px' }}>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Attribution</label>
              <input
                type="text"
                value={form.attribution}
                onChange={(e) => setForm(f => ({ ...f, attribution: e.target.value }))}
                style={{ ...inputStyle, marginTop: '4px' }}
              />
            </div>
          )}

          {/* Duration + submit */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px' }}>
            <div>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Duration (s)</label>
              <input
                type="number"
                value={form.duration}
                onChange={(e) => setForm(f => ({ ...f, duration: Number(e.target.value) || 0 }))}
                style={{ ...inputStyle, marginTop: '4px', width: '80px' }}
              />
            </div>
            <button style={buttonPrimary} onClick={handleCreate}>
              Create Slide
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
