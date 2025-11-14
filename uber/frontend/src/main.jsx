// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { BrowserRouter } from 'react-router-dom';
import { UserProvider } from './context/UserContext.jsx';
import { CaptainProvider } from './context/CaptainContext.jsx'; // ✅ Fixed spelling
import { SocketProvider } from './context/SocketContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SocketProvider>
        <UserProvider>
          <CaptainProvider>
            <App />
          </CaptainProvider>
        </UserProvider>
      </SocketProvider>
    </BrowserRouter>
  </React.StrictMode>,
);