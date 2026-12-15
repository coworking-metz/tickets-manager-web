<template>
  <section class="flex size-full flex-col">
    <EmptyState
      v-if="!date"
      :animation="SelectCalendarDate"
      class="mx-auto mb-16 lg:mt-72 lg:mb-32"
      :description="$t('attendance.detail.select.description')"
      loop
      :title="$t('attendance.detail.select.title')" />
    <template v-else>
      <header
        class="z-10 flex flex-col items-start border-b border-gray-200 bg-slate-50/90 backdrop-blur-sm max-sm:px-3 lg:sticky lg:top-0 lg:pt-12 dark:border-neutral-700 dark:bg-stone-900/90 [@media_((min-height:840px)_and_(min-width:1024px))]:pt-40">
        <h1
          class="w-full text-2xl leading-7 font-bold text-gray-900 sm:mx-0 sm:truncate sm:text-3xl sm:tracking-tight dark:text-gray-100">
          {{ capitalize(dayjs(date).format('dddd LL')) }}
        </h1>
        <p
          v-if="attendance?.date && attendance.date === date"
          class="mt-1 truncate text-base text-slate-500 dark:text-slate-400">
          {{ $t('attendance.detail.attending', { count: attendance?.data.members.length }) }}
        </p>

        <AppSearchField
          id="members-search"
          v-model="queryState.search"
          class="my-4 w-full"
          clearable
          hide-details
          input-class="pr-0"
          name="members-search"
          :placeholder="$t('attendance.detail.search.placeholder')"
          :prepend-icon="mdiMagnify">
          <template #after>
            <Menu as="div" class="relative -ml-px block">
              <MenuButton
                class="relative -ml-px inline-flex h-full items-center rounded-r-md border border-gray-300 bg-gray-50 px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none sm:text-sm dark:border-neutral-600 dark:bg-zinc-800 dark:text-gray-300 dark:hover:bg-zinc-700/50 dark:active:bg-zinc-700/80">
                <AppIcon class="size-5 shrink-0 text-gray-400" :icon="mdiSort" />
                <span class="ml-2 whitespace-nowrap max-sm:hidden">
                  {{
                    $t('attendance.detail.sort.label', {
                      ...(queryState.sort && {
                        suffix: $t(
                          `attendance.detail.sort.value.${queryState.sort}`,
                        ).toLocaleLowerCase(),
                      }),
                    })
                  }}
                </span>
                <AppIcon class="-mr-1.5 ml-2.5 size-5 text-gray-400" :icon="mdiChevronDown" />
              </MenuButton>
              <Transition
                enter-active-class="transition ease-out duration-100"
                enter-from-class="transform opacity-0 scale-95"
                enter-to-class="transform opacity-100 scale-100"
                leave-active-class="transition ease-in duration-75"
                leave-from-class="transform opacity-100 scale-100"
                leave-to-class="transform opacity-0 scale-95">
                <MenuItems
                  class="absolute right-0 z-10 mt-2 -mr-1 w-56 origin-top-right rounded-md bg-white text-gray-700 shadow-lg ring-1 ring-black/5 focus:outline-none dark:border dark:border-neutral-600 dark:bg-neutral-800 dark:text-gray-300">
                  <div class="py-1">
                    <MenuItem
                      v-for="listSorter in ALL_LIST_SORTERS"
                      :key="`members-list-sort-${listSorter.key}`"
                      v-slot="{ active, close }">
                      <button
                        :class="[
                          active &&
                            'bg-gray-100 text-gray-900 dark:bg-neutral-900 dark:text-gray-100',
                          'flex w-full flex-row justify-between gap-3 px-4 py-2 sm:text-sm',
                        ]"
                        @click="
                          () => {
                            queryState.sort = listSorter.key;
                            close();
                          }
                        ">
                        {{ $t(`attendance.detail.sort.value.${listSorter.key}`) }}
                        <AppIcon
                          v-if="listSorter.key === queryState.sort"
                          class="-mr-1.5 ml-2.5 size-4 shrink-0"
                          :icon="mdiCheck" />
                      </button>
                    </MenuItem>
                  </div>
                </MenuItems>
              </Transition>
            </Menu>
          </template>
        </AppSearchField>
      </header>

      <section v-if="nomads.length" class="mt-4 mb-6">
        <h2 class="mb-2 px-3 text-sm font-semibold text-gray-900 sm:px-0 dark:text-gray-100">
          {{ $t('attendance.detail.nomads.title') }}
        </h2>
        <ol
          class="divide-y divide-gray-200 bg-white text-sm ring-1 ring-black/5 dark:divide-neutral-700 dark:bg-neutral-800"
          role="list">
          <li v-for="nomad in nomads" :key="`${nomad.member._id}-${nomad.day.orderReference}`">
            <RouterLink
              class="flex w-full transition-colors hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-neutral-900/50 dark:active:bg-neutral-900"
              :to="{
                name: ROUTE_NAMES.MEMBERS.DETAIL.INDEX,
                params: { memberId: nomad.member._id },
              }">
              <MemberCard class="w-full" :member="nomad.member">
                <p
                  v-if="nomad.day.beneficiary"
                  class="mt-3 text-sm text-gray-700 dark:text-gray-300">
                  {{ $t('attendance.detail.nomads.beneficiary', { name: nomad.day.beneficiary }) }}
                </p>
                <template #append>
                  <AppIcon
                    class="mr-1.5 ml-auto size-6 shrink-0 text-gray-400 dark:text-gray-500"
                    :icon="mdiChevronRight" />
                </template>
              </MemberCard>
            </RouterLink>
          </li>
        </ol>
      </section>

      <section v-if="onboardings.length" class="mt-4 mb-6">
        <h2 class="mb-2 px-3 text-sm font-semibold text-gray-900 sm:px-0 dark:text-gray-100">
          {{ $t('attendance.detail.onboardings.title') }}
        </h2>
        <ol
          class="divide-y divide-gray-200 bg-white text-sm ring-1 ring-black/5 dark:divide-neutral-700 dark:bg-neutral-800"
          role="list">
          <li v-for="onboarding in onboardings" :key="onboarding._id">
            <RouterLink
              class="flex w-full transition-colors hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-neutral-900/50 dark:active:bg-neutral-900"
              :to="{
                name: ROUTE_NAMES.MEMBERS.DETAIL.INDEX,
                params: { memberId: onboarding._id },
              }">
              <MemberCard class="w-full" :member="onboarding">
                <div class="mt-3 flex shrink flex-row flex-wrap items-center gap-2">
                  <time
                    class="text-sm font-medium text-gray-900 dark:text-gray-100"
                    :datetime="onboarding.onboardingAt as string">
                    {{ formatInParis(onboarding.onboardingAt, 'LT') }}
                  </time>
                  <OnboardingStateBadge :member="onboarding" />
                </div>
                <template #append>
                  <AppIcon
                    class="mr-1.5 ml-auto size-6 shrink-0 text-gray-400 dark:text-gray-500"
                    :icon="mdiChevronRight" />
                </template>
              </MemberCard>
            </RouterLink>
          </li>
        </ol>
      </section>

      <template v-if="attendance?.date && attendance.date === date">
        <!-- Nobody can have attended a future day: no empty state there -->
        <template v-if="!attendance?.data.members.length">
          <EmptyState
            v-if="!isFutureDate"
            :animation="EmptyOffice"
            animation-class="!-my-8"
            class="mx-auto my-16 lg:my-32"
            :description="$t('attendance.detail.empty.description')"
            loop
            :title="$t('attendance.detail.empty.title')" />
        </template>
        <EmptyState
          v-else-if="queryState.search && !filteredList.length"
          class="mx-auto my-16 lg:my-32"
          :title="$t('attendance.detail.search.empty.title')" />
        <ol
          v-else-if="filteredList.length"
          class="mb-16 divide-y divide-gray-200 bg-white text-sm ring-1 ring-black/5 dark:divide-neutral-700 dark:bg-neutral-800">
          <li v-for="member in filteredList" :key="member._id">
            <RouterLink
              class="flex w-full transition-colors hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-neutral-900/50 dark:active:bg-neutral-900"
              :to="{
                name: ROUTE_NAMES.MEMBERS.DETAIL.INDEX,
                params: { memberId: member._id },
              }">
              <AttendingMemberCard class="w-full" :member="member">
                <template #append>
                  <AppIcon
                    class="mr-1.5 ml-auto size-6 shrink-0 text-gray-400 dark:text-gray-500"
                    :icon="mdiChevronRight" />
                </template>
              </AttendingMemberCard>
            </RouterLink>
          </li>
        </ol>
      </template>
      <LoadingSpinner v-else-if="loading" class="mx-auto my-16 size-12 lg:my-64" />
    </template>
  </section>
