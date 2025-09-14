import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthed } from '../lib/api';

export default function RequireAuth({ children }: { children: React.ReactElement }) {
  const authed = isAuthed();
  const location = useLocation();

  if (!authed) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}