<template>
  <AppDialogConfirm
    v-model="isVisible"
    :confirming="state.isSubmitting"
    :icon="mdiUndo"
    :title="$t('members.detail.onboarding.done.undo.title')"
    type="warning"
    @confirm="onConfirm">
    <p class="mt-2 text-gray-500 sm:text-sm dark:text-gray-400">
      {{ $t('members.detail.onboarding.done.undo.confirm', { name }) }}
    </p>
  </AppDialogConfirm>
</template>

<script setup lang="ts">
import { useUpdateMemberOnboarding } from './useUpdateMemberOnboarding';
import AppDialogConfirm from '@/components/layout/AppDialogConfirm.vue';
import { mdiUndo } from '@mdi/js';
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
    { onboardingDone: false },
    {
      success: i18n.t('members.detail.onboarding.done.undo.success', { name: props.name }),
      fail: i18n.t('members.detail.onboarding.done.undo.fail', { name: props.name }),
      onSuccess: () => {
        isVisible.value = false;
      },
    },
  );
</script>
