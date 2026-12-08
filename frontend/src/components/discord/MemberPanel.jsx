import React from 'react';
import { Crown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getDisplayName } from './discordConstants';

export default function MemberPanel({
  isOpen = true,
  activeChannel,
  burnoutScore = 0,
  tasks = [],
  onSelectMember,
}) {
  const { user } = useAuth();
  const ownerName = getDisplayName(user, 'Sovereign Owner');
  const activeCount = Array.isArray(tasks)
    ? tasks.filter((t) => t.status !== 'completed' && t.status !== 'done').length
    : 0;
  const channelSlug =
    typeof activeChannel === 'string' ? activeChannel : activeChannel?.slug || 'today-schedule';

  const onlineMembers = [
    {
      id: 'owner',
      name: ownerName,
      role: 'Sovereign Owner',
      status: 'online',
      isOwner: true,
      activity: `${activeCount} active tasks in #${channelSlug}`,
      bio: 'Primary operator of Lumina Sovereign OS.',
      roles: [
        { name: 'Owner', color: '#FEE75C' },
        { name: 'Admin', color: '#5865F2' },
      ],
    },
  ];

  const agentMembers = [
    {
      id: 'cpl-solver',
      name: 'Lumina CPL',
      role: 'Cognitive Priority Engine',
      status: 'online',
      isApp: true,
      activity: 'Monitoring daily energy budget',
      bio: 'Deterministic task ranking using urgency, leverage, and energy fit.',
      roles: [{ name: 'System Engine', color: '#5865F2' }],
    },
    {
      id: 'burnout-guardian',
      name: 'Burnout Guardian',
      role: 'EMA Telemetry Agent',
      status: burnoutScore > 75 ? 'dnd' : 'idle',
      isApp: true,
      activity: burnoutScore > 75 ? `High Risk (${Math.round(burnoutScore)}%)` : 'Idle - Ready to optimize',
      bio: 'Tracks continuous EMA fatigue index and triggers overload recovery.',
      roles: [{ name: 'Biometric Telemetry', color: '#3BA55D' }],
    },
    {
      id: 'socratic-agent',
      name: 'Socratic Agent',
      role: 'Task Decomposition AI',
      status: 'online',
      isApp: true,
      activity: 'Ready in #socratic-scoping',
      bio: 'Decomposes complex goals into concrete energy-scoped subtasks.',
      roles: [{ name: 'Intelligence', color: '#EB459E' }],
    },
    {
      id: 'dp-rag',
      name: 'DP-RAG Vault',
      role: 'SQLite BM25 Indexer',
      status: 'idle',
      isApp: true,
      activity: 'Local encrypted retrieval active',
      bio: 'Pure-Python BM25 retrieval over sovereign SQLite notes and tasks.',
      roles: [{ name: 'Vault Core', color: '#FAA61A' }],
    },
  ];

  const renderGroup = (title, groupList) => (
    <div className="discord-member-group" key={title}>
      <div className="discord-member-group-title">
        {title} - {groupList.length}
      </div>
      {groupList.map((m) => (
        <button
          key={m.id}
          type="button"
          className="discord-member-item"
          onClick={() => onSelectMember && onSelectMember(m)}
        >
          <div className="discord-member-avatar-wrap">
            <div className="discord-member-avatar-circle">{m.name.charAt(0).toUpperCase()}</div>
            <div className={`discord-status-dot status-${m.status}`} aria-hidden="true" />
          </div>
          <div className="discord-member-info">
            <div className="discord-member-name-row">
              <span className="discord-member-name">{m.name}</span>
              {m.isOwner && <Crown size={13} className="discord-crown-icon" aria-label="Owner" />}
              {m.isApp && <span className="discord-app-badge">APP</span>}
            </div>
            <span className="discord-member-activity">{m.activity}</span>
          </div>
        </button>
      ))}
    </div>
  );

  return (
    <aside
      className={`discord-member-panel ${isOpen ? 'open' : 'closed'}`}
      aria-label="Members List"
      aria-hidden={!isOpen}
    >
      <div className="discord-member-scroll">
        {renderGroup('ONLINE', onlineMembers)}
        {renderGroup('SYSTEM AGENTS', agentMembers)}
      </div>
    </aside>
  );
}
