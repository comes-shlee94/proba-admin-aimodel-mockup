import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
import './index.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('#root element is missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
