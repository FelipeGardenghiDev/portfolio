/**
 * Social Stats Sync Script for /bio
 * Fetches official metrics from GitHub, Twitch (Helix API), and Instagram (Graph API)
 * without exposing any credentials in the frontend bundle.
 *
 * Run locally: npm run sync:bio
 * Automated:   .github/workflows/sync-bio-stats.yml
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const statsPath = path.join(rootDir, 'public/data/social-stats.json');
const configPath = path.join(rootDir, 'public/data/bio-config.json');

function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

async function fetchGitHub(username, previous) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'felipegardenghi-portfolio-bio-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers,
    });
    if (!userRes.ok) throw new Error(`GitHub user HTTP ${userRes.status}`);
    const user = await userRes.json();

    let totalStars = previous?.totalStars ?? 0;
    try {
      const reposRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner`,
        { headers }
      );
      if (reposRes.ok) {
        const repos = await reposRes.json();
        if (Array.isArray(repos)) {
          totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
        }
      }
    } catch {
      // Keep previous stars if repo listing fails
    }

    console.log(
      `✓ GitHub (${username}): ${user.followers} followers, ${user.public_repos} repos, ${totalStars} stars`
    );

    return {
      username,
      followers: Number(user.followers ?? 0),
      publicRepos: Number(user.public_repos ?? 0),
      totalStars: Number(totalStars),
      source: 'api',
    };
  } catch (err) {
    console.warn(`⚠ GitHub sync skipped: ${err.message}`);
    return previous;
  }
}

async function fetchTwitch(username, previous) {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.log('ℹ Twitch sync skipped (TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET not configured)');
    return previous;
  }

  try {
    // 1. Obtain App Access Token (Client Credentials)
    const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
    });
    if (!tokenRes.ok) throw new Error(`Twitch OAuth HTTP ${tokenRes.status}`);
    const { access_token: accessToken } = await tokenRes.json();

    const apiHeaders = {
      'Client-Id': clientId,
      Authorization: `Bearer ${accessToken}`,
    };

    // 2. Resolve broadcaster ID
    const userRes = await fetch(
      `https://api.twitch.tv/helix/users?login=${encodeURIComponent(username)}`,
      { headers: apiHeaders }
    );
    if (!userRes.ok) throw new Error(`Twitch users HTTP ${userRes.status}`);
    const userJson = await userRes.json();
    const broadcaster = userJson.data?.[0];
    if (!broadcaster) throw new Error(`Twitch user '${username}' not found`);

    // 3. Check live stream status
    const streamRes = await fetch(
      `https://api.twitch.tv/helix/streams?user_id=${encodeURIComponent(broadcaster.id)}`,
      { headers: apiHeaders }
    );
    let isLive = false;
    let streamTitle = null;
    let gameName = null;
    let viewerCount = 0;

    if (streamRes.ok) {
      const streamJson = await streamRes.json();
      const liveStream = streamJson.data?.[0];
      if (liveStream) {
        isLive = true;
        streamTitle = liveStream.title || null;
        gameName = liveStream.game_name || null;
        viewerCount = Number(liveStream.viewer_count || 0);
      }
    }

    // 4. Follower count (Helix channels/followers returns total with App Token)
    let followers = previous?.followers ?? null;
    const followRes = await fetch(
      `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${encodeURIComponent(broadcaster.id)}&first=1`,
      { headers: apiHeaders }
    );
    if (followRes.ok) {
      const followJson = await followRes.json();
      if (typeof followJson.total === 'number') {
        followers = followJson.total;
      }
    }

    console.log(
      `✓ Twitch (${username}): ${followers ?? 'n/a'} followers | ${isLive ? `LIVE (${viewerCount} viewers)` : 'offline'}`
    );

    return {
      username,
      followers,
      isLive,
      streamTitle,
      gameName,
      viewerCount,
      source: 'api',
    };
  } catch (err) {
    console.warn(`⚠ Twitch sync failed: ${err.message}`);
    return previous;
  }
}

async function fetchGraphJson(urlStr, accessToken) {
  const url = new URL(urlStr);
  url.searchParams.set('access_token', accessToken);
  const res = await fetch(url);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-JSON
  }
  return { ok: res.ok, status: res.status, json, text };
}

function pickInstagramAccount(candidates, targetUsername) {
  const valid = candidates.filter((c) => c && typeof c.followers_count === 'number');
  if (valid.length === 0) return null;
  const normalizedTarget = String(targetUsername || '').toLowerCase().replace(/^@/, '');
  return (
    valid.find((c) => String(c.username || '').toLowerCase() === normalizedTarget) ||
    valid[0]
  );
}

async function fetchInstagram(username, previous) {
  const igUserId = process.env.IG_USER_ID;
  const igAccessToken = process.env.IG_ACCESS_TOKEN;

  if (!igAccessToken) {
    console.log('ℹ Instagram sync skipped (IG_ACCESS_TOKEN not configured)');
    return previous;
  }

  // Instagram Login tokens start with "IG" (graph.instagram.com);
  // Unified Login / Facebook Business SUAT tokens start with "EAA" (graph.facebook.com).
  const isIgLoginToken = igAccessToken.startsWith('IG');

  try {
    let activeToken = igAccessToken;
    let tokenRefreshedAt = previous?.tokenRefreshedAt || null;

    // Auto-refresh Instagram Login 60-day token every 15 days (must be >=24h old and <60d old)
    if (isIgLoginToken) {
      const nowMs = Date.now();
      const lastRefreshMs = tokenRefreshedAt ? Date.parse(tokenRefreshedAt) : NaN;
      const daysSinceRefresh = Number.isFinite(lastRefreshMs)
        ? (nowMs - lastRefreshMs) / (1000 * 60 * 60 * 24)
        : 0;

      if (!tokenRefreshedAt) {
        tokenRefreshedAt = new Date(nowMs).toISOString();
      } else if (daysSinceRefresh >= 15) {
        try {
          const refreshUrl = new URL('https://graph.instagram.com/refresh_access_token');
          refreshUrl.searchParams.set('grant_type', 'ig_refresh_token');
          refreshUrl.searchParams.set('access_token', igAccessToken);

          const refreshRes = await fetch(refreshUrl);
          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            if (refreshData.access_token) {
              activeToken = refreshData.access_token;
              tokenRefreshedAt = new Date(nowMs).toISOString();
              const targetFile = process.env.IG_REFRESHED_TOKEN_FILE;
              if (targetFile) {
                fs.writeFileSync(targetFile, activeToken, { encoding: 'utf-8', mode: 0o600 });
                console.log('🔄 Instagram 60-day token refreshed (queued for secret update)');
              }
            }
          } else {
            console.warn(`⚠ Instagram token refresh skipped (HTTP ${refreshRes.status})`);
          }
        } catch (refreshErr) {
          console.warn(`⚠ Instagram token refresh error: ${refreshErr.message}`);
        }
      }
    }

    let resolved = null;
    const errors = [];

    if (isIgLoginToken) {
      const r = await fetchGraphJson(
        'https://graph.instagram.com/v21.0/me?fields=user_id,username,followers_count,media_count',
        activeToken
      );
      if (r.ok && typeof r.json?.followers_count === 'number') {
        resolved = r.json;
      } else {
        errors.push(`ig/me HTTP ${r.status}: ${r.json?.error?.message || r.text.slice(0, 120)}`);
      }
    } else if (igUserId) {
      const r = await fetchGraphJson(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}?fields=id,username,followers_count,media_count`,
        activeToken
      );
      if (r.ok && typeof r.json?.followers_count === 'number') {
        resolved = r.json;
      } else {
        errors.push(`fb/${igUserId} HTTP ${r.status}: ${r.json?.error?.message || r.text.slice(0, 120)}`);
      }
    } else {
      // Auto-discover Instagram Professional account from Unified Login / Facebook Graph token
      // 1) me/accounts -> instagram_business_account
      const pagesRes = await fetchGraphJson(
        'https://graph.facebook.com/v21.0/me/accounts?fields=name,instagram_business_account{id,username,followers_count,media_count}',
        activeToken
      );
      if (pagesRes.ok && Array.isArray(pagesRes.json?.data)) {
        const igs = pagesRes.json.data.map((p) => p.instagram_business_account).filter(Boolean);
        resolved = pickInstagramAccount(igs, username);
      } else if (!pagesRes.ok) {
        errors.push(`me/accounts HTTP ${pagesRes.status}: ${pagesRes.json?.error?.message || ''}`);
      }

      // 2) me/assigned_instagram_accounts (System User / Unified Login)
      if (!resolved) {
        const assignedRes = await fetchGraphJson(
          'https://graph.facebook.com/v21.0/me/assigned_instagram_accounts?fields=id,username,followers_count,media_count',
          activeToken
        );
        if (assignedRes.ok && Array.isArray(assignedRes.json?.data)) {
          resolved = pickInstagramAccount(assignedRes.json.data, username);
        } else if (!assignedRes.ok) {
          errors.push(`me/assigned_instagram_accounts HTTP ${assignedRes.status}: ${assignedRes.json?.error?.message || ''}`);
        }
      }

      // 3) me/businesses -> owned_instagram_accounts / instagram_accounts
      if (!resolved) {
        const bizRes = await fetchGraphJson(
          'https://graph.facebook.com/v21.0/me/businesses?fields=owned_instagram_accounts{id,username,followers_count,media_count},instagram_accounts{id,username,followers_count,media_count}',
          activeToken
        );
        if (bizRes.ok && Array.isArray(bizRes.json?.data)) {
          const igs = bizRes.json.data.flatMap((b) => [
            ...(b.owned_instagram_accounts?.data || []),
            ...(b.instagram_accounts?.data || []),
          ]);
          resolved = pickInstagramAccount(igs, username);
        } else if (!bizRes.ok) {
          errors.push(`me/businesses HTTP ${bizRes.status}: ${bizRes.json?.error?.message || ''}`);
        }
      }

      // 4) Direct graph.facebook.com/v21.0/me or graph.instagram.com/v21.0/me
      if (!resolved) {
        for (const directUrl of [
          'https://graph.facebook.com/v21.0/me?fields=id,username,followers_count,media_count',
          'https://graph.instagram.com/v21.0/me?fields=id,username,followers_count,media_count',
        ]) {
          const dRes = await fetchGraphJson(directUrl, activeToken);
          if (dRes.ok && typeof dRes.json?.followers_count === 'number') {
            resolved = dRes.json;
            break;
          }
          errors.push(`${new URL(directUrl).host}/me HTTP ${dRes.status}: ${dRes.json?.error?.message || ''}`);
        }
      }
    }

    if (!resolved || typeof resolved.followers_count !== 'number') {
      throw new Error(errors.join(' | ') || 'followers_count not found on any Instagram Graph endpoint');
    }

    console.log(`✓ Instagram (@${resolved.username || username}): ${resolved.followers_count} followers`);

    return {
      username: resolved.username || username,
      followers: Number(resolved.followers_count),
      mediaCount: typeof resolved.media_count === 'number' ? Number(resolved.media_count) : previous?.mediaCount ?? null,
      tokenRefreshedAt,
      source: 'api',
    };
  } catch (err) {
    console.warn(`⚠ Instagram sync failed: ${err.message}`);
    return previous;
  }
}

async function fetchDiscord(inviteCode, previous) {
  if (!inviteCode) {
    return previous;
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/invites/${encodeURIComponent(inviteCode)}?with_counts=true`,
      {
        headers: { 'User-Agent': 'felipegardenghi-portfolio-bio-sync' },
      }
    );
    if (!res.ok) throw new Error(`Discord invite HTTP ${res.status}`);
    const data = await res.json();

    const members = Number(data.approximate_member_count ?? 0);
    const online = Number(data.approximate_presence_count ?? 0);
    const serverName = data.guild?.name || previous?.serverName || 'Servidor das lives';

    console.log(`✓ Discord (${serverName}): ${members} members, ${online} online`);

    return {
      inviteCode,
      serverName,
      members,
      online,
      source: 'api',
    };
  } catch (err) {
    console.warn(`⚠ Discord sync skipped: ${err.message}`);
    return previous;
  }
}

async function fetchTikTok(username, previous) {
  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  const refreshToken = process.env.TIKTOK_REFRESH_TOKEN;

  if (!clientKey || !clientSecret || !refreshToken) {
    console.log('ℹ TikTok sync skipped (TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET / TIKTOK_REFRESH_TOKEN not configured)');
    return previous;
  }

  try {
    // 1. Exchange refresh token for a fresh short-lived access token
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    });
    if (!tokenRes.ok) throw new Error(`TikTok OAuth HTTP ${tokenRes.status}`);
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      throw new Error(tokenData.error_description || tokenData.error || 'TikTok access_token missing');
    }

    // Detect refresh token rotation (TikTok may issue a new refresh_token and invalidate the old one)
    const rotatedToken = tokenData.refresh_token;
    if (rotatedToken && rotatedToken !== refreshToken) {
      const targetFile = process.env.TIKTOK_ROTATED_TOKEN_FILE;
      if (targetFile) {
        fs.writeFileSync(targetFile, rotatedToken, { encoding: 'utf-8', mode: 0o600 });
        console.log('🔄 TikTok issued a rotated refresh_token (queued for secret update)');
      } else {
        console.warn('⚠ TikTok issued a rotated refresh_token, but TIKTOK_ROTATED_TOKEN_FILE is not set');
      }
    }

    // 2. Fetch user stats (requires user.info.basic + user.info.stats)
    const userRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=display_name,follower_count,likes_count,video_count',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!userRes.ok) throw new Error(`TikTok user/info HTTP ${userRes.status}`);
    const userJson = await userRes.json();
    const user = userJson.data?.user;
    if (!user || typeof user.follower_count !== 'number') {
      throw new Error(userJson.error?.message || 'follower_count missing from TikTok response');
    }

    console.log(`✓ TikTok (@${username}): ${user.follower_count} followers`);

    return {
      username,
      followers: Number(user.follower_count),
      likesCount: typeof user.likes_count === 'number' ? Number(user.likes_count) : previous?.likesCount ?? null,
      videoCount: typeof user.video_count === 'number' ? Number(user.video_count) : previous?.videoCount ?? null,
      source: 'api',
    };
  } catch (err) {
    console.warn(`⚠ TikTok sync failed: ${err.message}`);
    return previous;
  }
}

async function main() {
  const config = readJsonSafe(configPath, {});
  const previous = readJsonSafe(statsPath, {
    updatedAt: null,
    github: { username: 'felipegardenghidev', followers: null, publicRepos: null, totalStars: null, source: 'pending' },
    twitch: { username: 'felipegardenghi', followers: null, isLive: false, streamTitle: null, gameName: null, viewerCount: 0, source: 'unconfigured' },
    instagram: { username: 'felipegardenghi', followers: null, mediaCount: null, source: 'unconfigured' },
    tiktok: { username: 'felipe.gardenghi', followers: null, likesCount: null, videoCount: null, source: 'unconfigured' },
    discord: { inviteCode: 'g6u3KjB', serverName: 'Servidor do Fe', members: null, online: null, source: 'pending' },
    linkedin: { username: 'felipegardenghi', followers: null, source: 'manual' },
  });

  const ghUser = config.socials?.github?.handle || previous.github?.username || 'felipegardenghidev';
  const twUser = config.socials?.twitch?.handle || previous.twitch?.username || 'felipegardenghi';
  const igUser = (config.socials?.instagram?.handle || previous.instagram?.username || 'felipegardenghi').replace(/^@/, '');
  const ttUser = (config.socials?.tiktok?.handle || previous.tiktok?.username || 'felipe.gardenghi').replace(/^@/, '');
  const discordInvite = config.socials?.discord?.inviteCode || previous.discord?.inviteCode || 'g6u3KjB';

  const [github, twitch, instagram, tiktok, discord] = await Promise.all([
    fetchGitHub(ghUser, previous.github),
    fetchTwitch(twUser, previous.twitch),
    fetchInstagram(igUser, previous.instagram),
    fetchTikTok(ttUser, previous.tiktok || { username: ttUser, followers: null, likesCount: null, videoCount: null, source: 'unconfigured' }),
    fetchDiscord(discordInvite, previous.discord),
  ]);

  const nextData = {
    updatedAt: new Date().toISOString(),
    github,
    twitch,
    instagram,
    tiktok,
    discord,
    linkedin: previous.linkedin || {
      username: 'felipegardenghi',
      followers: null,
      source: 'manual',
    },
  };

  // Avoid noisy commits if only updatedAt changed while all metrics are identical
  const stripTimestamp = (obj) => JSON.stringify({ ...obj, updatedAt: null });
  if (previous.updatedAt && stripTimestamp(previous) === stripTimestamp(nextData)) {
    console.log('ℹ No social metric changes detected; keeping existing social-stats.json');
    return;
  }

  fs.mkdirSync(path.dirname(statsPath), { recursive: true });
  fs.writeFileSync(statsPath, JSON.stringify(nextData, null, 2) + '\n', 'utf-8');
  console.log(`✅ Wrote updated metrics to ${path.relative(rootDir, statsPath)}`);
}

main().catch((err) => {
  console.error('Fatal sync error:', err);
  process.exit(1);
});
