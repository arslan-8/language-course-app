import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import StudentFormPage from './pages/StudentFormPage';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';
import RecordsPage from './pages/RecordsPage';
import RootLayout from './layouts/RootLayout';
import { ToastProvider } from './components/Toast';
import HealthGate from './components/HealthGate';
import RequireAuth from './components/RequireAuth';

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <StudentFormPage /> },
      { path: 'records', element: <RecordsPage /> }, // <-- public list
      { path: 'login', element: <LoginPage /> },
      { path: 'admin', element: <RequireAuth><AdminPage /></RequireAuth> },
    ],
  },
]);

export default function App() {
  return (
    <ToastProvider>
      <HealthGate>
        <RouterProvider router={router} />
      </HealthGate>
    </ToastProvider>
  );
}