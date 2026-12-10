<template>
  <nav :aria-label="label" :class="[VARIANTS[variant].nav, 'flex flex-row overflow-x-auto']">
    <RouterLink
      v-for="tab in tabs"
      :key="`tab-${tab.key}`"
      :aria-current="tab.key === selected ? 'page' : undefined"
      :class="[
        tab.key === selected ? VARIANTS[variant].selected : VARIANTS[variant].unselected,
        VARIANTS[variant].tab,
      ]"
      replace
      :to="tab.to">
      {{ tab.label }}
      <span
        v-if="!isNil(tab.count)"
        :class="[
          tab.key === selected
            ? 'bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-300'
            : 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100',
          VARIANTS[variant].badge,
          'inline-block rounded-full font-medium',
        ]">
        {{ tab.count }}
      </span>
      <span
        v-else-if="tab.loading"
        aria-hidden="true"
        :class="[
          VARIANTS[variant].loading,
          'inline-block animate-pulse rounded-full bg-gray-100 align-middle dark:bg-gray-700',
        ]" />
    </RouterLink>
  </nav>
</template>

<script setup lang="ts">
import { isNil } from 'lodash';
import { PropType } from 'vue';
import { RouteLocationRaw } from 'vue-router';

export interface AppTab {
  key: string;
  label: string;
  count?: number;
  // Counter still being fetched: shows a placeholder where the count will be
  loading?: boolean;
  to: RouteLocationRaw;
}

// `folder`: tabs attached to the content below them (sub-navigation), `underline`: tabs of a page header
const VARIANTS = {
  underline: {
    nav: 'gap-x-3 px-3 sm:px-0',
    tab: 'border-b-2 px-1 pt-2.5 pb-4 text-sm font-medium whitespace-nowrap',
    selected: 'border-indigo-500 text-indigo-600 dark:text-indigo-500',
    unselected:
      'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 hover:dark:border-gray-600 hover:dark:text-gray-200',
    badge: 'ml-2 px-2.5 py-0.5 text-xs',
    loading: 'ml-2 h-5 w-8',
  },
  folder: {
    nav: 'items-end gap-x-1 px-3 pt-1 sm:px-0',
    tab: 'shrink-0 rounded-t-lg border px-3 py-2 text-xs font-medium whitespace-nowrap',
    selected:
      'relative z-10 -mb-px border-gray-200 border-b-white bg-white text-indigo-600 dark:border-stone-700 dark:border-b-neutral-800 dark:bg-neutral-800 dark:text-indigo-400',
    unselected:
      'border-transparent bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 dark:bg-neutral-900 dark:text-gray-400 dark:hover:bg-neutral-700 dark:hover:text-gray-200',
    badge: 'ml-1.5 px-2 py-px text-[11px]',
    loading: 'ml-1.5 h-4 w-7',
  },
} as const;

defineProps({
  tabs: {
    type: Array as PropType<AppTab[]>,
    required: true,
  },
  selected: {
    type: String,
    required: true,
  },
  variant: {
    type: String as PropType<keyof typeof VARIANTS>,
    default: 'folder',
  },
  label: {
    type: String,
    default: undefined,
  },
});
</script>
