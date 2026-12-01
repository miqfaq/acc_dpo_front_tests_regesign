/* eslint-disable no-extend-native */
import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { RoutesPaths } from './constants/commonConstants';
import { LoginPage } from './pages/auth/LoginPage';
import { RegistrationPage } from './pages/auth/RegistrationPage';
import { ProfilePage } from './pages/profilePage/ProfilePage';

export const App: React.FC = () => {
    return (
        <Routes>
            <Route path={RoutesPaths.Login} element={<LoginPage />} />
            <Route path={RoutesPaths.Registration} element={<RegistrationPage />} />
            <Route path={RoutesPaths.Profile} element={<ProfilePage />} />
        </Routes>
    );
};