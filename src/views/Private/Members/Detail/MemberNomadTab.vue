<template>
  <SectionRow
    class="max-sm:px-3"
    :description="$t('members.nomad.description')"
    :title="$t('members.nomad.title')">
    <MemberNomadPanel
      v-if="member?.nomadDays?.length"
      :days="member.nomadDays"
      :is-nomad="Boolean(member.isNomad)"
      :show-header="false" />
  </SectionRow>
</template>

<script setup lang="ts">
import MemberNomadPanel from './MemberNomadPanel.vue';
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

const { data: member } = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.profileById(props.memberId),
    queryFn: () => getMember(props.memberId),
  })),
);
</script>
