import { QUESTS, questClaimed, type Wallet } from '@helmet-wars/shared';

/** Where a tip leads: a menu page on the home screen, or the page it names. */
export type Target = 'play' | 'armory' | 'home';

/** The parts of a player's profile the tips read. The game's Profile has all of these. */
export interface Standing {
  history: { kills: number; deaths: number }[];
  combat: { shots: number; bestAccuracy: number };
  daily: Record<string, number>;
  wallet: Wallet;
  day: string;
}

export interface Tip {
  text: string;
  target: Target;
}

/** Fewer shots than this in all, and the accuracy advice is not worth giving yet. */
const MIN_SHOTS = 50;
/** Best share of shots on target in one match below which the shooting tip appears. */
const LOW_ACCURACY = 0.2;

/** Up to three short tips, from what this player has actually done. Nothing is sent anywhere. */
export function recommend(profile: Standing, friends: number): Tip[] {
  const { history, combat, daily, wallet, day } = profile;
  if (!history.length) return [{ text: 'You have not played a match yet. Quick play is the fastest way in.', target: 'play' }];

  const kills = history.reduce((sum, match) => sum + match.kills, 0);
  const deaths = history.reduce((sum, match) => sum + match.deaths, 0);
  const tips: Tip[] = [];
  if (history.length >= 3 && deaths > kills) {
    tips.push({ text: `You were eliminated ${deaths} times and eliminated ${kills} players. Try a different gun in the Armory.`, target: 'armory' });
  }
  if (combat.shots >= MIN_SHOTS && combat.bestAccuracy < LOW_ACCURACY) {
    tips.push({ text: 'Most of your shots miss. A close-range gun, or aiming down sights before you fire, may suit you better.', target: 'armory' });
  }
  const ready = QUESTS.filter((quest) => daily[quest.id] >= quest.goal && !questClaimed(wallet, quest.id, day));
  if (ready.length) {
    tips.push({ text: `You have ${ready.length} daily reward${ready.length > 1 ? 's' : ''} to claim.`, target: 'home' });
  }
  if (friends === 0) {
    tips.push({ text: 'Play with friends: create a room and share its code, or join one with its code.', target: 'home' });
  }
  return tips.length ? tips.slice(0, 3) : [{ text: 'Nothing to fix right now. Try Team Battle for a new challenge.', target: 'play' }];
}
