import { getParisDay } from '@/helpers/dates';
import type { MemberListItem } from '@/services/api/members';

export type OnboardingKind = 'upcoming' | 'converted' | 'notConverted';

/**
 * A regular member is neither a nomad (bought nomad tickets and nothing else), nor someone with an onboarding
 * and no purchase (upcoming visitors, prospects): without an onboarding, or having purchased something.
 */
export const isRegularMember = ({
  onboardingAt,
  hasPurchases,
  isNomad,
}: Pick<MemberListItem, 'onboardingAt' | 'hasPurchases' | 'isNomad'>): boolean =>
  !isNomad && (!onboardingAt || Boolean(hasPurchases));

/**
 * Classifies the onboarding of a member, comparing days in Paris time (today is upcoming).
 * - `upcoming`: the onboarding is today or later,
 * - `converted`: the onboarding is over and the person has purchased something (`hasPurchases`),
 * - `notConverted`: the onboarding is over and nothing was purchased.
 * Returns `null` for someone who never booked an onboarding.
 */
export const getOnboardingKind = (
  { onboardingAt, hasPurchases }: Pick<MemberListItem, 'onboardingAt' | 'hasPurchases'>,
  today = getParisDay(),
): OnboardingKind | null => {
  if (!onboardingAt) {
    return null;
  }
  // Both sides are `YYYY-MM-DD`, so comparing strings is comparing days
  if (getParisDay(onboardingAt) >= today) {
    return 'upcoming';
  }
  return hasPurchases ? 'converted' : 'notConverted';
};

/**
 * Comparator ordering members by onboarding date (`1`: oldest first, `-1`: most recent first).
 * `onboardingAt` is an ISO 8601 instant in UTC, so comparing strings is comparing dates.
 */
export const compareByOnboardingDate =
  (direction: 1 | -1 = 1) =>
  (a: Pick<MemberListItem, 'onboardingAt'>, b: Pick<MemberListItem, 'onboardingAt'>): number =>
    direction * (a.onboardingAt ?? '').localeCompare(b.onboardingAt ?? '');

export type OnboardingState = 'done' | 'upcoming' | 'notDone';

/** Why an onboarding counts as done: marked by hand, or the person has since ordered. */
export type OnboardingDoneOrigin = 'declared' | 'ordered';

/**
 * State of the onboarding of a member, shared by every screen showing it.
 * - `done`: marked as done by hand (`onboardingDone`) or purchases made (`hasPurchases`),
 *   even if it is still to come,
 * - `upcoming`: not done yet, today or later (Paris time),
 * - `notDone`: not done and over.
 * Returns `null` for someone who never booked an onboarding.
 */
export const getOnboardingState = (
  member: Pick<MemberListItem, 'onboardingAt' | 'onboardingDone' | 'hasPurchases'>,
  today?: string,
): { state: OnboardingState; origin?: OnboardingDoneOrigin } | null => {
  const { onboardingAt, onboardingDone, hasPurchases } = member;
  if (!onboardingAt) {
    return null;
  }
  if (onboardingDone) {
    return { state: 'done', origin: 'declared' };
  }
  if (hasPurchases) {
    return { state: 'done', origin: 'ordered' };
  }
  return { state: getOnboardingKind(member, today) === 'upcoming' ? 'upcoming' : 'notDone' };
};
