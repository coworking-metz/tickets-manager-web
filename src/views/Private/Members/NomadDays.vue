<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-redundant-roles -- Safari/VoiceOver drops the list semantics of unstyled lists (list-style: none) -->
  <ul class="flex flex-wrap gap-1" role="list">
    <li v-for="day in days" :key="`${day.date}-${day.orderReference}`">
      <span
        :class="[
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs leading-6 whitespace-nowrap ring-1 ring-inset',
          KIND_CLASSES[getDayKind(day)],
        ]"
        :title="day.orderReference">
        <time :datetime="day.date">{{ dayjs(day.date).format('ddd D MMM') }}</time>
        <span v-if="day.beneficiary" class="font-medium">
          {{ $t('members.nomad.beneficiary', { name: day.beneficiary }) }}
        </span>
      </span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { getParisDay } from '@/helpers/dates';
import dayjs from 'dayjs';
import type { NomadDay } from '@/services/api/members';

defineProps<{
  days: NomadDay[];
}>();

const KIND_CLASSES = {
  today: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
  upcoming: 'bg-indigo-500/10 text-indigo-600 ring-indigo-500/20 dark:text-indigo-400',
  past: 'bg-neutral-500/10 text-neutral-500 ring-neutral-500/20',
};

const today = getParisDay();
// `YYYY-MM-DD`: comparing strings is comparing days
const getDayKind = ({ date }: NomadDay) =>
  date === today ? 'today' : date > today ? 'upcoming' : 'past';
</script>
