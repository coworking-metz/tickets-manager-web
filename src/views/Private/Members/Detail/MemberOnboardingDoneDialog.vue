<template>
  <AppDialogConfirm
    v-model="isVisible"
    :confirming="state.isSubmitting"
    :icon="mdiCheckCircleOutline"
    :title="$t('members.detail.onboarding.done.button')"
    type="success"
    @confirm="onConfirm">
    <p class="mt-2 text-gray-500 sm:text-sm dark:text-gray-400">
      {{ $t('members.detail.onboarding.done.confirm', { name }) }}
    </p>
  </AppDialogConfirm>
</template>

<script setup lang="ts">
import { useUpdateMemberOnboarding } from './useUpdateMemberOnboarding';
import AppDialogConfirm from '@/components/layout/AppDialogConfirm.vue';
import { mdiCheckCircleOutline } from '@mdi/js';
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
    { onboardingDone: true },
    {
      success: i18n.t('members.detail.onboarding.done.success', { name: props.name }),
      fail: i18n.t('members.detail.onboarding.done.fail', { name: props.name }),
      onSuccess: () => {
        isVisible.value = false;
      },
    },
  );
</script>
