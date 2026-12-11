import { OnboardingKind, compareByOnboardingDate, getOnboardingKind } from './memberOnboardings';
import { MemberSubTabDefinition, useMemberSubTabs } from './useMemberSubTabs';
import { getParisDay } from '@/helpers/dates';
import { MemberListItem } from '@/services/api/members';
import { Ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const ONBOARDING_TABS: MemberSubTabDefinition<OnboardingKind>[] = [
  // Next onboarding first for the upcoming ones, most recent first for the others
  { key: 'upcoming', label: 'upcoming', kind: 'upcoming', direction: 1 },
  { key: 'converted', label: 'converted', kind: 'converted', direction: -1 },
  { key: 'not-converted', label: 'notConverted', kind: 'notConverted', direction: -1 },
  { key: 'all', label: 'all', kind: null, direction: -1 },
];

export const DEFAULT_ONBOARDING_TAB = ONBOARDING_TABS[0]!.key;

/**
 * Sub-tabs of the "Onboardings" tab of the members list (labels under `members.list.onboardingTabs`
 * and `members.list.empty.onboardings`).
 * @param members everyone matching the search, people who never ordered included
 * @param selectedKey value of `?onboarding=`
 */
export const useMemberOnboardingTabs = (
  members: Ref<MemberListItem[]>,
  selectedKey: Ref<string>,
) => {
  const today = computed(() => getParisDay());

  const { subTabs, selectedTab, list } = useMemberSubTabs(members, selectedKey, {
    tabs: ONBOARDING_TABS,
    getKind: (member) => getOnboardingKind(member, today.value),
    compare: compareByOnboardingDate,
  });

  // The people to expect, not the whole history
  const upcomingCount = computed(
    () => subTabs.value.find(({ key }) => key === DEFAULT_ONBOARDING_TAB)?.count,
  );

  return {
    onboardingTabs: subTabs,
    selectedOnboardingTab: selectedTab,
    onboardingList: list,
    upcomingCount,
  };
};

/** Former link to the "Prospects" tab: those are now the onboardings that did not convert. */
export const useLegacyProspectsRedirect = (tab: Ref<string>) => {
  const route = useRoute();
  const router = useRouter();

  watch(
    tab,
    (value) => {
      if (value === 'prospects') {
        router.replace({
          name: route.name,
          query: { ...route.query, onboarding: 'not-converted' },
          hash: '#onboarding',
        });
      }
    },
    { immediate: true },
  );
};
