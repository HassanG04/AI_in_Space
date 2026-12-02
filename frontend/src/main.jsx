import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/interface.css';
import './styles/motion.css';
import './styles/workspace.css';
import './styles/accessibility.css';
import App from './App.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import AudioProvider from './features/audio/AudioProvider.jsx';
import AccessibilityProvider from './features/accessibility/AccessibilityProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider><AudioProvider><AuthProvider><App /></AuthProvider></AudioProvider></AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>,
);
