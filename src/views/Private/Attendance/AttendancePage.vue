<template>
  <article
    class="mx-auto flex w-full max-w-7xl grow flex-col items-stretch gap-6 lg:flex-row lg:items-start">
    <Head>
      <title>{{ $t('attendance.head.title') }}</title>
    </Head>

    <section
      class="flex max-w-xl shrink-0 grow flex-col pt-12 pb-6 lg:sticky lg:top-12 lg:py-0 [@media_((min-height:840px)_and_(min-width:1024px))]:top-40">
      <header class="flex flex-col items-start max-sm:px-3">
        <div class="flex flex-row">
          <h1
            class="text-2xl leading-7 font-bold text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight dark:text-gray-100">
            {{ $t('attendance.heading') }}
          </h1>
          <ErrorBadge
            v-if="fetchAttendanceErrorText"
            class="mb-0.5 ml-2 self-end sm:mb-1"
            :description="fetchAttendanceErrorText"
            :retrying="isFetchingAttendance"
            :title="
              $t('attendance.onFetch.fail', {
                start: dayjs(calendarPeriod?.start).format('L'),
                end: dayjs(calendarPeriod?.end).format('L'),
              })
            "
            @retry="refetchAttendance" />
        </div>
        <p class="mt-1 text-base text-slate-500 sm:truncate dark:text-slate-400">
          {{ $t('attendance.description') }}
        </p>

        <div class="my-4 flex w-full flex-row items-center justify-between">
          <div
            class="flex min-h-10 max-w-48 shrink grow items-stretch rounded-md border border-gray-300 bg-white shadow-sm md:items-stretch dark:border-neutral-600 dark:bg-neutral-800">
            <AppButtonText
              class="p-2!"
              color="gray"
              :to="{
                ...currentRoute,
                query: {
                  ...currentRoute.query,
                  month: dayjs(state.selectedMonth).subtract(1, 'month').format('YYYY-MM'),
                },
              }">
              <span class="sr-only">{{ $t('attendance.navigation.previousMonth') }}</span>
              <AppIcon class="size-5 text-gray-400" :icon="mdiChevronLeft" />
            </AppButtonText>
            <time
              v-if="state.selectedMonth"
              class="grow self-center px-3.5 text-center text-sm font-medium text-gray-900 focus:relative dark:bg-neutral-800 dark:text-gray-100"
              :datetime="state.selectedMonth">
              {{ capitalize(dayjs(state.selectedMonth).format('MMM YYYY')) }}
            </time>
            <AppButtonText
              class="p-2!"
              color="gray"
              :to="{
                ...currentRoute,
                query: {
                  ...currentRoute.query,
                  month: dayjs(state.selectedMonth).add(1, 'month').format('YYYY-MM'),
                },
              }">
              <span class="sr-only">{{ $t('attendance.navigation.nextMonth') }}</span>
              <AppIcon class="size-5 text-gray-400" :icon="mdiChevronRight" />
            </AppButtonText>
          </div>

          <AppButtonPlain
            class="min-h-10 dark:focus:ring-offset-stone-900"
            color="neutral"
            :to="{
              params: {
                ...currentRoute.params,
                date: dayjs().format('YYYY-MM-DD'),
              },
              query: {
                ...currentRoute.query,
                month: dayjs().format('YYYY-MM'),
              },
            }">
            {{ $t('attendance.navigation.today') }}
          </AppButtonPlain>
        </div>
      </header>

      <div class="relative border border-gray-200 dark:border-stone-700">
        <LoadingProgressBar v-if="isFetchingAttendance" class="absolute top-0 h-[2px] w-full" />
        <div
          v-if="calendarPeriod"
          class="grid grid-cols-7 divide-x divide-gray-300 border-b border-gray-300 bg-gray-200 text-center text-xs leading-6 font-semibold text-gray-700 lg:flex-none dark:divide-stone-600 dark:border-stone-600 dark:text-gray-300">
          <div
            v-for="weekIndex in 7"
            :key="`weekday-${weekIndex}`"
            class="bg-white py-2 dark:bg-neutral-800">
            {{
              dayjs(calendarPeriod.start)
                .add(weekIndex - 1, 'day')
                .format('ddd')
            }}
          </div>
        </div>

        <div class="flex text-xs leading-6 text-gray-700">
          <div class="isolate grid w-full grid-cols-7 grid-rows-5 gap-px">
            <RouterLink
              v-for="day in calendar"
              :key="day.date"
              :to="{
                params: {
                  date: `${day.date}`,
                },
                query: currentRoute.query,
              }">
              <AttendanceCalendarTile
                :attendance="day.attendance"
                :date="day.date"
                :in-current-month="
                  Boolean(
                    state.selectedMonth && dayjs(day.date).isSame(state.selectedMonth, 'month'),
                  )
                "
                :nomads-count="day.nomads.length"
                :onboardings-count="day.onboardings.length"
                :selected="day.isSelected" />
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <aside class="relative min-w-80 shrink grow basis-0 self-stretch">
      <AttendanceDetail
        :attendance="state.selectedAttendance"
        :date="date"
        :loading="isFetchingAttendance"
        :nomads="nomadsByDate.get(date) ?? []"
        :onboardings="onboardingsByDate.get(date) ?? []" />
    </aside>
  </article>
</template>

