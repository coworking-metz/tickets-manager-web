<template>
  <nav
    :aria-label="label"
    class="flex flex-row items-end gap-x-1 overflow-x-auto px-3 pt-1 sm:px-0">
    <RouterLink
      v-for="tab in tabs"
      :key="`tab-${tab.key}`"
      :aria-current="tab.key === selected ? 'page' : undefined"
      :class="[
        tab.key === selected
          ? 'relative z-10 -mb-px border-gray-200 border-b-white bg-white text-indigo-600 dark:border-stone-700 dark:border-b-neutral-800 dark:bg-neutral-800 dark:text-indigo-400'
          : 'border-transparent bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 dark:bg-neutral-900 dark:text-gray-400 dark:hover:bg-neutral-700 dark:hover:text-gray-200',
        'shrink-0 rounded-t-lg border px-3 py-2 text-xs font-medium whitespace-nowrap',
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
          'ml-1.5 inline-block rounded-full px-2 py-px text-[11px] font-medium',
        ]">
        {{ tab.count }}
      </span>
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
  to: RouteLocationRaw;
}

defineProps({
  tabs: {
    type: Array as PropType<AppTab[]>,
    required: true,
  },
  selected: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: undefined,
  },
});
</script>
