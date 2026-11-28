import {
  ACTIVITY_PAY,
  ADMIN_CODE,
  type MapId,
  PASS_REWARDS,
  PREMIUM,
  PREMIUM_REWARDS,
  XP_PER_LEVEL,
  buy,
  buyBundle,
  buyPremium,
  claimGift,
  exchange,
  claimLevel,
  claimQuest,
  createWallet,
  payActivity,
  redeem,
  type Activity,
  type ModeId,
  type Track,
  type Wallet,
  type WeaponId,
} from '@helmet-wars/shared';
import type { MatchResult } from './Game';

export interface MatchRecord {
  at: number;
  mode: ModeId;
  /** Absent in records from before there was a second map. */
  map?: MapId;
  won: boolean;
  kills: number;
  deaths: number;
}

/**
 * Your record and cosmetics, kept in this browser only. The online game will have to keep its own
 * on the server; nothing here may ever be trusted by it.
 */
export interface Profile {
  wallet: Wallet;
  totals: Record<Activity, number>;
  /** Local date the daily counts belong to. */
  day: string;
  daily: Record<Activity, number>;
  combat: {
    deaths: number;
    shots: number;
    hits: number;
    weaponKills: Partial<Record<WeaponId, number>>;
    bestStreak: number;
    winStreak: number;
    bestWinStreak: number;
    /** Best share of shots on target in one finished match. */
    bestAccuracy: number;
  };
  /** XP beyond what activities give: pass rewards and the premium bonus. */
  bonusXp: number;
  /** Newest first. */
  history: MatchRecord[];
}

const KEY = 'helmet-wars.profile';
export const today = () => new Date().toDateString();
const none = () => Object.fromEntries(Object.keys(ACTIVITY_PAY).map((a) => [a, 0])) as Record<Activity, number>;
const fresh = (): Profile => ({
  wallet: createWallet(),
  totals: none(),
  day: today(),
  daily: none(),
  combat: { deaths: 0, shots: 0, hits: 0, weaponKills: {}, bestStreak: 0, winStreak: 0, bestWinStreak: 0, bestAccuracy: 0 },
  history: [],
  bonusXp: 0,
});

export function loadProfile(): Profile {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Profile>;
    const base = fresh();
    const profile: Profile = {
      wallet: { ...base.wallet, ...saved.wallet },
      totals: { ...base.totals, ...saved.totals },
      day: saved.day ?? base.day,
      daily: { ...base.daily, ...saved.daily },
      combat: { ...base.combat, ...saved.combat },
      history: Array.isArray(saved.history) ? saved.history : [],
      bonusXp: Number(saved.bonusXp) || 0,
    };
    // Daily counts start over each day.
    if (profile.day !== today()) Object.assign(profile, { day: today(), daily: none() });
    return profile;
  } catch {
    return fresh();
  }
}

/** Applies a change to the saved profile and returns the new one. */
function update(change: (p: Profile) => void): Profile {
  const profile = loadProfile();
  change(profile);
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable; progress then lasts until the page closes.
  }
  return profile;
}

function count(p: Profile, activity: Activity, amount = 1): void {
  p.totals[activity] += amount;
  p.daily[activity] += amount;
  payActivity(p.wallet, activity, amount);
  if (p.wallet.premium) p.bonusXp += Math.round(ACTIVITY_PAY[activity].xp * amount * PREMIUM.xpBonus);
}

export const recordActivity = (activity: Activity) => update((p) => count(p, activity));

