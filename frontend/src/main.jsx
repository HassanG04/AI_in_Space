import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/interface.css';
import App from './App.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import AudioProvider from './features/audio/AudioProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AudioProvider><AuthProvider><App /></AuthProvider></AudioProvider>
    </BrowserRouter>
  </StrictMode>,
);
