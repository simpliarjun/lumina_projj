import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

function TestConsumer() {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading auth...</div>;
  if (!user) return <div>Anonymous user</div>;
  return <div>Authenticated as {user.email} ({user.role})</div>;
}

describe('AuthContext', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('initializes as anonymous when /api/auth/me returns 401', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: 'Not authenticated' })
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByText('Loading auth...')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Anonymous user')).toBeInTheDocument();
    });
  });

  it('restores authenticated session when /api/auth/me returns 200', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: 1,
        email: 'founder@lumina.local',
        role: 'admin',
        full_name: 'Lead Founder',
        display_name: 'Founder'
      })
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Authenticated as founder@lumina.local (admin)')).toBeInTheDocument();
    });
  });
});
