import React, { useState } from 'react';
import { colors, buttonSecondary, adminFonts } from '../styles/admin-tokens.js';

export default function ScreenControls({ onCommand, onRefresh }) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try { await onRefresh(); } finally { setRefreshing(false); }
  };

  const btnStyle = { ...buttonSecondary, padding: '6px 12px', fontSize: '13px' };

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '6px',
      marginTop: '12px',
      paddingTop: '12px',
      borderTop: `1px solid ${colors.muted}`,
    }}>
      <button style={btnStyle} onClick={() => onCommand('pause')}>Pause</button>
      <button style={btnStyle} onClick={() => onCommand('resume')}>Resume</button>
      <button style={btnStyle} onClick={() => onCommand('advance')}>Next</button>
      <button style={btnStyle} onClick={() => onCommand('blank')}>Blank</button>
      <button
        style={{ ...btnStyle, color: colors.gold, borderColor: colors.goldBd }}
        onClick={handleRefresh}
        disabled={refreshing}
      >
        {refreshing ? 'Refreshing...' : 'Refresh Data'}
      </button>
    </div>
  );
}
