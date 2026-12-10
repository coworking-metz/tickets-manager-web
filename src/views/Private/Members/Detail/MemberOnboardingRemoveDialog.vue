<template>
  <AppDialogConfirm
    v-model="isVisible"
    :confirming="state.isSubmitting"
    :icon="mdiCalendarRemove"
    :title="$t('members.detail.onboarding.remove')"
    type="critical"
    @confirm="onConfirm">
    <p class="mt-2 text-gray-500 sm:text-sm dark:text-gray-400">
      {{ $t('members.detail.onboarding.onRemove.confirm', { name }) }}
    </p>

    <template #confirm>
      <AppButtonPlain
        class="w-full sm:w-auto sm:text-sm dark:focus:ring-offset-neutral-900/80"
        color="red"
        :loading="state.isSubmitting"
        type="submit">
        {{ $t('action.delete') }}
      </AppButtonPlain>
    </template>
  </AppDialogConfirm>
</template>

<script setup lang="ts">
import { useUpdateMemberOnboarding } from './useUpdateMemberOnboarding';
import AppButtonPlain from '@/components/form/AppButtonPlain.vue';
import AppDialogConfirm from '@/components/layout/AppDialogConfirm.vue';
import { mdiCalendarRemove } from '@mdi/js';
import { useI18n } from 'vue-i18n';

const isVisible = defineModel({
  type: Boolean,
  default: false,
});

const props = defineProps({
  memberId: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
});

const i18n = useI18n();
const { state, updateOnboarding } = useUpdateMemberOnboarding(() => props.memberId);

const onConfirm = () =>
  updateOnboarding(
    { onboardingAt: '' },
    {
      success: i18n.t('members.detail.onboarding.onRemove.success', { name: props.name }),
      fail: i18n.t('members.detail.onboarding.onRemove.fail', { name: props.name }),
      onSuccess: () => {
        isVisible.value = false;
      },
    },
  );
</script>