<script lang="ts" setup>
import AttendanceCalendarTile from './AttendanceCalendarTile.vue';
import AttendanceDetail from './AttendanceDetail.vue';
import AppIcon from '@/components/AppIcon.vue';
import ErrorBadge from '@/components/ErrorBadge.vue';
import LoadingProgressBar from '@/components/LoadingProgressBar.vue';
import AppButtonPlain from '@/components/form/AppButtonPlain.vue';
import AppButtonText from '@/components/form/AppButtonText.vue';
import { getParisDay } from '@/helpers/dates';
import { AttendancePeriod, getAttendancePerPeriod } from '@/services/api/attendance';
import { MemberListItem, getAllMembers } from '@/services/api/members';
import { membersQueryKeys, statsQueryKeys, useAppQuery } from '@/services/query';
import { compareByOnboardingDate } from '@/views/Private/Members/memberOnboardings';
import { mdiChevronLeft, mdiChevronRight } from '@mdi/js';
import { Head } from '@unhead/vue/components';
import dayjs from 'dayjs';
import { capitalize } from 'lodash';
import { computed, onMounted, reactive, watch } from 'vue';
import { useRoute } from 'vue-router';
import type { NomadAttendee } from './nomadAttendee';

const props = defineProps({
  month: {
    type: String,
    default: null,
  },
  date: {
    type: String,
    default: null,
  },
});

const currentRoute = useRoute();
const state = reactive({
  selectedMonth: null as string | null,
  selectedAttendance: null as AttendancePeriod<'day'> | null,
});

const calendarPeriod = computed(() => {
  if (!state.selectedMonth) {
    return null;
  }
  const startOfMonth = dayjs(state.selectedMonth).startOf('month');
  const start = startOfMonth.day() === 0 ? startOfMonth.day(-6) : startOfMonth.day(1);
  const end = start.add(5, 'weeks').day(7);

  return {
    start: start.format().substring(0, 10),
    end: end.format().substring(0, 10),
  };
});

const {
  isFetching: isFetchingAttendance,
  data: attendance,
  errorText: fetchAttendanceErrorText,
  refetch: refetchAttendance,
} = useAppQuery(
  computed(() => ({
    queryKey: statsQueryKeys.attendanceInPeriod(
      'day',
      calendarPeriod.value?.start as string,
      calendarPeriod.value?.end as string,
    ),
    queryFn: () =>
      getAttendancePerPeriod(
        'day',
        calendarPeriod.value?.start,
        calendarPeriod.value?.end,
      ) as unknown as AttendancePeriod<'day'>[],
    staleTime: 300_000,
    enabled: !!calendarPeriod.value?.start && !!calendarPeriod.value?.end,
  })),
);

// Same query as the members list, so it is usually already in cache. Every member with a
// onboarding date counts, whatever the status: the onboarding took place even if they ordered since.
const { data: members } = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.all(),
    queryFn: () => getAllMembers(),
  })),
);

// `onboardingAt` is an ISO instant: the day it falls on is the one in Paris, not in UTC
const onboardingsByDate = computed(() => {
  const onboardings = new Map<string, MemberListItem[]>();
  [...(members.value ?? [])]
    .filter((member) => member.onboardingAt && !member.isNomad)
    .sort(compareByOnboardingDate())
    .forEach((member) => {
      const date = getParisDay(member.onboardingAt);
      onboardings.set(date, [...(onboardings.get(date) ?? []), member]);
    });
  return onboardings;
});

// Nomad days booked for each date, whoever the buyer is (a mixed profile keeps its nomad days too)
const nomadsByDate = computed(() => {
  const nomads = new Map<string, NomadAttendee[]>();
  (members.value ?? []).forEach((member) => {
    (member.nomadDays ?? []).forEach((day) => {
      nomads.set(day.date, [...(nomads.get(day.date) ?? []), { member, day }]);
    });
  });
  return nomads;
});

const calendar = computed(() => {
  return Array.from({
    length: dayjs(calendarPeriod.value?.end).diff(calendarPeriod.value?.start, 'days') + 1,
  }).map((_, index) => {
    const date = dayjs(calendarPeriod.value?.start).add(index, 'day').format().substring(0, 10);
    const attendanceForThisDate = attendance.value?.find((day) => day.date === date);

    return {
      date,
      isSelected: date === props.date,
      attendance: attendanceForThisDate,
      onboardings: onboardingsByDate.value.get(date) ?? [],
      nomads: nomadsByDate.value.get(date) ?? [],
    };
  });
});

watch(
  [() => props.date, () => attendance.value],
  ([selectedDate, attendancePeriod]) => {
    if (selectedDate && dayjs(selectedDate, 'YYYY-MM-DD', true).isValid()) {
      const attendanceFound = attendancePeriod?.find(
        (day) => day.date === dayjs(selectedDate).format().substring(0, 10),
      );
      if (attendanceFound) {
        state.selectedAttendance = attendanceFound;
      }
    } else {
      state.selectedAttendance = null;
    }
  },
  { immediate: true },
);

onMounted(() => {
  if (props.month && dayjs(props.month, 'YYYY-MM', true).isValid()) {
    state.selectedMonth = props.month;
  } else if (props.date) {
    state.selectedMonth = dayjs(props.date).format('YYYY-MM');
  } else {
    state.selectedMonth = dayjs().format('YYYY-MM');
  }
});

watch(
  () => props.month,
  (month) => {
    if (month && dayjs(month, 'YYYY-MM', true).isValid()) {
      state.selectedMonth = month;
    }
  },
);
</script>
