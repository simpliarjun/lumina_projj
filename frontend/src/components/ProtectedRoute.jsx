import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthModal from './AuthModal';

export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="view-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="skeleton skeleton-card" style={{ width: '200px', textAlign: 'center' }}>
          <div className="skeleton-title" style={{ margin: '0 auto' }} />
          <div className="skeleton-text" style={{ margin: '0 auto' }} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthModal />;
  }

  return <Outlet />;
}
