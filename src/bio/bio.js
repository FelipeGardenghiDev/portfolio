import './bio.css';
import QRCode from 'qrcode';

const BIO_CANONICAL_URL = 'https://felipegardenghi.com.br/bio';
const GH_CACHE_KEY = 'felipe_bio_github_cache_v1';
const DISCORD_CACHE_KEY = 'felipe_bio_discord_cache_v1';
const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const ICONS = {
  instagram: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
  twitch: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4.265 3 3 6.236v13.223h4.502V22l2.531-2.54h3.938l5.063-5.063V3H4.265Zm13.222 10.688-2.812 2.812h-4.5l-2.531 2.531V16.5H4.969V4.688h12.518v9ZM14.672 7.5h1.687v5.063h-1.687V7.5Zm-4.5 0h1.687v5.063h-1.687V7.5Z"/></svg>`,
  twitter: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>`,
  discord: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  disc: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M6 12c0-1.7.7-3.2 1.8-4.2"/><circle cx="12" cy="12" r="2"/><path d="M18 12c0 1.7-.7 3.2-1.8 4.2"/></svg>`,
  music: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
  guitar: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11.9 12.1 4.514-4.514"/><path d="M20.1 2.3a1 1 0 0 0-1.4 0l-1.114 1.114A2 2 0 0 0 17 4.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 17.828 7h1.344a2 2 0 0 0 1.414-.586L21.7 5.3a1 1 0 0 0 0-1.4z"/><path d="m6 16 2 2"/><path d="M8.2 9.9C8.7 8.8 9.8 8 11 8c2.8 0 5 2.2 5 5 0 1.2-.8 2.3-1.9 2.8l-.9.4A2 2 0 0 0 12 18a4 4 0 0 1-4 4c-3.3 0-6-2.7-6-6a4 4 0 0 1 4-4 2 2 0 0 0 1.8-1.2z"/></svg>`,
  code: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
  file: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
  ticket: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCompactNumber(num) {
  if (typeof num !== 'number' || Number.isNaN(num)) return null;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.0', '')}M`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1).replace('.0', '')}k`;
  return new Intl.NumberFormat('pt-BR').format(num);
}

function getTodayIsoInSaoPaulo() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function formatEventDateParts(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
    .format(dt)
    .replace('.', '');
  const month = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' })
    .format(dt)
    .replace('.', '');
  return {
    weekday,
    day: String(d).padStart(2, '0'),
    month,
  };
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('bio-toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchLiveGitHub(username) {
  try {
    const cachedRaw = localStorage.getItem(GH_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.ts < CLIENT_CACHE_TTL_MS && cached.data) {
        return cached.data;
      }
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const result = {
      followers: Number(data.followers ?? 0),
      publicRepos: Number(data.public_repos ?? 0),
    };
    try {
      localStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: result }));
    } catch {
      // Ignore storage quota errors
    }
    return result;
  } catch {
    return null;
  }
}

