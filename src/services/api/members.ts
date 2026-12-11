import { AuditEvent } from './audit';
import { UserCapabilities } from './auth';
import { Subscription } from './subscriptions';
import { HTTP } from '../http';
import dayjs from 'dayjs';

export type AttendanceType = 'subscription' | 'ticket';
export type MemberLocation = 'poulailler' | 'pti-poulailler' | 'racine' | 'cantina';
export type AttendanceDuration = 0 | 0.5 | 1;

export interface AttendanceCoverage {
  subscriptions?: Subscription[];
  tickets?: {
    count: number;
    amount: number;
  };
  debt?: {
    value: number;
    amount: number;
  };
}

export interface Attendance {
  date: string;
  value: AttendanceDuration;
  type: AttendanceType;
}

export interface AttendanceWithCoverage extends Attendance {
  coverage: AttendanceCoverage;
}

export interface Device {
  id: string;
  macAddress: string;
}

/** A day of a "journée nomade" ticket: the date, and who comes when it is not the buyer. */
export interface NomadDay {
  // `YYYY-MM-DD`
  date: string;
  beneficiary: string | null;
  orderReference?: string;
}

export interface MemberListItem {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  isAdmin?: boolean;
  birthDate?: string;
  created: string;
  lastSeen?: string;
  active: boolean;
  balance: number;
  membershipOk: boolean;
  lastMembership: number;
  attending: boolean;
  wpUserId?: number;
  badgeId?: string;
  picture?: string;
  thumbnail?: string;
  location?: MemberLocation;
  hasActiveSubscription: boolean;
  activeSubscriptions: Subscription[];
  // ISO 8601 instant of the onboarding booked on the form (e.g. "2026-12-15T09:00:00.000Z")
  onboardingAt?: string | null;
  // The onboarding was confirmed as carried out (an order since the onboarding implies it as well)
  onboardingDone?: boolean;
  // At least one purchase (ticket, subscription or membership), before or after the onboarding.
  // `null` only without `onboardingAt`; always a boolean once an onboarding is set.
  hasPurchases?: boolean | null;
  // Number of distinct orders placed since the day of the onboarding (included, Paris time):
  // `null` without an onboarding, `0` when nothing was ordered since
  onboardingOrderCount?: number | null;
  // Bought nomad tickets and nothing else (WordPress decides what a nomad ticket is)
  isNomad?: boolean;
  // Every nomad day of the member, oldest first (also for someone who is not nomad anymore)
  nomadDays?: NomadDay[];
}

export interface Member extends MemberListItem {
  activity: number;
  totalActivity: number;
  macAddresses: string[];
  trustedUser: boolean; // with at least 10 days of totalActivity
  activeUser: boolean; // with at least 20 days of activity (in the last 180 days)
  badgeId?: string;
  // Whether the admin flag can be toggled from here: some accounts hold several
  // roles and must be changed in WordPress itself.
  isAdminEditable: boolean;
  canPayByBankTransfer: boolean;
  isEligibleToReducedRate: boolean;
  isBlidaResident: boolean;
  isBoardCandidate: boolean;
  polaroidName: string;
  polaroidDescription: string;
  legalStatus: string;
  activityType: string;
}

/**
 * Values allowed for the member attributes backed by a closed list.
 * Where they are actually stored is the API's business, not ours.
 */
export type MemberAttributes = {
  legalStatus: string[];
  activityType: string[];
};

export const isMembershipNonCompliant = (member: Member | MemberListItem) => {
  return Boolean(
    !member.membershipOk &&
    member.lastSeen &&
    dayjs(member.lastSeen).isSame(dayjs(), 'year') &&
    (!member.lastMembership ||
      dayjs(member.lastSeen).isAfter(dayjs().year(member.lastMembership).endOf('year'), 'year')),
  );
};

export const isMemberBalanceInsufficient = (member: Member | MemberListItem) => {
  const isAttendingWithoutSufficientBalance =
    member.attending && !member.balance && !member.hasActiveSubscription;
  return member.balance < 0 || isAttendingWithoutSufficientBalance;
};

