import { MemberListItem } from '@/services/api/members';
import { Ref, computed } from 'vue';

export interface MemberSubTabDefinition<Kind extends string> {
  // Value kept in the URL
  key: string;
  // i18n key under the sub-tabs of the list (and its empty states)
  label: string;
  // Members of this kind, or everyone with a kind when `null`
  kind: Kind | null;
  // Sort order of the list of this sub-tab
  direction: 1 | -1;
}

/**
 * Sub-tabs of a tab of the members list: counts and sorted list of the selected sub-tab.
 * Shared by the tabs that classify members in kinds (onboardings, nomads).
 * @param members everyone matching the search
 * @param selectedKey value of the sub-tab in the URL
 * @param options.tabs definition of the sub-tabs, the first one is the default
 * @param options.getKind kind of a member, `null` when the tab does not concern them
 * @param options.compare comparator for a sort direction
 */
export const useMemberSubTabs = <Kind extends string>(
  members: Ref<MemberListItem[]>,
  selectedKey: Ref<string>,
  options: {
    tabs: MemberSubTabDefinition<Kind>[];
    getKind: (member: MemberListItem) => Kind | null;
    compare: (direction: 1 | -1) => (a: MemberListItem, b: MemberListItem) => number;
  },
) => {
  const { tabs, getKind, compare } = options;

  // Computed once per list change, not once per member and per tab
  const kinds = computed(
    () => new Map(members.value.map((member) => [member._id, getKind(member)] as const)),
  );
  const matches = (member: MemberListItem, { kind }: MemberSubTabDefinition<Kind>) => {
    const memberKind = kinds.value.get(member._id) ?? null;
    return kind ? memberKind === kind : memberKind !== null;
  };

  // An unknown value (hand-edited URL) falls back to the default sub-tab
  const selectedTab = computed(() => tabs.find(({ key }) => key === selectedKey.value) ?? tabs[0]!);

  const subTabs = computed(() =>
    tabs.map((tab) => ({
      ...tab,
      count: members.value.filter((member) => matches(member, tab)).length,
    })),
  );

  const list = computed(() =>
    members.value
      .filter((member) => matches(member, selectedTab.value))
      .sort(compare(selectedTab.value.direction)),
  );

  return { subTabs, selectedTab, list };
};
