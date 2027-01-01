import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './lib/i18n';
import { initTheme } from './lib/theme';
import { initNativeApp } from './lib/native';
import { initAlertPush } from './lib/pushAlerts';
import './index.css';

initTheme();
initNativeApp();
initAlertPush();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
