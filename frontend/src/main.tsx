import './asaas-ui/styles/index.css';
import './styles/app.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Ambient, startIconPress, ToastProvider } from './asaas-ui';
import App from './App';

startIconPress();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <Ambient />
      <App />
    </ToastProvider>
  </StrictMode>,
);
