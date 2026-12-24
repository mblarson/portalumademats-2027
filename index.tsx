import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import "./landing.css";
import "./lidera.css";

// GLOBAL ERROR HANDLERS FOR DEBUGGING
window.addEventListener('error', (event) => {
  console.error("🚨 [GLOBAL ERROR CAUGHT]:", event.message, event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error("🚨 [UNHANDLED PROMISE REJECTION]:", event.reason);
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
