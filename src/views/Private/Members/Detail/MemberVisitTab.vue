<template>
  <SectionRow
    class="max-sm:px-3"
    :description="$t('members.detail.onboarding.description')"
    :title="$t('members.detail.onboarding.title')">
    <MemberOnboardingPanel v-if="member?.onboardingAt" :member-id="memberId" />
  </SectionRow>
</template>

<script setup lang="ts">
import MemberOnboardingPanel from './MemberOnboardingPanel.vue';
import SectionRow from './SectionRow.vue';
import { getMember } from '@/services/api/members';
import { membersQueryKeys, useAppQuery } from '@/services/query';
import { computed } from 'vue';

const props = defineProps({
  memberId: {
    type: String,
    required: true,
  },
});

// Same query as the panel: nomads and members who ordered keep their visit date editable here too
const { data: member } = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.profileById(props.memberId),
    queryFn: () => getMember(props.memberId),
  })),
);
</script>