export const isMemberOrderFromWordpress = (reference?: string | null) => {
  return reference?.startsWith('POUL-');
};

export const getAllMembers = (): Promise<MemberListItem[]> => {
  return HTTP.get('/api/members').then(({ data }) => data);
};

export const getVotingMembers = (): Promise<MemberListItem[]> => {
  return HTTP.get('/api/voting-members').then(({ data }) => data);
};

export const getMember = (id: string): Promise<Member> => {
  return HTTP.get(`/api/members/${id}`).then(({ data }) => data);
};

/**
 * Update a member. Send whichever attributes changed: the API knows where each
 * of them is actually stored, and ignores the read-only ones.
 */
export const updateMember = (id: string, member: Partial<Member>): Promise<Member> => {
  return HTTP.put(`/api/members/${id}`, member).then(({ data }) => data);
};

export const updateMemberBagdeId = (
  id: string,
  badgeId: string,
): Promise<{ memberId: string; badgeId: string }> => {
  return HTTP.put(`/api/members/${id}/badgeId`, { badgeId }).then(({ data }) => data);
};

export const updateMemberMacAddresses = (id: string, macAddresses: string[]): Promise<Member> => {
  return HTTP.put(`/api/members/${id}/mac-addresses`, macAddresses).then(({ data }) => data);
};

export const getMemberActivity = (id: string): Promise<AttendanceWithCoverage[]> => {
  return HTTP.get(`/api/members/${id}/activity`).then(({ data }) => data);
};

export const addMemberActivity = (
  memberId: string,
  activity: Pick<Attendance, 'date' | 'value'> & { comment: string },
): Promise<Attendance> => {
  return HTTP.post(`/api/members/${memberId}/activity`, activity).then(({ data }) => data);
};

export const updateMemberActivity = (
  memberId: string,
  activityId: string,
  activity: Attendance & { comment: string },
): Promise<Attendance> => {
  return HTTP.put(`/api/members/${memberId}/activity/${activityId}`, activity).then(
    ({ data }) => data,
  );
};

export const syncMember = (id: string): Promise<Member> => {
  return HTTP.post(`/api/members/${id}/sync-wordpress`).then(({ data }) => data);
};

export const buildMemberWordpressProfileUrl = (wordpressUserId: number) => {
  return new URL(
    `/wp-admin/user-edit.php?user_id=${wordpressUserId}`,
    import.meta.env.VUE_APP_WORDPRESS_BASE_URL,
  ).toString();
};

export const buildMemberWordpressOrdersUrl = (wordpressUserId: number) => {
  return new URL(
    `/wp-admin/edit.php?s&post_status=all&post_type=shop_order&_customer_user=${wordpressUserId}`,
    import.meta.env.VUE_APP_WORDPRESS_BASE_URL,
  ).toString();
};

export const buildWordpressSearchOrderByReferenceUrl = (orderReference: string) => {
  return new URL(
    `/wp-admin/edit.php?post_type=shop_order&s=${orderReference}`,
    import.meta.env.VUE_APP_WORDPRESS_BASE_URL,
  ).toString();
};

export const getMemberAuditEvents = (id: string): Promise<AuditEvent[]> => {
  return HTTP.get(`/api/members/${id}/audit`).then(({ data }) => data);
};

export type MemberCapabilities = {
  [capability in UserCapabilities]: boolean;
};

export const getMemberCapabilities = (id: string): Promise<MemberCapabilities> => {
  return HTTP.get(`/api/members/${id}/capabilities`).then(({ data }) => data);
};

export const updateMemberCapabilities = (
  id: string,
  capabilities: Partial<MemberCapabilities>,
): Promise<MemberCapabilities> => {
  return HTTP.put(`/api/members/${id}/capabilities`, capabilities).then(({ data }) => data);
};

export const getMemberAttributes = (): Promise<MemberAttributes> => {
  return HTTP.get('/api/members/attributes').then(({ data }) => data);
};

export const impersonateMember = (
  id: string,
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> => {
  return HTTP.post(`/api/members/${id}/impersonate`, { refreshToken }).then(({ data }) => data);
};
