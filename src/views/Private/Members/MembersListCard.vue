<template>
  <div :class="['flex items-center p-4 sm:px-6', loading && 'animate-pulse']">
    <div class="flex min-w-0 flex-1 items-start">
      <div class="relative">
        <MembersThumbnail
          class="shrink-0 text-sm"
          :email="member?.email"
          :name="fullname"
          :thumbnail="member?.thumbnail" />
        <span
          v-if="member?.attending"
          class="absolute right-0 bottom-0 block size-3 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-neutral-800" />
      </div>
      <div class="flex min-w-0 flex-1 flex-row flex-wrap justify-between gap-3 pl-4">
        <div class="flex min-w-48 shrink grow basis-0 flex-col items-start">
          <template v-if="member">
            <p class="shrink-0 font-medium text-indigo-600 sm:text-sm dark:text-indigo-400">
              {{ fullname }}
              <!-- eslint-disable-next-line @intlify/vue-i18n/no-raw-text -->
              <span
                v-if="member?.badgeId"
                aria-label="badge"
                class="ml-1"
                role="img"
                :title="member.badgeId"
                v-text="badgeEmoji" />
            </p>

            <p class="mt-1 flex w-full items-center text-sm text-gray-500 dark:text-gray-400">
              <span class="truncate">{{ member.email }}</span>
            </p>

            <div
              v-if="
                isRegularMember(member) &&
                (isMemberBalanceInsufficient(member) || isMembershipNonCompliant(member))
              "
              class="mt-3 flex shrink flex-row items-center gap-1">
              <span
                v-if="isMemberBalanceInsufficient(member)"
                class="shrink basis-0 rounded-full bg-red-500/10 px-2 py-0.5 text-center text-xs leading-6 whitespace-nowrap text-red-400 ring-1 ring-red-500/20 ring-inset">
                {{
                  $t('members.detail.orders.tickets.debt', {
                    count: Math.abs(member.balance),
                  })
                }}
              </span>
              <span
                v-if="isMembershipNonCompliant(member) && !member.isNomad"
                class="shrink basis-0 rounded-full bg-neutral-500/10 px-2 py-0.5 text-center text-xs leading-6 whitespace-nowrap text-neutral-500 ring-1 ring-neutral-500/20 ring-inset">
                {{
                  member.lastMembership
                    ? $t('members.detail.membership.last', { year: member.lastMembership })
                    : $t('members.detail.membership.none')
                }}
              </span>
            </div>
          </template>
          <template v-else-if="loading">
            <LoadingSkeleton class="h-4 w-32" />
            <LoadingSkeleton class="mt-2 h-4 w-48" />
          </template>
        </div>
        <div
          v-if="showNomad && member?.nomadDays?.length"
          class="flex min-w-48 shrink flex-col gap-1 sm:items-end">
          <p class="text-gray-500 sm:text-sm dark:text-gray-400">
            {{ $t('members.list.nomad.label', member.nomadDays.length) }}
          </p>
          <NomadDays class="sm:justify-end" :days="member.nomadDays" />
        </div>
        <div
          v-else-if="member?.onboardingAt && (showOnboarding || !isRegularMember(member))"
          class="flex min-w-48 shrink flex-col gap-1 sm:items-end">
          <i18n-t
            class="flex flex-col text-gray-500 sm:items-end sm:text-sm dark:text-gray-400"
            keypath="members.list.onboarding.label"
            scope="global"
            tag="p">
            <template #date>
              <time
                class="inline-block font-medium text-gray-900 dark:text-gray-100"
                :datetime="member.onboardingAt">
                {{ onboardingDate }}
              </time>
            </template>
          </i18n-t>
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 sm:justify-end">
            <OnboardingStateBadge :member="member" />
            <p
              v-if="onboardingOrderCountLabel"
              class="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <AppIcon class="size-4 shrink-0" :icon="mdiCartOutline" />
              {{ onboardingOrderCountLabel }}
            </p>
          </div>
        </div>
        <i18n-t
          v-else-if="member?.attending"
          class="flex min-w-48 shrink flex-col text-gray-500 sm:items-end sm:text-sm dark:text-gray-400"
          keypath="members.detail.profile.attending"
          scope="global"
          tag="p">
          <template v-if="member?.location" #location>
            <span class="inline-block font-medium text-gray-900 dark:text-gray-100">
              {{ $t(`members.detail.profile.location.${member.location}`) }}
            </span>
          </template>
        </i18n-t>
        <i18n-t
          v-else-if="member?.lastSeen"
          class="flex min-w-48 shrink flex-col text-gray-500 sm:items-end sm:text-sm dark:text-gray-400"
          keypath="members.detail.profile.lastSeen"
          scope="global"
          tag="p">
          <template #date>
            <time
              class="inline-block font-medium text-gray-900 lowercase dark:text-gray-100"
              :datetime="member.lastSeen">
              {{
                dayjs().diff(member.lastSeen, 'hour') < 1
                  ? dayjs(member.lastSeen).fromNow()
                  : dayjs(member.lastSeen).calendar(dayjs())
              }}
            </time>
          </template>
          <template v-if="member?.location" #location>
            <span>
              {{ $t(`members.detail.profile.location.${member.location}`) }}
            </span>
          </template>
        </i18n-t>
      </div>
    </div>
    <slot name="append" />
  </div>
</template>

<script setup lang="ts">
import MembersThumbnail from './MembersThumbnail.vue';
import NomadDays from './NomadDays.vue';
import OnboardingStateBadge from './OnboardingStateBadge.vue';
import { getOnboardingKind, isRegularMember } from './memberOnboardings';
import AppIcon from '@/components/AppIcon.vue';
import LoadingSkeleton from '@/components/LoadingSkeleton.vue';
import { formatInParis } from '@/helpers/dates';
import {
  MemberListItem,
  isMemberBalanceInsufficient,
  isMembershipNonCompliant,
} from '@/services/api/members';
import { mdiCartOutline } from '@mdi/js';
import dayjs from 'dayjs';
import { PropType, computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  member: {
    type: Object as PropType<MemberListItem>,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  // Shows the onboarding date even for someone who has since ordered (onboardings tab)
  showOnboarding: {
    type: Boolean,
    default: false,
  },
  // Shows the nomad days instead of the presence (nomads tab)
  showNomad: {
    type: Boolean,
    default: false,
  },
});

const i18n = useI18n();

const fullname = computed<string>(() =>
  [props.member?.firstName, props.member?.lastName].filter(Boolean).join(' '),
);

// An upcoming onboarding shows its time, a past one only its day
const onboardingDate = computed<string>(() => {
  const { onboardingAt } = props.member ?? {};
  if (!onboardingAt) {
    return '';
  }
  return formatInParis(
    onboardingAt,
    getOnboardingKind(props.member) === 'upcoming' ? 'ddd LL, LT' : 'LL',
  );
});

// Orders placed since the onboarding: meaningless (always 0) while the onboarding is still to come
const onboardingOrderCountLabel = computed<string | null>(() => {
  const { onboardingOrderCount } = props.member ?? {};
  if (onboardingOrderCount == null || getOnboardingKind(props.member) === 'upcoming') {
    return null;
  }
  return i18n.t('members.list.onboardingOrderCount', { count: onboardingOrderCount });
});

const badgeEmoji = '🪪';
</script>
