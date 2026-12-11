import { getParisDay } from '@/helpers/dates';
import type { MemberListItem, NomadDay } from '@/services/api/members';

export type NomadKind = 'today' | 'upcoming' | 'past';

/**
 * Where the nomad days of a member stand, comparing days (`YYYY-MM-DD`, so comparing strings is comparing days):
 * - `today`: one of the days is today,
 * - `upcoming`: none today, at least one still to come,
 * - `past`: all the days are over.
 * Returns `null` for someone who bought no nomad ticket.
 */
export const getNomadKind = (
  { nomadDays }: Pick<MemberListItem, 'nomadDays'>,
  today = getParisDay(),
): NomadKind | null => {
  if (!nomadDays?.length) {
    return null;
  }
  if (nomadDays.some(({ date }) => date === today)) {
    return 'today';
  }
  return nomadDays.some(({ date }) => date > today) ? 'upcoming' : 'past';
};

/** The day to look at first: the next one (today included), else the last one that was. */
export const getFocusedNomadDay = (
  { nomadDays }: Pick<MemberListItem, 'nomadDays'>,
  today = getParisDay(),
): NomadDay | null =>
  nomadDays?.find(({ date }) => date >= today) ?? nomadDays?.[nomadDays.length - 1] ?? null;

/**
 * Comparator ordering members by their focused nomad day (`1`: soonest first, `-1`: latest first).
 */
export const compareByNomadDay =
  (direction: 1 | -1 = 1, today = getParisDay()) =>
  (a: Pick<MemberListItem, 'nomadDays'>, b: Pick<MemberListItem, 'nomadDays'>): number =>
    direction *
    (getFocusedNomadDay(a, today)?.date ?? '').localeCompare(
      getFocusedNomadDay(b, today)?.date ?? '',
    );
