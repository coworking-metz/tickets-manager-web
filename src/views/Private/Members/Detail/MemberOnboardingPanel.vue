<template>
  <AppPanel body-class="!pb-1" tag="form" @submit.prevent="onSubmit">
    <h3 class="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
      {{ $t('members.detail.onboarding.title') }}
    </h3>
    <p class="mt-2 max-w-xl text-sm whitespace-pre-line text-gray-500 dark:text-gray-400">
      {{ $t('members.detail.onboarding.description') }}
    </p>
    <p
      v-if="statusLabel"
      class="mt-2 max-w-xl text-sm font-medium text-gray-700 dark:text-gray-300">
      {{ statusLabel }}
    </p>

    <AppTextField
      id="onboarding-at"
      v-model="state.onboardingAt"
      class="mt-5 max-w-xs"
      :errors="vuelidate.onboardingAt.$errors.map(({ $message }) => $message as string)"
      :label="$t('members.detail.onboarding.label')"
      :loading="isFetchingMember"
      name="onboarding-at"
      :prepend-icon="mdiCalendarClock"
      required
      type="datetime-local" />

    <template #footer>
      <div class="flex w-full flex-wrap items-center gap-3">
        <AppButtonPlain
          class="dark:focus:ring-offset-neutral-800"
          color="indigo"
          :disabled="!isChanged"
          :icon="mdiCheckAll"
          :loading="updateState.isSubmitting"
          type="submit">
          {{ $t('members.detail.onboarding.save') }}
        </AppButtonPlain>
        <AppButtonText
          class="dark:focus:ring-offset-neutral-800"
          color="gray"
          :icon="mdiCalendarRemove"
          type="button"
          @click="state.isRemoveDialogVisible = true">
          {{ $t('members.detail.onboarding.remove') }}
        </AppButtonText>
        <AppButtonTonal
          v-if="member?.onboardingDone"
          :aria-label="$t('members.detail.onboarding.done.undo.title')"
          class="group sm:ml-auto dark:focus:ring-offset-neutral-800"
          color="green"
          :icon="mdiCheckCircleOutline"
          :title="$t('members.detail.onboarding.done.undo.title')"
          type="button"
          @click="state.isUndoDoneDialogVisible = true">
          {{ $t('members.detail.onboarding.done.label') }}
          <AppIcon
            class="size-4 self-center opacity-60 group-hover:opacity-100 group-focus-visible:opacity-100"
            :icon="mdiUndo" />
        </AppButtonTonal>
        <AppButtonPlain
          v-else
          class="sm:ml-auto dark:focus:ring-offset-neutral-800"
          color="amber"
          :icon="mdiCheckCircleOutline"
          type="button"
          @click="state.isDoneDialogVisible = true">
          {{ $t('members.detail.onboarding.done.button') }}
        </AppButtonPlain>
      </div>
    </template>
  </AppPanel>

  <MemberOnboardingDoneDialog
    v-model="state.isDoneDialogVisible"
    :member-id="memberId"
    :name="memberName" />
  <MemberOnboardingUndoDoneDialog
    v-model="state.isUndoDoneDialogVisible"
    :member-id="memberId"
    :name="memberName" />
  <MemberOnboardingRemoveDialog
    v-model="state.isRemoveDialogVisible"
    :member-id="memberId"
    :name="memberName" />
</template>

<script setup lang="ts">
import MemberOnboardingDoneDialog from './MemberOnboardingDoneDialog.vue';
import MemberOnboardingRemoveDialog from './MemberOnboardingRemoveDialog.vue';
import MemberOnboardingUndoDoneDialog from './MemberOnboardingUndoDoneDialog.vue';
import { useUpdateMemberOnboarding } from './useUpdateMemberOnboarding';
import { getOnboardingKind } from '../memberOnboardings';
import AppIcon from '@/components/AppIcon.vue';
import AppButtonPlain from '@/components/form/AppButtonPlain.vue';
import AppButtonText from '@/components/form/AppButtonText.vue';
import AppButtonTonal from '@/components/form/AppButtonTonal.vue';
import AppTextField from '@/components/form/AppTextField.vue';
import AppPanel from '@/components/layout/AppPanel.vue';
import { DATE_FORMAT, PARIS_TIMEZONE, formatInParis } from '@/helpers/dates';
import { scrollToFirstError } from '@/helpers/errors';
import { withAppI18nMessage } from '@/i18n';
import { getMember } from '@/services/api/members';
import { membersQueryKeys, useAppQuery } from '@/services/query';
import {
  mdiCalendarClock,
  mdiCalendarRemove,
  mdiCheckAll,
  mdiCheckCircleOutline,
  mdiUndo,
} from '@mdi/js';
import useVuelidate from '@vuelidate/core';
import { required } from '@vuelidate/validators';
import dayjs from 'dayjs';
import { compact } from 'lodash';
import { computed, nextTick, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
  memberId: {
    type: String,
    required: true,
  },
});

const i18n = useI18n();
const { state: updateState, updateOnboarding } = useUpdateMemberOnboarding(() => props.memberId);
const state = reactive({
  onboardingAt: '' as string,
  isDoneDialogVisible: false as boolean,
  isUndoDoneDialogVisible: false as boolean,
  isRemoveDialogVisible: false as boolean,
});

const rules = computed(() => ({
  onboardingAt: { required: withAppI18nMessage(required) },
}));

const vuelidate = useVuelidate(rules, state, { $scope: 'member-onboarding' });

const { isFetching: isFetchingMember, data: member } = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.profileById(props.memberId),
    queryFn: () => getMember(props.memberId),
  })),
);

// The API gives an ISO 8601 instant, a datetime-local input wants "YYYY-MM-DDTHH:mm" in Paris time.
const INPUT_FORMAT = `${DATE_FORMAT}THH:mm`;
const toInputValue = (onboardingAt?: string | null): string =>
  onboardingAt ? formatInParis(onboardingAt, INPUT_FORMAT) : '';

const isChanged = computed(() => state.onboardingAt !== toInputValue(member.value?.onboardingAt));

const memberName = computed(() =>
  compact([member.value?.firstName, member.value?.lastName]).join(' '),
);

// Visitor (onboarding today or later) or prospect (onboarding over): both mean nothing was purchased
const statusLabel = computed(() => {
  if (!member.value) {
    return null;
  }
  const kind = getOnboardingKind(member.value);
  if (kind === 'upcoming' && !member.value.hasPurchases) {
    return i18n.t('members.detail.onboarding.status.upcoming');
  }
  return kind === 'notConverted' ? i18n.t('members.detail.onboarding.status.prospect') : null;
});

const onSubmit = async () => {
  if (!isChanged.value) {
    return;
  }
  const isValid = await vuelidate.value.$validate();
  if (!isValid) {
    nextTick(scrollToFirstError);
    return;
  }
  vuelidate.value.$reset();

  updateOnboarding(
    { onboardingAt: dayjs.tz(state.onboardingAt, PARIS_TIMEZONE).toISOString() },
    {
      success: i18n.t('members.detail.onboarding.onUpdate.success', { name: memberName.value }),
      fail: i18n.t('members.detail.onboarding.onUpdate.fail', { name: memberName.value }),
    },
  );
};

watch(
  member,
  (fetchedMember) => {
    if (fetchedMember) {
      state.onboardingAt = toInputValue(fetchedMember.onboardingAt);
    }
  },
  { immediate: true },
);
</script>
