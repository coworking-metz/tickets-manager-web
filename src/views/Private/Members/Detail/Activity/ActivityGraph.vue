<template>
  <section class="overflow-visible">
    <VueECharts
      :option="options"
      :style="{
        height: '172px',
        width: `${20 * ceil(dayjs(rangeEnd).diff(props.startDate, 'week', true)) + 96}px`,
      }"
      @click="onSelect" />
    <slot />
  </section>
</template>

<script setup lang="ts">
import { ROUTE_NAMES } from '@/router/names';
import { AttendanceWithCoverage, NomadDay } from '@/services/api/members';
import { useTheme } from '@/services/theme';
import { theme } from '@/styles/colors';
import { useStatsColors } from '@/views/Private/Stats/statsColors';
import { useWindowSize } from '@vueuse/core';
import dayjs from 'dayjs';
import weekOfYear from 'dayjs/plugin/weekOfYear.js';
import { HeatmapChart } from 'echarts/charts.js';
import { CalendarComponent, TooltipComponent, VisualMapComponent } from 'echarts/components.js';
import { use } from 'echarts/core.js';
import { CanvasRenderer } from 'echarts/renderers.js';
import { capitalize, ceil, range } from 'lodash';
import { PropType, computed, reactive } from 'vue';
import VueECharts from 'vue-echarts';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import type { HeatmapSeriesOption } from 'echarts/charts.js';
import type {
  CalendarComponentOption,
  TooltipComponentOption,
  VisualMapComponentOption,
} from 'echarts/components.js';
import type { ComposeOption } from 'echarts/core.js';

use([TooltipComponent, VisualMapComponent, CalendarComponent, HeatmapChart, CanvasRenderer]);

dayjs.extend(weekOfYear);

const i18n = useI18n();
const router = useRouter();
const props = defineProps({
  activity: {
    type: Array as PropType<AttendanceWithCoverage[]>,
    default: () => [],
  },
  startDate: {
    type: String,
    default: () => dayjs().subtract(6, 'month').format('YYYY-MM-DD'),
  },
  endDate: {
    type: String,
    default: () => dayjs().format('YYYY-MM-DD'),
  },
  selectedDate: {
    type: String as PropType<string | null>,
    default: null,
  },
  // Nomad days of the member: drawn as their own color, unless the member came that day (attendance wins)
  nomadDays: {
    type: Array as PropType<NomadDay[]>,
    default: () => [],
  },
});

const DATE_FORMAT = 'YYYY-MM-DD';

// Upcoming nomad days stay visible past today
const rangeEnd = computed(() =>
  props.nomadDays.reduce((end, { date }) => (date > end ? date : end), props.endDate),
);

const attendedDates = computed(
  () => new Set(props.activity.map(({ date }) => dayjs(date).format(DATE_FORMAT))),
);
// One cell per date: several nomad days on the same date (guests) share it
const visibleNomadDays = computed(() => {
  const byDate = new Map<string, string[]>();
  props.nomadDays
    .filter(
      ({ date }) =>
        !attendedDates.value.has(date) && date >= props.startDate && date <= rangeEnd.value,
    )
    .forEach(({ date, beneficiary }) =>
      byDate.set(date, [...(byDate.get(date) ?? []), ...(beneficiary ? [beneficiary] : [])]),
    );
  return [...byDate.entries()].map(([date, beneficiaries]) => ({ date, beneficiaries }));
});

const { width } = useWindowSize();
const state = reactive({
  shouldHideTooltip: false, // https://github.com/apache/echarts/issues/16454
});
const now = dayjs();

const statsColors = useStatsColors();
const getAttendanceColor = (attendance: AttendanceWithCoverage) => {
  if (props.selectedDate && dayjs(attendance.date).isSame(props.selectedDate, 'day')) {
    return '#92400e';
  }

  const debt = attendance.coverage.debt?.value;
  if (debt) {
    return debt === 1 ? '#b91c1c' : '#fca5a5'; // even tho it could be a full day, the most important is its non compliant
  }

  const duration = attendance.value;

  if (duration > 0) {
    if (attendance.type === 'subscription') {
      return duration >= 1 ? theme.meatBrown : theme.peachYellow;
    }

    if (attendance.type === 'ticket') {
      return duration >= 1 ? statsColors.value.ticket : `${statsColors.value.ticket}88`;
    }
  }

  return theme.silverSand;
};

