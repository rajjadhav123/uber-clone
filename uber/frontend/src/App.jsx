import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import UserLogin from './pages/UserLogin';
import UserSignup from './pages/UserSignup';
import CaptainLogin from './pages/CaptainLogin';
import CaptainSignup from './pages/CaptainSignup';
import CaptainHome from './pages/CaptainHome';
import Start from './pages/Start';
import UserProtectWrapper from './pages/UserProtectWrapper';
import CaptainProtectWrapper from './pages/CaptainProtectWrapper';
import UserLogout from './pages/UserLogout';
import CaptainLogout from './pages/CaptainLogout';
import Riding from './pages/Riding';
import CaptainRiding from './pages/CaptainRiding';
import { UserProvider } from './context/UserContext';
import { CaptainProvider } from './context/CaptainContext';
import { SocketProvider } from './context/SocketContext';

const App = () => {
  return (
    <SocketProvider>
      <UserProvider>
        <CaptainProvider>
          <Routes>
            <Route path='/' element={<Start />} />
            <Route path='/login' element={<UserLogin />} />
            <Route path='/riding' element={<Riding />} />
            <Route path='/captain-riding' element={<CaptainRiding />} />
            <Route path='/signup' element={<UserSignup />} />
            <Route path='/captain-login' element={<CaptainLogin />} />
            <Route path='/captain-signup' element={<CaptainSignup />} />
            <Route path='/home' element={
              <UserProtectWrapper>
                <Home />
              </UserProtectWrapper>
            } />
            <Route path='/user/logout' element={
              <UserProtectWrapper>
                <UserLogout />
              </UserProtectWrapper>
            } />
            <Route path='/captain-home' element={
              <CaptainProtectWrapper>
                <CaptainHome />
              </CaptainProtectWrapper>
            } />
            <Route path='/captain/logout' element={
              <CaptainProtectWrapper>
                <CaptainLogout />
              </CaptainProtectWrapper>
            } />
          </Routes>
        </CaptainProvider>
      </UserProvider>
    </SocketProvider>
  );
};

export default App;