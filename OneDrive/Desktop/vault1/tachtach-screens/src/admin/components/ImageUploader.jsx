import React, { useState, useRef } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary, buttonSecondary, buttonDanger } from '../styles/admin-tokens.js';

const DISPLAY_MODES = [
  { value: 'fit', label: 'Fit (show full image)' },
  { value: 'fill', label: 'Fill (crop to cover)' },
  { value: 'stretch', label: 'Stretch' },
];

const EDGE_TREATMENTS = [
  { value: 'blur', label: 'Blur' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export default function ImageUploader({ onSlideCreated }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [displayMode, setDisplayMode] = useState('fit');
  const [edgeTreatment, setEdgeTreatment] = useState('blur');
  const [duration, setDuration] = useState(10);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'X-CSRF-Token': getCsrfToken() },
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddSlide = () => {
    if (!result) return;
    onSlideCreated({
      type: 'IMAGE_SLIDE',
      imageUrl: `/uploads/${result.filename}`,
      blurUrl: `/uploads/${result.blurFilename}`,
      dominantColor: result.dominantColor,
      displayMode,
      edgeTreatment: displayMode === 'fit' ? edgeTreatment : undefined,
      enabled: true,
      duration,
    });
    setResult(null);
    setDisplayMode('fit');
    setEdgeTreatment('blur');
    setDuration(10);
  };

  const handleDiscard = async () => {
    if (result) {
      try {
        await fetch(`/api/images/${result.id}`, {
          method: 'DELETE',
          headers: { 'X-CSRF-Token': getCsrfToken() },
        });
      } catch { /* ignore */ }
    }
    setResult(null);
  };

  const sectionStyle = {
    background: colors.surface,
    border: `1px solid ${colors.muted}`,
    borderRadius: '8px',
    padding: '24px',
  };

  const labelStyle = {
    fontFamily: adminFonts.hebrewPrimary,
    fontSize: '14px',
    color: colors.dim,
    marginBottom: '6px',
    display: 'block',
  };

  const selectStyle = {
    ...inputStyle,
    appearance: 'none',
    cursor: 'pointer',
  };

  return (
    <div>
      <h2 style={{
        fontFamily: adminFonts.hebrewDisplay,
        fontSize: '24px',
        color: colors.gold,
        marginBottom: '20px',
      }}>
        {'העלאת תמונות'}
      </h2>

      <div style={sectionStyle}>
        {/* Upload area */}
        {!result && (
          <div style={{ textAlign: 'center' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              style={{
                ...buttonPrimary,
                opacity: uploading ? 0.6 : 1,
                padding: '12px 32px',
                fontSize: '16px',
              }}
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Choose Image'}
            </button>
            <p style={{
              fontFamily: adminFonts.englishBody,
              fontSize: '13px',
              color: colors.dim,
              marginTop: '12px',
            }}>
              JPEG, PNG, or WebP — max 10 MB
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <p style={{
            fontFamily: adminFonts.englishBody,
            fontSize: '14px',
            color: colors.danger,
            marginTop: '12px',
            textAlign: 'center',
          }}>
            {error}
          </p>
        )}

        {/* Result preview + options */}
        {result && (
          <div>
            <div style={{
              borderRadius: '6px',
              overflow: 'hidden',
              marginBottom: '20px',
              background: '#000',
              textAlign: 'center',
            }}>
              <img
                src={`/uploads/${result.filename}`}
                alt="Uploaded preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: '300px',
                  objectFit: 'contain',
                }}
              />
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '20px',
            }}>
              {/* Display mode */}
              <div>
                <label style={labelStyle}>Display Mode</label>
                <select
                  style={selectStyle}
                  value={displayMode}
                  onChange={(e) => setDisplayMode(e.target.value)}
                >
                  {DISPLAY_MODES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>

              {/* Edge treatment (only for fit mode) */}
              {displayMode === 'fit' && (
                <div>
                  <label style={labelStyle}>Edge Treatment</label>
                  <select
                    style={selectStyle}
                    value={edgeTreatment}
                    onChange={(e) => setEdgeTreatment(e.target.value)}
                  >
                    {EDGE_TREATMENTS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Duration */}
              <div>
                <label style={labelStyle}>Duration (seconds)</label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Dimensions info */}
            <p style={{
              fontFamily: adminFonts.englishBody,
              fontSize: '12px',
              color: colors.dim,
              marginBottom: '16px',
            }}>
              {result.width} x {result.height}px — Dominant color:{' '}
              <span style={{
                display: 'inline-block',
                width: '12px',
                height: '12px',
                borderRadius: '2px',
                background: result.dominantColor,
                verticalAlign: 'middle',
                marginLeft: '4px',
              }} />
            </p>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button style={buttonPrimary} onClick={handleAddSlide}>
                Add as Slide
              </button>
              <button style={buttonSecondary} onClick={handleDiscard}>
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