const currentTheme = useTheme();
const options = computed<
  ComposeOption<
    | TooltipComponentOption
    | VisualMapComponentOption
    | CalendarComponentOption
    | HeatmapSeriesOption
  >
>(() => ({
  tooltip: {
    position: ([_x, y]) => {
      return y <= 80 ? 'bottom' : 'top';
    },
    show: !state.shouldHideTooltip,
    className:
      'p-0! border-0! rounded-xl! overflow-hidden! text-gray-700! dark:text-gray-300! bg-white! dark:bg-neutral-800!',
    formatter: (params) => {
      const { seriesIndex, dataIndex } = params as { seriesIndex: number; dataIndex: number };
      if (seriesIndex === 1) {
        const { date, beneficiaries } = visibleNomadDays.value[dataIndex];
        return `
        <div class="flex flex-col px-4 py-3 whitespace-pre-line">${i18n.t(
          beneficiaries.length
            ? 'members.detail.attendance.graph.nomadFor'
            : 'members.detail.attendance.graph.nomad',
          { date: dayjs(date).format('ll'), name: beneficiaries.join(', ') },
        )}</div>
      `;
      }
      const attendance = (props.activity ?? [])[dataIndex];
      return `
        <div class="flex flex-col px-4 py-3 whitespace-pre-line">${i18n.t(
          'members.detail.attendance.graph.tooltip',
          {
            date: dayjs(attendance.date).format('ll'),
            amount:
              attendance.value === 1
                ? i18n.t('members.detail.attendance.graph.value.FULL')
                : attendance.value === 0.5
                  ? i18n.t('members.detail.attendance.graph.value.HALF')
                  : i18n.t('members.detail.attendance.graph.value.NONE'),
            ...(attendance.coverage.debt?.value &&
              attendance.coverage.debt?.value !== attendance.value && {
                suffix:
                  attendance.coverage.debt.value === 1
                    ? i18n.t('members.detail.attendance.graph.withNonCompliantValue.FULL')
                    : i18n.t('members.detail.attendance.graph.withNonCompliantValue.HALF'),
              }),
          },
        )}
        </div>
      `;
    },
  },
  visualMap: {
    show: false,
  },
  calendar: {
    top: 20,
    left: 48,
    cellSize: 20,
    splitLine: {
      lineStyle: {
        color: currentTheme.value === 'light' ? theme.charlestonGreen : '#a3a3a3',
      },
    },
    monthLabel: {
      nameMap: range(12).map((index) => capitalize(now.set('month', index).format('MMMM'))),
      color: currentTheme.value === 'light' ? theme.charlestonGreen : '#9ca3af',
    },
    dayLabel: {
      firstDay: 0,
      nameMap: range(7).map((index) => capitalize(now.set('day', index).format('dd'))),
      color: currentTheme.value === 'light' ? theme.charlestonGreen : '#9ca3af',
    },
    range: [rangeEnd.value, props.startDate],
    itemStyle: {
      borderWidth: 0.5,
      borderColor: currentTheme.value === 'light' ? '#e5e7eb' : '#9ca3af',
      color: currentTheme.value === 'light' ? '#ffffff' : '#000000',
    },
    yearLabel: { show: false },
  },
  series: [
    {
      type: 'heatmap',
      coordinateSystem: 'calendar',
      data: props.activity.map((attendance) => {
        return {
          value: [dayjs(attendance.date).format('YYYY-MM-DD'), attendance.value],
          itemStyle: {
            color: getAttendanceColor(attendance),
          },
        };
      }),
    },
    {
      type: 'heatmap',
      coordinateSystem: 'calendar',
      data: visibleNomadDays.value.map(({ date }) => ({
        value: [date, 1],
        itemStyle: {
          color: statsColors.value.nomadOrder,
        },
      })),
    },
  ],
}));

const onSelect = ({ data, seriesIndex }: any) => {
  // a nomad day has no attendance to open
  if (seriesIndex === 1) {
    return;
  }
  const [date] = data.value as [string];
  const selected = props.activity.find(
    (activity) => dayjs(activity.date).format('YYYY-MM-DD') === date,
  );
  if (selected) {
    if (width.value < 840) {
      state.shouldHideTooltip = true;
    }

    router
      .replace({
        name: ROUTE_NAMES.MEMBERS.DETAIL.TIMELINE.ACTIVITY.DETAIL,
        params: {
          date: selected.date,
          id: router.currentRoute.value.params.id,
        },
      })
      .finally(() => {
        if (width.value < 840) {
          state.shouldHideTooltip = false;
        }
      });
  }
};
</script>