export const recordResult = (result: MatchResult) =>
  update((p) => {
    count(p, 'eliminations', result.kills);
    const c = p.combat;
    c.deaths += result.deaths;
    c.shots += result.shots;
    c.hits += result.hits;
    c.bestStreak = Math.max(c.bestStreak, result.bestStreak);
    for (const [weapon, kills] of Object.entries(result.weaponKills) as [WeaponId, number][]) {
      c.weaponKills[weapon] = (c.weaponKills[weapon] ?? 0) + kills;
    }
    // Leaving early keeps your eliminations but does not count as a match.
    if (!result.finished) return;
    count(p, 'matches');
    if (result.won) count(p, 'wins');
    c.winStreak = result.won ? c.winStreak + 1 : 0;
    c.bestWinStreak = Math.max(c.bestWinStreak, c.winStreak);
    if (result.shots >= 20) c.bestAccuracy = Math.max(c.bestAccuracy, result.hits / result.shots);
    p.history = [{ at: Date.now(), mode: result.mode, map: result.map, won: result.won, kills: result.kills, deaths: result.deaths }, ...p.history].slice(0, 12);
  });

/** Buys an item or bundle if you can; true if it went through. */
export function buyItem(id: string): boolean {
  let bought = false;
  update((p) => {
    bought = id.startsWith('bundle:') ? buyBundle(p.wallet, id, levelOf(p).level) : buy(p.wallet, id, levelOf(p).level);
  });
  return bought;
}
export const claimPass = (level: number, track: Track) =>
  update((p) => {
    if (!claimLevel(p.wallet, level, levelOf(p).level, track)) return;
    const reward = (track === 'free' ? PASS_REWARDS : PREMIUM_REWARDS)[level - 1]!;
    if (reward.kind === 'xp') p.bonusXp += reward.amount;
  });
export const exchangeCurrency = (id: string) => update((p) => void exchange(p.wallet, id));
/** Redeems a code; true if it was accepted. The admin code also raises your level past the whole pass. */
export function redeemCode(code: string): boolean {
  let accepted = false;
  update((p) => {
    accepted = redeem(p.wallet, code);
    if (accepted) p.bonusXp = Math.max(p.bonusXp, 60 * XP_PER_LEVEL);
  });
  return accepted;
}
export const claimDailyGift = () => update((p) => void claimGift(p.wallet, p.day));
export const unlockPremium = () => update((p) => void buyPremium(p.wallet));
export const claimDaily = (id: Activity) => update((p) => void claimQuest(p.wallet, id, p.daily, p.day));

export function levelOf(p: Profile): { level: number; xp: number } {
  const played = (Object.keys(ACTIVITY_PAY) as Activity[]).reduce((sum, a) => sum + p.totals[a] * ACTIVITY_PAY[a].xp, 0);
  const total = played + p.bonusXp;
  return { level: 1 + Math.floor(total / XP_PER_LEVEL), xp: total % XP_PER_LEVEL };
}

/** Admin changes to your saved progress. This browser only. */
export const adminAddMoney = (coins: number, gems: number) =>
  update((p) => {
    p.wallet.coins = Math.max(0, p.wallet.coins + coins);
    p.wallet.gems = Math.max(0, p.wallet.gems + gems);
  });

export const adminUnlockAll = () => redeemCode(ADMIN_CODE);

/** Sets your level by changing the XP that did not come from playing. */
export const adminSetLevel = (level: number) =>
  update((p) => {
    const played = levelOf({ ...p, bonusXp: 0 });
    const earned = (played.level - 1) * XP_PER_LEVEL + played.xp;
    const wanted = (Math.max(1, Math.min(100, Math.round(level))) - 1) * XP_PER_LEVEL;
    // Never below what playing has already earned.
    p.bonusXp = Math.max(0, wanted - earned);
  });

export const adminClaimPass = () => {
  for (let level = 1; level <= PASS_REWARDS.length; level++) {
    claimPass(level, 'free');
    claimPass(level, 'premium');
  }
};

/** Daily quests and the daily gift can be taken again. */
export const adminResetDaily = () =>
  update((p) => {
    p.wallet.giftDay = '';
    p.wallet.claimedQuests = [];
  });

/** Back to a brand-new player. */
export const adminResetProgress = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage can be unavailable; there is then nothing saved to clear.
  }
};
