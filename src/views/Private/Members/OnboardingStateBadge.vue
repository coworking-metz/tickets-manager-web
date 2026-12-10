<template>
  <span
    v-if="onboarding"
    :class="[
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
      CLASSES[onboarding.state],
    ]"
    :title="title">
    <AppIcon v-if="onboarding.state === 'done'" class="size-4" :icon="mdiCheckCircleOutline" />
    {{ label }}
    <span v-if="title" class="sr-only">{{ title }}</span>
  </span>
</template>

<script setup lang="ts">
import { getOnboardingState } from './memberOnboardings';
import AppIcon from '@/components/AppIcon.vue';
import { mdiCheckCircleOutline } from '@mdi/js';
import { PropType, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { MemberListItem } from '@/services/api/members';

const CLASSES = {
  done: 'border border-green-300 bg-green-100 text-green-800 dark:border-green-800 dark:bg-green-900/40 dark:text-green-300',
  upcoming: 'bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/20 ring-inset dark:text-sky-400',
  notDone:
    'bg-neutral-500/10 text-neutral-500 ring-1 ring-neutral-500/20 ring-inset dark:text-neutral-400',
};

const props = defineProps({
  member: {
    type: Object as PropType<
      Pick<MemberListItem, 'onboardingAt' | 'onboardingDone' | 'hasPurchases'>
    >,
    required: true,
  },
});

const i18n = useI18n();

const onboarding = computed(() => getOnboardingState(props.member));

const label = computed(() =>
  onboarding.value?.state === 'upcoming'
    ? i18n.t('members.list.onboardingTabs.upcoming')
    : i18n.t(`members.list.onboardingState.${onboarding.value?.state}`),
);

// Only a done onboarding has an origin worth explaining
const title = computed(() =>
  onboarding.value?.origin
    ? i18n.t(`members.list.onboardingState.origin.${onboarding.value.origin}`)
    : undefined,
);
</script>
