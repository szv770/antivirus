import React, { useState } from 'react';
import useAdminState from './hooks/useAdminState.js';
import AdminLayout from './components/AdminLayout.jsx';
import LivePreview from './components/LivePreview.jsx';
import ScreenControls from './components/ScreenControls.jsx';
import SlideManager from './components/SlideManager.jsx';
import MessageComposer from './components/MessageComposer.jsx';
import PinnedManager from './components/PinnedManager.jsx';
import CustomDaysEditor from './components/CustomDaysEditor.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import ImageUploader from './components/ImageUploader.jsx';
import { colors, adminFonts, buttonPrimary } from './styles/admin-tokens.js';

export default function App() {
  const [activeSection, setActiveSection] = useState('slides');
  const {
    state, loading, error, retry,
    updateSettings, updateSlides, createSlide, deleteSlide,
    createMessage, deleteMessage,
    createPinned, updatePinned, deletePinned,
    createCustomDay, deleteCustomDay,
    refresh, screenCommand,
  } = useAdminState();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: colors.bg,
      }}>
        <span style={{
          fontFamily: adminFonts.englishDisplay,
          fontSize: '20px',
          color: colors.dim,
          fontStyle: 'italic',
        }}>
          Loading...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        background: colors.bg,
      }}>
        <span style={{
          fontFamily: adminFonts.englishBody,
          fontSize: '16px',
          color: colors.danger,
        }}>
          {error}
        </span>
        <button style={buttonPrimary} onClick={retry}>
          Retry
        </button>
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'slides':
        return (
          <SlideManager
            slides={state?.slides || []}
            onUpdate={updateSlides}
            onCreate={createSlide}
            onDelete={deleteSlide}
          />
        );
      case 'messages':
        return (
          <MessageComposer
            messages={state?.messages || []}
            onCreate={createMessage}
            onDelete={deleteMessage}
          />
        );
      case 'pinned':
        return (
          <PinnedManager
            pinned={state?.pinned || []}
            onCreate={createPinned}
            onDelete={deletePinned}
          />
        );
      case 'custom-days':
        return (
          <CustomDaysEditor
            customDays={state?.customDays || []}
            onCreate={createCustomDay}
            onDelete={deleteCustomDay}
          />
        );
      case 'images':
        return (
          <ImageUploader
            onSlideCreated={createSlide}
          />
        );
      case 'settings':
        return (
          <SettingsPanel
            settings={state?.settings || {}}
            onSave={updateSettings}
          />
        );
      default:
        return null;
    }
  };

  const previewSlot = (
    <>
      <LivePreview />
      <ScreenControls onCommand={screenCommand} onRefresh={refresh} />
    </>
  );

  return (
    <AdminLayout
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      preview={previewSlot}
    >
      {renderSection()}
    </AdminLayout>
  );
}
