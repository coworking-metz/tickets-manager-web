import { OnboardingKind, compareByOnboardingDate, getOnboardingKind } from './memberOnboardings';
import { getParisDay } from '@/helpers/dates';
import { MemberListItem } from '@/services/api/members';
import { Ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

interface OnboardingTabDefinition {
  // Value kept in the URL (`?onboarding=`)
  key: string;
  // i18n key under `members.list.onboardingTabs` (and `members.list.empty.onboardings`)
  label: string;
  kind: OnboardingKind | null;
  // Next onboarding first for the upcoming ones, most recent first for the others
  direction: 1 | -1;
}

const ONBOARDING_TABS: OnboardingTabDefinition[] = [
  { key: 'upcoming', label: 'upcoming', kind: 'upcoming', direction: 1 },
  { key: 'converted', label: 'converted', kind: 'converted', direction: -1 },
  { key: 'not-converted', label: 'notConverted', kind: 'notConverted', direction: -1 },
  { key: 'all', label: 'all', kind: null, direction: -1 },
];

export const DEFAULT_ONBOARDING_TAB = ONBOARDING_TABS[0]!.key;

/**
 * Sub-tabs of the "Onboardings" tab of the members list: definition, counts and the sorted list of the
 * selected one.
 * @param members everyone matching the search, people who never ordered included
 * @param selectedKey value of `?onboarding=`
 */
export const useMemberOnboardingTabs = (
  members: Ref<MemberListItem[]>,
  selectedKey: Ref<string>,
) => {
  const today = computed(() => getParisDay());

  // Computed once per list change, not once per member and per tab
  const onboardingKinds = computed(
    () =>
      new Map(
        members.value.map(
          (member) => [member._id, getOnboardingKind(member, today.value)] as const,
        ),
      ),
  );
  const matches = (member: MemberListItem, { kind }: OnboardingTabDefinition) => {
    const memberKind = onboardingKinds.value.get(member._id) ?? null;
    return kind ? memberKind === kind : memberKind !== null;
  };

  // An unknown value (hand-edited URL) falls back to the default sub-tab
  const selectedOnboardingTab = computed(
    () => ONBOARDING_TABS.find(({ key }) => key === selectedKey.value) ?? ONBOARDING_TABS[0]!,
  );

  const onboardingTabs = computed(() =>
    ONBOARDING_TABS.map((tab) => ({
      ...tab,
      count: members.value.filter((member) => matches(member, tab)).length,
    })),
  );

  const onboardingList = computed(() =>
    members.value
      .filter((member) => matches(member, selectedOnboardingTab.value))
      .sort(compareByOnboardingDate(selectedOnboardingTab.value.direction)),
  );

  // The people to expect, not the whole history
  const upcomingCount = computed(
    () => onboardingTabs.value.find(({ key }) => key === DEFAULT_ONBOARDING_TAB)?.count,
  );

  return { onboardingTabs, selectedOnboardingTab, onboardingList, upcomingCount };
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
