/**
 * Shared Discord workspace hierarchy: guilds, categorized channels, and route lookup.
 */

export const GUILDS = [
  {
    id: 'lumina',
    name: 'Lumina Sovereign OS',
    shortName: 'L',
    iconType: 'bolt',
    defaultPath: '/',
  },
  {
    id: 'ai',
    name: 'Sovereign Intelligence',
    shortName: 'AI',
    iconType: 'sparkles',
    defaultPath: '/ai',
  },
  {
    id: 'studio',
    name: 'Creator Studio',
    shortName: 'CS',
    iconType: 'video',
    defaultPath: '/studio',
  },
  {
    id: 'vault',
    name: 'Sovereign Vault',
    shortName: 'SV',
    iconType: 'shield',
    defaultPath: '/finance',
  },
];

export const GUILD_CHANNELS = {
  lumina: {
    serverTitle: 'Lumina Sovereign OS',
    categories: [
      {
        id: 'focus-execution',
        name: 'FOCUS & EXECUTION',
        channels: [
          {
            id: 'today-schedule',
            slug: 'today-schedule',
            path: '/',
            topic: 'Daily calendar timeline & CPL priority stream',
            icon: 'hash',
          },
          {
            id: 'inbox-capture',
            slug: 'inbox-capture',
            path: '/inbox',
            topic: 'Unscheduled task triage & energy estimation',
            icon: 'hash',
          },
          {
            id: 'overload-replan',
            slug: 'overload-replan',
            path: '/replan',
            topic: 'Algorithmic energy debt recovery & schedule rebalance',
            icon: 'hash',
          },
        ],
      },
      {
        id: 'telemetry-health',
        name: 'TELEMETRY & HEALTH',
        channels: [
          {
            id: 'realtime-ergonomics',
            slug: 'realtime-ergonomics',
            path: '/ergonomics',
            topic: 'Burnout EMA risk score & biometric recovery metrics',
            icon: 'voice',
          },
          {
            id: 'capacity-load',
            slug: 'capacity-load',
            path: '/health',
            topic: 'Sustainable cognitive load & sleep window analytics',
            icon: 'voice',
          },
        ],
      },
    ],
  },
  ai: {
    serverTitle: 'Sovereign Intelligence',
    categories: [
      {
        id: 'intelligence-core',
        name: 'INTELLIGENCE CORE',
        channels: [
          {
            id: 'socratic-scoping',
            slug: 'socratic-scoping',
            path: '/ai',
            topic: 'Socratic project decomposition into atomic scheduled tasks',
            icon: 'sparkles',
          },
          {
            id: 'dp-rag-vault',
            slug: 'dp-rag-vault',
            path: '/ai?tab=rag',
            topic: 'BM25 local knowledge retrieval over private SQLite records',
            icon: 'hash',
          },
        ],
      },
    ],
  },
  studio: {
    serverTitle: 'Creator Studio',
    categories: [
      {
        id: 'creator-workspace',
        name: 'CREATOR WORKSPACE',
        channels: [
          {
            id: 'video-clustering',
            slug: 'video-clustering',
            path: '/studio',
            topic: 'AI video asset tagging, scripts & production sprints',
            icon: 'hash',
          },
          {
            id: 'trend-radar',
            slug: 'trend-radar',
            path: '/trends',
            topic: 'Real-time signal detection & viral topic velocity',
            icon: 'hash',
          },
          {
            id: 'brand-sponsorships',
            slug: 'brand-sponsorships',
            path: '/brands',
            topic: 'Sponsor outreach pipeline, deliverables & rate tracking',
            icon: 'hash',
          },
          {
            id: 'omnichannel-sync',
            slug: 'omnichannel-sync',
            path: '/social',
            topic: 'Cross-platform cadence & SQLite social metric sync',
            icon: 'hash',
          },
          {
            id: 'campaigns-crm',
            slug: 'campaigns-crm',
            path: '/marketing',
            topic: 'Launch checklists, ad spend & attribution campaigns',
            icon: 'hash',
          },
        ],
      },
    ],
  },
  vault: {
    serverTitle: 'Sovereign Vault',
    categories: [
      {
        id: 'security-governance',
        name: 'SECURITY & GOVERNANCE',
        channels: [
          {
            id: 'client-crm',
            slug: 'client-crm',
            path: '/finance',
            topic: 'Client retainers, invoices & sovereign cashflow ledger',
            icon: 'lock',
          },
          {
            id: 'privacy-vault',
            slug: 'privacy-vault',
            path: '/privacy',
            topic: 'Local AES-256-GCM encrypted notes & data sovereignty settings',
            icon: 'lock',
          },
          {
            id: 'admin-control-plane',
            slug: 'admin-control-plane',
            path: '/admin',
            topic: 'RBAC accounts, WAF telemetry & signed audit trails',
            icon: 'lock',
          },
          {
            id: 'workspace-settings',
            slug: 'workspace-settings',
            path: '/settings',
            topic: 'Chronotype preferences, audio alerts & JSON data backup',
            icon: 'lock',
          },
        ],
      },
    ],
  },
};

export const ALL_CHANNELS = Object.entries(GUILD_CHANNELS).flatMap(([guildId, group]) =>
  group.categories.flatMap((cat) =>
    cat.channels.map((ch) => ({
      ...ch,
      guildId,
      guildName: group.serverTitle,
      categoryName: cat.name,
    }))
  )
);

export function getDisplayName(user, fallback = 'Sovereign Operator') {
  return (
    user?.displayName ||
    user?.fullName ||
    user?.name ||
    user?.username ||
    user?.email?.split('@')[0] ||
    fallback
  );
}

export function getLocalDateISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveChannelFromLocation(pathname, search = '') {
  const fullPath = search ? `${pathname}${search}` : pathname;
  const exactMatch = ALL_CHANNELS.find((ch) => ch.path === fullPath);
  if (exactMatch) {
    return exactMatch;
  }
  const pathMatch = ALL_CHANNELS.find((ch) => ch.path.split('?')[0] === pathname);
  return pathMatch || ALL_CHANNELS[0];
}
