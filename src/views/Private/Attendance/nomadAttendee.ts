import type { MemberListItem, NomadDay } from '@/services/api/members';

/** A nomad day of the calendar, with the member who bought it. */
export interface NomadAttendee {
  member: MemberListItem;
  day: NomadDay;
}
