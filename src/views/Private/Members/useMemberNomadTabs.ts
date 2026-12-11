import { NomadKind, compareByNomadDay, getNomadKind } from './memberNomads';
import { MemberSubTabDefinition, useMemberSubTabs } from './useMemberSubTabs';
import { getParisDay } from '@/helpers/dates';
import { MemberListItem } from '@/services/api/members';
import { Ref, computed } from 'vue';

const NOMAD_TABS: MemberSubTabDefinition<NomadKind>[] = [
  // Soonest first for the ones to expect, most recent first for the history
  { key: 'today', label: 'today', kind: 'today', direction: 1 },
  { key: 'upcoming', label: 'upcoming', kind: 'upcoming', direction: 1 },
  { key: 'past', label: 'past', kind: 'past', direction: -1 },
  { key: 'all', label: 'all', kind: null, direction: -1 },
];

export const DEFAULT_NOMAD_TAB = NOMAD_TABS[0]!.key;

/**
 * Sub-tabs of the "Nomads" tab of the members list (labels under `members.list.nomadTabs`
 * and `members.list.empty.nomads`).
 * @param members everyone matching the search
 * @param selectedKey value of `?nomad=`
 */
export const useMemberNomadTabs = (members: Ref<MemberListItem[]>, selectedKey: Ref<string>) => {
  const today = computed(() => getParisDay());

  const { subTabs, selectedTab, list } = useMemberSubTabs(members, selectedKey, {
    tabs: NOMAD_TABS,
    getKind: (member) => getNomadKind(member, today.value),
    compare: (direction) => compareByNomadDay(direction, today.value),
  });

  // The people to expect (today and to come), not the history
  const expectedCount = computed(() =>
    subTabs.value
      .filter(({ key }) => key === 'today' || key === 'upcoming')
      .reduce((sum, { count }) => sum + count, 0),
  );

  return { nomadTabs: subTabs, selectedNomadTab: selectedTab, nomadList: list, expectedCount };
};
