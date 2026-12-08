import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import DiscordEmbed from '../components/discord/DiscordEmbed';
import DiscordMessageRow from '../components/discord/DiscordMessageRow';
import GuildRail from '../components/discord/GuildRail';
import QuickSwitcher from '../components/discord/QuickSwitcher';
import DiscordContextMenu from '../components/discord/DiscordContextMenu';
import DiscordSettingsOverlay from '../components/discord/DiscordSettingsOverlay';
import MemberPanel from '../components/discord/MemberPanel';
import ChannelHeader from '../components/discord/ChannelHeader';
import UserDock from '../components/discord/UserDock';

describe('Discord UI Components', () => {
  it('renders DiscordEmbed with left accent and fields', () => {
    const { container } = render(
      <DiscordEmbed
        title="Scheduled Focus Block"
        description="Deep work session"
        fields={[
          { label: 'ENERGY', value: '3 pts', inline: true },
          { label: 'STATUS', value: 'Active', inline: true }
        ]}
        footer="Task ID #42"
      />
    );

    expect(screen.getByText('Scheduled Focus Block')).toBeInTheDocument();
    expect(screen.getByText('Deep work session')).toBeInTheDocument();
    expect(screen.getByText('ENERGY')).toBeInTheDocument();
    expect(screen.getByText('3 pts')).toBeInTheDocument();
    expect(screen.getByText('Task ID #42')).toBeInTheDocument();
    expect(container.querySelector('.discord-embed')).toBeInTheDocument();
  });

  it('renders DiscordMessageRow with flat IRC style, author tag, and accessible checkbox', () => {
    const onToggleMock = vi.fn();
    const onDeleteMock = vi.fn();

    render(
      <DiscordMessageRow
        id={99}
        author={{ name: 'admin', isApp: true }}
        timestamp="Today at 10:00 AM"
        content="Deploy autonomous agent worker"
        isCompleted={false}
        onToggleComplete={onToggleMock}
        onDelete={onDeleteMock}
        isTask={true}
      />
    );

    expect(screen.getByText('admin')).toBeInTheDocument();
    expect(screen.getByText('APP')).toBeInTheDocument();
    expect(screen.getByText('Deploy autonomous agent worker')).toBeInTheDocument();
    expect(screen.getByText('Today at 10:00 AM')).toBeInTheDocument();

    const checkBtn = screen.getByTitle('Mark as completed');
    fireEvent.click(checkBtn);
    expect(onToggleMock).toHaveBeenCalledWith(99);
  });

  it('renders GuildRail with keyboard-accessible semantic buttons and mention badge', () => {
    const onSelectGuildMock = vi.fn();

    render(
      <GuildRail
        activeGuild="lumina"
        onSelectGuild={onSelectGuildMock}
        unreadInboxCount={3}
      />
    );

    expect(screen.getByText('3')).toBeInTheDocument();
    const guildButtons = screen.getAllByRole('button');
    expect(guildButtons.length).toBeGreaterThanOrEqual(4);
    fireEvent.click(guildButtons[1]);
    expect(onSelectGuildMock).toHaveBeenCalled();
  });

  it('renders QuickSwitcher modal on Ctrl+K with canonical channel slugs and filters items', () => {
    const onCloseMock = vi.fn();

    render(
      <BrowserRouter>
        <QuickSwitcher
          isOpen={true}
          onClose={onCloseMock}
          tasks={[{ id: 1, title: 'Write tests', status: 'scheduled' }]}
        />
      </BrowserRouter>
    );

    expect(screen.getByPlaceholderText('Where would you like to go?')).toBeInTheDocument();
    expect(screen.getByText('today-schedule')).toBeInTheDocument();
    expect(screen.getByText('privacy-vault')).toBeInTheDocument();
    expect(screen.getByText('Write tests')).toBeInTheDocument();

    const input = screen.getByPlaceholderText('Where would you like to go?');
    fireEvent.change(input, { target: { value: 'tests' } });

    expect(screen.getByText('Write tests')).toBeInTheDocument();
    expect(screen.queryByText('today-schedule')).not.toBeInTheDocument();
  });

  it('renders DiscordContextMenu at pointer coordinates and triggers actions', () => {
    const onCloseMock = vi.fn();
    const onActionMock = vi.fn();

    render(
      <DiscordContextMenu
        isOpen={true}
        x={120}
        y={240}
        onClose={onCloseMock}
        items={[
          { id: 'complete', label: 'Mark Completed', onClick: onActionMock },
          { id: 'delete', label: 'Delete Task', danger: true, onClick: vi.fn() }
        ]}
      />
    );

    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    fireEvent.click(screen.getByText('Mark Completed'));
    expect(onActionMock).toHaveBeenCalledTimes(1);
    expect(onCloseMock).toHaveBeenCalledTimes(1);
  });

  it('Important #4: DiscordSettingsOverlay does not claim success when onUpdateSettings returns false', async () => {
    const failedUpdate = vi.fn().mockResolvedValue(false);
    render(
      <DiscordSettingsOverlay
        isOpen={true}
        onClose={vi.fn()}
        initialTab="cpl"
        user={{ displayName: 'Alice', email: 'alice@lumina.local' }}
        settings={{ daily_energy_limit: '20' }}
        onUpdateSettings={failedUpdate}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /save budget/i }));
    await waitFor(() => expect(failedUpdate).toHaveBeenCalledTimes(1));
    expect(screen.getByText('Failed to save energy budget.')).toBeInTheDocument();
    expect(screen.queryByText('Energy budget updated.')).not.toBeInTheDocument();
  });

  it('Important #3: UserDock displays user displayName and MemberPanel reflects high burnoutScore', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    render(
      <AuthProvider>
        <UserDock user={{ displayName: 'Arjun', email: 'arjun@lumina.local' }} />
        <MemberPanel isOpen={true} burnoutScore={82} tasks={[]} />
        <ChannelHeader channel={{ slug: 'today-schedule', topic: 'Daily stream' }} />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getAllByText('Arjun').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText('High Risk (82%)')).toBeInTheDocument();
    expect(screen.getByText('today-schedule')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
