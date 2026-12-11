import React from 'react';
import { AppProvider } from './context/AppContext';
import { LiveVoiceProvider } from './context/LiveVoiceProvider';
import { AppShell } from './components/AppShell';

export default function App() {
  return (
    <AppProvider>
      <LiveVoiceProvider>
        <AppShell />
      </LiveVoiceProvider>
    </AppProvider>
  );
}