</template>

<script setup lang="ts">
import AttendingMemberCard from './AttendingMemberCard.vue';
import EmptyOffice from '@/assets/animations/empty-office.lottie';
import SelectCalendarDate from '@/assets/animations/select-calendar-date.lottie';
import AppIcon from '@/components/AppIcon.vue';
import EmptyState from '@/components/EmptyState.vue';
import LoadingSpinner from '@/components/LoadingSpinner.vue';
import MemberCard from '@/components/MemberCard.vue';
import AppSearchField from '@/components/form/AppSearchField.vue';
import { DATE_FORMAT, formatInParis, getParisDay } from '@/helpers/dates';
import { searchIn } from '@/helpers/text';
import { ROUTE_NAMES } from '@/router/names';
import {
  AttendancePeriod,
  AttendingMember,
  computeActivityFromAttendance,
} from '@/services/api/attendance';
import { MemberListItem } from '@/services/api/members';
import OnboardingStateBadge from '@/views/Private/Members/OnboardingStateBadge.vue';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue';
import { mdiCheck, mdiChevronDown, mdiChevronRight, mdiMagnify, mdiSort } from '@mdi/js';
import dayjs from 'dayjs';
import { capitalize } from 'lodash';
import { PropType, computed } from 'vue';
import { parseAsString, useQueryStates } from 'vue-qs';
import type { NomadAttendee } from './nomadAttendee';