async function fetchLiveDiscord(inviteCode) {
  try {
    const cachedRaw = localStorage.getItem(DISCORD_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.ts < CLIENT_CACHE_TTL_MS && cached.data) {
        return cached.data;
      }
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/invites/${encodeURIComponent(inviteCode)}?with_counts=true`
    );
    if (!res.ok) return null;
    const data = await res.json();
    const result = {
      serverName: data.guild?.name || null,
      members: Number(data.approximate_member_count ?? 0),
      online: Number(data.approximate_presence_count ?? 0),
    };
    try {
      localStorage.setItem(DISCORD_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: result }));
    } catch {
      // Ignore storage quota errors
    }
    return result;
  } catch {
    return null;
  }
}

function renderProfile(config) {
  const p = config.profile || {};
  const avatar = document.getElementById('bio-avatar');
  if (avatar && p.avatar) avatar.src = p.avatar;

  const nameEl = document.getElementById('bio-name');
  if (nameEl && p.name) nameEl.textContent = p.name;

  const handleEl = document.getElementById('bio-handle');
  if (handleEl && p.handle) handleEl.textContent = p.handle;

  const taglineEl = document.getElementById('bio-tagline');
  if (taglineEl && p.tagline) taglineEl.textContent = p.tagline;

  const locEl = document.querySelector('#bio-location span');
  if (locEl && p.location) locEl.textContent = p.location;

  const availEl = document.querySelector('#bio-availability span:last-child');
  if (availEl && p.availabilityBadge) availEl.textContent = p.availabilityBadge;

  const waFooter = document.getElementById('bio-footer-wa');
  if (waFooter && config.contact?.whatsappUrl) waFooter.href = config.contact.whatsappUrl;

  const emailFooter = document.getElementById('bio-footer-email');
  if (emailFooter && config.contact?.email) emailFooter.href = `mailto:${config.contact.email}`;
}

function renderTwitchLive(twitchStats) {
  const banner = document.getElementById('bio-twitch-live');
  const avatarWrap = document.getElementById('bio-avatar-wrap');
  const avatarPill = document.getElementById('bio-live-avatar-pill');
  if (!banner) return;

  if (twitchStats?.isLive) {
    banner.hidden = false;
    avatarWrap?.classList.add('is-live');
    if (avatarPill) avatarPill.hidden = false;

    const titleEl = document.getElementById('bio-live-title');
    if (titleEl) titleEl.textContent = twitchStats.streamTitle || 'Live rolando agora na Twitch';

    const gameEl = document.getElementById('bio-live-game');
    if (gameEl) gameEl.textContent = twitchStats.gameName || 'Música & Bate-papo';

    const viewersEl = document.getElementById('bio-live-viewers');
    if (viewersEl && typeof twitchStats.viewerCount === 'number') {
      viewersEl.textContent = `• ${formatCompactNumber(twitchStats.viewerCount)} assistindo`;
    }
  } else {
    banner.hidden = true;
    avatarWrap?.classList.remove('is-live');
    if (avatarPill) avatarPill.hidden = true;
  }
}

function resolveMetricDisplay(key, socialCfg, stats) {
  const platformStats = stats?.[key];

  if (key === 'discord') {
    const members = platformStats?.members ?? socialCfg.fallbackMetric;
    const online = platformStats?.online;
    if (typeof members === 'number' && members > 0) {
      const sub = typeof online === 'number' ? `membros • ${online} online` : socialCfg.metricLabel || 'membros';
      return { value: formatCompactNumber(members), sub, isText: false };
    }
    return { value: 'Entrar', sub: platformStats?.serverName || socialCfg.handle, isText: true };
  }

  if (key === 'twitter') {
    const followers = platformStats?.followers ?? socialCfg.fallbackMetric;
    if (typeof followers === 'number') {
      return { value: formatCompactNumber(followers), sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    if (typeof followers === 'string' && followers.trim()) {
      return { value: followers, sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    return { value: 'Seguir', sub: socialCfg.handle, isText: true };
  }

  if (key === 'tiktok') {
    const followers = platformStats?.followers ?? socialCfg.fallbackMetric;
    if (typeof followers === 'number') {
      return { value: formatCompactNumber(followers), sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    if (typeof followers === 'string' && followers.trim()) {
      return { value: followers, sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    return { value: 'Vídeos', sub: socialCfg.handle, isText: true };
  }

  if (key === 'twitch') {
    if (platformStats?.isLive) {
      return { value: 'AO VIVO', sub: 'clique para assistir', isText: true };
    }
    const followers = platformStats?.followers ?? socialCfg.fallbackMetric;
    if (typeof followers === 'number') {
      return { value: formatCompactNumber(followers), sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    if (typeof followers === 'string' && followers.trim()) {
      return { value: followers, sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    return { value: 'Lives & Vod', sub: socialCfg.handle, isText: true };
  }

  if (key === 'instagram') {
    const followers = platformStats?.followers ?? socialCfg.fallbackMetric;
    if (typeof followers === 'number') {
      return { value: formatCompactNumber(followers), sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    if (typeof followers === 'string' && followers.trim()) {
      return { value: followers, sub: socialCfg.metricLabel || 'seguidores', isText: false };
    }
    return { value: 'Seguir', sub: socialCfg.handle, isText: true };
  }

  // LinkedIn or generic
  const value = platformStats?.followers ?? socialCfg.fallbackMetric;
  if (typeof value === 'number') {
    return { value: formatCompactNumber(value), sub: socialCfg.metricLabel || 'seguidores', isText: false };
  }
  if (typeof value === 'string' && value.trim()) {
    return { value, sub: socialCfg.metricLabel || socialCfg.handle, isText: true };
  }
  return { value: 'Perfil', sub: socialCfg.handle, isText: true };
}

function renderSocialGrid(config, stats) {
  const container = document.getElementById('bio-social-grid');
  if (!container) return;

  const order = ['instagram', 'twitch', 'twitter', 'linkedin', 'tiktok', 'discord'];
  const cards = order
    .filter((key) => config.socials?.[key])
    .map((key) => {
      const cfg = config.socials[key];
      const metric = resolveMetricDisplay(key, cfg, stats);
      const label = key === 'discord' && stats?.discord?.serverName ? `Discord • ${stats.discord.serverName}` : cfg.label;
      return `
        <a href="${escapeHtml(cfg.url)}" target="_blank" rel="noopener noreferrer" class="bio-social-card bio-social-card--${key}">
          <div class="bio-social-top">
            <span class="bio-social-icon">${ICONS[key] || ''}</span>
            <span class="bio-social-arrow" aria-hidden="true">&#8599;</span>
          </div>
          <div>
            <div class="bio-social-metric ${metric.isText ? 'bio-social-metric--text' : ''}">${escapeHtml(metric.value)}</div>
            <div class="bio-social-sub">${escapeHtml(metric.sub)}</div>
          </div>
          <div class="bio-social-label">${escapeHtml(label)}</div>
        </a>
      `;
    });

  container.innerHTML = cards.join('');
}

function renderEvents(config) {
  const container = document.getElementById('bio-events-list');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const previewDemo = params.get('preview-event') === '1';
  const todayIso = getTodayIsoInSaoPaulo();

  const upcoming = (config.events || [])
    .filter((ev) => (previewDemo ? true : ev.active !== false))
    .filter((ev) => !ev.date || ev.date >= todayIso || previewDemo)
    .sort((a, b) => {
      if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      return String(a.date || '').localeCompare(String(b.date || ''));
    });

  if (upcoming.length === 0) {
    const cta = config.emptyEventsCta || {};
    container.innerHTML = `
      <div class="bio-booking-card">
        <div>
          <h3 class="bio-booking-title">${escapeHtml(cta.title || 'Quer contratar a Revanche, ou me chamar pra um freelance?')}</h3>
          <p class="bio-booking-sub">${escapeHtml(cta.subtitle || 'Entre em contato para levar a Banda Revanche ou projetos musicais ao seu evento.')}</p>
        </div>
        <div class="bio-booking-actions">
          <a href="${escapeHtml(cta.primaryUrl || config.contact?.whatsappUrl || '#')}" target="_blank" rel="noopener noreferrer" class="bio-btn-primary">${escapeHtml(cta.primaryLabel || 'WhatsApp')}</a>
          <a href="${escapeHtml(cta.secondaryUrl || 'https://bandarevanche.com.br/agenda')}" target="_blank" rel="noopener noreferrer" class="bio-btn-secondary">${escapeHtml(cta.secondaryLabel || 'Agenda Revanche')}</a>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = upcoming
    .map((ev) => {
      const dateParts = ev.date ? formatEventDateParts(ev.date) : null;
      const typeKey = ['revanche', 'freela', 'acustico', 'banda'].includes(ev.projectType)
        ? ev.projectType
        : 'revanche';
      const ctaUrl = ev.ticketUrl || config.contact?.whatsappUrl || '#';
      const ctaLabel = ev.ticketLabel || (ev.ticketUrl ? 'Garantir Ingresso' : 'Mais Informações');

      return `
        <article class="bio-ticket ${ev.featured ? 'bio-ticket--featured' : ''}">
          <div class="bio-ticket-top">
            <div class="bio-ticket-badges">
              <span class="bio-project-chip bio-project-chip--${typeKey}">${escapeHtml(ev.project || 'Show')}</span>
              ${ev.badge ? `<span class="bio-ticket-lot">${escapeHtml(ev.badge)}</span>` : ''}
            </div>
            <div class="bio-ticket-main">
              ${
                dateParts
                  ? `<div class="bio-date-stub" aria-label="Data do evento">
                      <span class="bio-date-weekday">${escapeHtml(dateParts.weekday)}</span>
                      <span class="bio-date-day">${escapeHtml(dateParts.day)}</span>
                      <span class="bio-date-month">${escapeHtml(dateParts.month)}</span>
                    </div>`
                  : ''
              }
              <div class="bio-ticket-info">
                <h3 class="bio-ticket-title">${escapeHtml(ev.title)}</h3>
                <div class="bio-ticket-meta">
                  ${
                    ev.venue || ev.city
                      ? `<span class="bio-ticket-meta-item">${ICONS.pin}<span>${escapeHtml([ev.venue, ev.city].filter(Boolean).join(' • '))}</span></span>`
                      : ''
                  }
                  ${
                    ev.time
                      ? `<span class="bio-ticket-meta-item">${ICONS.clock}<span>${escapeHtml(ev.time)}</span></span>`
                      : ''
                  }
                </div>
              </div>
            </div>
          </div>
          <div class="bio-ticket-divider" aria-hidden="true"></div>
          <div class="bio-ticket-footer">
            <a href="${escapeHtml(ctaUrl)}" target="_blank" rel="noopener noreferrer" class="bio-ticket-cta">
              ${ICONS.ticket}
              <span>${escapeHtml(ctaLabel)}</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderLinkList(containerId, links) {
  const container = document.getElementById(containerId);
  if (!container || !Array.isArray(links)) return;

  container.innerHTML = links
    .map((item) => {
      const isExternal = /^https?:\/\//i.test(item.url);
      const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `
        <a href="${escapeHtml(item.url)}"${targetAttr} class="bio-link-card ${item.highlight ? 'bio-link-card--highlight' : ''}">
          <span class="bio-link-icon">${ICONS[item.icon] || ICONS.music}</span>
          <span class="bio-link-body">
            <span class="bio-link-title">${escapeHtml(item.title)}</span>
            ${item.subtitle ? `<span class="bio-link-sub">${escapeHtml(item.subtitle)}</span>` : ''}
          </span>
          <span class="bio-link-chevron">${ICONS.chevron}</span>
        </a>
      `;
    })
    .join('');
}

function renderSyncTimestamp(stats) {
  const el = document.getElementById('bio-sync-note');
  if (!el || !stats?.updatedAt) return;
  try {
    const dt = new Date(stats.updatedAt);
    const formatted = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(dt);
    el.textContent = `Métricas sincronizadas em ${formatted}`;
  } catch {
    el.textContent = '';
  }
}

async function setupQrAndShare() {
  const shareBtn = document.getElementById('btn-share');
  const qrBtn = document.getElementById('btn-qr');
  const modal = document.getElementById('bio-qr-modal');
  const closeBtn = document.getElementById('btn-qr-close');
  const copyBtn = document.getElementById('btn-qr-copy');
  const qrFrame = document.getElementById('bio-qr-frame');

  let qrRendered = false;

  const copyBioUrl = async () => {
    try {
      await navigator.clipboard.writeText(BIO_CANONICAL_URL);
      showToast('Link copiado!');
    } catch {
      showToast(BIO_CANONICAL_URL);
    }
  };

  shareBtn?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Felipe Gardenghi — Links & Shows',
          text: 'Confira meus links, redes e próximos shows!',
          url: BIO_CANONICAL_URL,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall through if needed
      }
    }
    await copyBioUrl();
  });

  const openModal = async () => {
    if (!modal) return;
    if (!qrRendered && qrFrame) {
      try {
        const svg = await QRCode.toString(BIO_CANONICAL_URL, {
          type: 'svg',
          margin: 1,
          color: { dark: '#090506', light: '#ffffff' },
        });
        qrFrame.innerHTML = svg;
        qrRendered = true;
      } catch {
        qrFrame.textContent = BIO_CANONICAL_URL;
      }
    }
    modal.hidden = false;
    closeBtn?.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.hidden = true;
    qrBtn?.focus();
  };

  qrBtn?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  copyBtn?.addEventListener('click', copyBioUrl);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      closeModal();
    }
  });
}

function enrichTechLinks(techLinks, stats) {
  if (!Array.isArray(techLinks)) return [];
  const gh = stats?.github;
  return techLinks.map((item) => {
    if (item.id === 'github-profile' && typeof gh?.followers === 'number') {
      const parts = [
        gh.username || 'felipegardenghidev',
        `${formatCompactNumber(gh.followers)} ${gh.followers === 1 ? 'seguidor' : 'seguidores'}`,
      ];
      if (typeof gh.publicRepos === 'number') {
        parts.push(`${gh.publicRepos} repos`);
      }
      return { ...item, subtitle: parts.join(' • ') };
    }
    return item;
  });
}

async function initBio() {
  const yearEl = document.getElementById('bio-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  setupQrAndShare();

  const [config, stats] = await Promise.all([
    fetchJson('/data/bio-config.json'),
    fetchJson('/data/social-stats.json').catch(() => ({})),
  ]);

  let currentStats = { ...(stats || {}) };

  renderProfile(config);
  renderTwitchLive(currentStats.twitch);
  renderSocialGrid(config, currentStats);
  renderEvents(config);
  renderLinkList('bio-music-links', config.musicLinks);
  renderLinkList('bio-tech-links', enrichTechLinks(config.techLinks, currentStats));
  renderSyncTimestamp(currentStats);

  // Opportunistic live refreshes (public APIs, 15-min client cache)
  const ghUser = config.socials?.github?.handle || currentStats.github?.username;
  const discordInvite = config.socials?.discord?.inviteCode || currentStats.discord?.inviteCode;

  const [liveGh, liveDiscord] = await Promise.all([
    ghUser ? fetchLiveGitHub(ghUser) : Promise.resolve(null),
    discordInvite ? fetchLiveDiscord(discordInvite) : Promise.resolve(null),
  ]);

  if (liveGh) {
    currentStats = {
      ...currentStats,
      github: { ...(currentStats.github || {}), ...liveGh, source: 'live-api' },
    };
    renderLinkList('bio-tech-links', enrichTechLinks(config.techLinks, currentStats));
  }

  if (liveDiscord) {
    currentStats = {
      ...currentStats,
      discord: { ...(currentStats.discord || {}), ...liveDiscord, source: 'live-api' },
    };
    renderSocialGrid(config, currentStats);
  }
}

initBio().catch((err) => {
  console.error('Failed to initialize /bio:', err);
});
