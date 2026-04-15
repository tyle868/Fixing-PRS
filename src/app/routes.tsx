import React from 'react';
import { createHashRouter, Navigate } from 'react-router';
import { LoginPage } from './pages/LoginPage';
import { MainPage } from './pages/MainPage';
import { useApp } from './context/AppContext';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (currentUser) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export const router = createHashRouter([
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