interface ListSorter {
  key: string;
  sort: (a: AttendingMember, b: AttendingMember) => number;
}

const ALL_LIST_SORTERS = computed<ListSorter[]>(() => [
  {
    key: 'name',
    sort: (a, b) =>
      [a.firstName, a.lastName]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()
        .localeCompare([b.firstName, b.lastName].filter(Boolean).join(' ').toLocaleLowerCase()),
  },
  {
    key: 'activity',
    sort: (a, b) =>
      computeActivityFromAttendance(b.attendance) - computeActivityFromAttendance(a.attendance),
  },
]);

const props = defineProps({
  attendance: {
    type: Object as PropType<AttendancePeriod<'day'> | null>,
    default: null,
  },
  date: {
    type: String,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  onboardings: {
    type: Array as PropType<MemberListItem[]>,
    default: () => [],
  },
  nomads: {
    type: Array as PropType<NomadAttendee[]>,
    default: () => [],
  },
});

const queryState = useQueryStates({
  search: parseAsString.withDefault(''),
  sort: parseAsString.withDefault('activity'),
});

// Strictly after today in Paris (today itself keeps its empty state)
const isFutureDate = computed(() => dayjs(props.date, DATE_FORMAT).isAfter(getParisDay(), 'day'));

const filteredList = computed(() => {
  return (props.attendance?.data.members || [])
    .filter((member) =>
      searchIn(
        queryState.search,
        [member.firstName, member.lastName].filter(Boolean).join(' '),
        [member.lastName, member.firstName].filter(Boolean).join(' '),
        member.email,
      ),
    )
    .sort(ALL_LIST_SORTERS.value.find((s) => s.key === queryState.sort)?.sort);
});
</script>
