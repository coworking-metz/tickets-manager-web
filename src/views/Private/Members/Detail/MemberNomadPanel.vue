<template>
  <AppPanel>
    <template v-if="showHeader">
      <h3 class="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
        {{ $t('members.nomad.title') }}
      </h3>
      <p class="mt-2 max-w-xl text-sm text-gray-500 dark:text-gray-400">
        {{ $t('members.nomad.description') }}
      </p>
    </template>
    <p
      v-if="!isNomad"
      :class="[
        showHeader && 'mt-2',
        'max-w-xl text-sm font-medium text-gray-700 dark:text-gray-300',
      ]">
      {{ $t('members.nomad.status.mixed') }}
    </p>
    <NomadDays class="mt-4" :days="days" />
  </AppPanel>
</template>

<script setup lang="ts">
import NomadDays from '../NomadDays.vue';
import AppPanel from '@/components/layout/AppPanel.vue';
import type { NomadDay } from '@/services/api/members';

withDefaults(
  defineProps<{
    days: NomadDay[];
    // Bought nomad tickets and nothing else
    isNomad: boolean;
    // Title and description: the "Nomad" tab already shows them in its section header
    showHeader?: boolean;
  }>(),
  { showHeader: true },
);
</script>
