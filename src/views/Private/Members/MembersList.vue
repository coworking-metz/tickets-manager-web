<template>
  <article
    class="mx-auto flex w-full max-w-7xl grow flex-col pt-12 pb-6 [@media_((min-height:840px)_and_(min-width:1024px))]:pt-40">
    <Head>
      <title>{{ $t('members.list.head.title') }}</title>
    </Head>
    <header class="mx-3 flex flex-row sm:mx-0">
      <h1
        class="text-2xl leading-7 font-bold text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight dark:text-gray-100">
        {{ $t('members.list.title') }}
      </h1>
      <ErrorBadge
        v-if="fetchMembersErrorText"
        class="mb-0.5 ml-2 self-end sm:mb-1"
        :description="fetchMembersErrorText"
        :retrying="isFetchingMembers"
        :title="$t('members.onFetchAll.fail')"
        @retry="refetchMembers" />
      <ErrorBadge
        v-else-if="tab === 'voting' && fetchVotingMembersErrorText"
        class="mb-0.5 ml-2 self-end sm:mb-1"
        :description="fetchVotingMembersErrorText"
        :retrying="isFetchingVotingMembers"
        :title="$t('members.list.onFetchVotingMembers.fail')"
        @retry="refetchVotingMembers" />
    </header>

    <section class="mt-6 flex flex-row flex-wrap-reverse place-items-start justify-between gap-3">
      <AppTabs
        :selected="selectedTab?.key ?? ''"
        :tabs="
          ALL_TABS.map(({ key, hash, count, loading }) => ({
            key,
            label: $t(`members.list.tabs.${key}`, { count: count || 0 }),
            count,
            loading,
            to: {
              ...route,
              query: { ...route.query, slice: undefined, onboarding: undefined, nomad: undefined },
              hash: hash ? `#${hash}` : '',
            },
          }))
        "
        variant="underline" />

      <div class="mx-3 w-full max-w-lg min-w-96 shrink grow basis-0 sm:mx-0">
        <label class="sr-only" for="members-search">{{ $t('members.list.search.label') }}</label>
        <AppSearchField
          id="members-search"
          v-model="state.search"
          clearable
          hide-details
          input-class="pr-0"
          :loading="state.isSearching"
          name="members-search"
          :placeholder="$t('members.list.search.placeholder')"
          type="search">
          <template #after>
            <Menu v-if="!hasOwnOrder" as="div" class="relative -ml-px block">
              <MenuButton
                class="relative -ml-px inline-flex h-full items-center rounded-r-md border border-gray-300 bg-gray-50 px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none sm:text-sm dark:border-neutral-600 dark:bg-zinc-800 dark:text-gray-300 dark:hover:bg-zinc-700/50 dark:active:bg-zinc-700/80">
                <AppIcon class="size-5 shrink-0 text-gray-400" :icon="mdiSort" />
                <span class="ml-2 whitespace-nowrap max-sm:hidden">
                  {{
                    $t('members.list.sort.label', {
                      ...(queryState.sort && {
                        suffix: $t(
                          `members.list.sort.value.${queryState.sort}`,
                        ).toLocaleLowerCase(),
                      }),
                    })
                  }}
                </span>
                <AppIcon class="-mr-1.5 ml-2.5 size-5 text-gray-400" :icon="mdiChevronDown" />
              </MenuButton>
              <Transition
                enter-active-class="transition ease-out duration-100"
                enter-from-class="transform opacity-0 scale-95"
                enter-to-class="transform opacity-100 scale-100"
                leave-active-class="transition ease-in duration-75"
                leave-from-class="transform opacity-100 scale-100"
                leave-to-class="transform opacity-0 scale-95">
                <MenuItems
                  class="absolute right-0 z-10 mt-2 -mr-1 w-56 origin-top-right rounded-md bg-white text-gray-700 shadow-lg ring-1 ring-black/5 focus:outline-none dark:border dark:border-neutral-600 dark:bg-neutral-800 dark:text-gray-300">
                  <div class="py-1">
                    <MenuItem
                      v-for="listSorter in ALL_LIST_SORTERS"
                      :key="`members-list-sort-${listSorter.key}`"
                      v-slot="{ active, close }">
                      <button
                        :class="[
                          active &&
                            'bg-gray-100 text-gray-900 dark:bg-neutral-900 dark:text-gray-100',
                          'flex w-full flex-row justify-between gap-3 px-4 py-2 sm:text-sm',
                        ]"
                        @click="
                          () => {
                            queryState.sort = listSorter.key;
                            close();
                          }
                        ">
                        {{ $t(`members.list.sort.value.${listSorter.key}`) }}
                        <AppIcon
                          v-if="listSorter.key === queryState.sort"
                          class="mt-0.5 -mr-1.5 ml-2.5 size-4 shrink-0"
                          :icon="mdiCheck" />
                      </button>
                    </MenuItem>
                  </div>
                </MenuItems>
              </Transition>
            </Menu>
          </template>
        </AppSearchField>
      </div>
    </section>

    <AppTabs
      v-if="subTabsConfig"
      :label="subTabsConfig.label"
      :selected="subTabsConfig.selected"
      :tabs="
        subTabsConfig.tabs.map(({ key, label, count }) => ({
          key,
          label: $t(`${subTabsConfig!.labelsPath}.${label}`),
          count,
          to: {
            ...route,
            query: {
              ...route.query,
              slice: undefined,
              [subTabsConfig!.queryKey]: key === subTabsConfig!.defaultKey ? undefined : key,
            },
          },
        }))
      " />

    <section class="flex flex-col-reverse items-stretch gap-3 md:flex-row">
      <div
        class="relative flex grow flex-col border-t border-gray-200 sm:rounded-t-md dark:border-stone-700">
        <div
          v-if="
            isFetchingMembers || (tab === 'voting' && isFetchingVotingMembers) || state.isSearching
          "
          class="sticky top-[67px] w-full sm:top-[3px]">
          <LoadingProgressBar class="absolute top-[-3px] h-[2px] w-full" />
        </div>

        <!-- eslint-disable-next-line vuejs-accessibility/no-redundant-roles -- Safari/VoiceOver drops the list semantics of unstyled lists (list-style: none) -->
        <ul
          class="grow divide-y divide-gray-200 bg-white shadow sm:rounded-md dark:divide-stone-700 dark:bg-neutral-800"
          role="list">
          <template v-if="isPendingMembers || (tab === 'voting' && isPendingVotingMembers)">
            <li v-for="index in 10" :key="`loading-member-card-${index}`">
              <MembersListCard loading />
            </li>
          </template>
          <EmptyState
            v-else-if="!slicedList.length"
            class="m-auto pt-6 pb-24"
            :description="
              subTabsConfig && !queryState.search
                ? $t(`${subTabsConfig.emptyPath}.${subTabsConfig.selectedLabel}.description`)
                : undefined
            "
            :title="emptyTitle" />
          <template v-else>
            <li v-for="member in slicedList" :key="`member-${member._id}`">
              <RouterLink
                class="block transition-colors hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-neutral-900/50 dark:active:bg-neutral-900"
                :to="{
                  name: ROUTE_NAMES.MEMBERS.DETAIL.INDEX,
                  params: { memberId: member._id },
                }">
                <MembersListCard
                  :member="member"
                  :show-nomad="isNomadsTab"
                  :show-onboarding="isOnboardingsTab" />
              </RouterLink>
            </li>
          </template>
        </ul>

        <div
          v-if="slicedList.length"
          ref="endOfList"
          class="p-6 text-center text-gray-500 dark:text-gray-400">
          {{
            hasMore
              ? $t('members.list.onEndScrollReached.loading')
              : $t('members.list.onEndScrollReached.full')
          }}
        </div>
      </div>

      <aside v-if="selectedTab?.key === 'nonCompliant'" class="flex flex-col">
        <dl class="flex flex-row flex-wrap gap-3 max-sm:px-3 md:sticky md:top-3 md:max-w-48">
          <AppPanel class="min-w-32 shrink grow basis-0">
            <dt class="truncate font-medium text-gray-500 sm:text-sm dark:text-gray-400">
              {{ $t('members.list.nonCompliant.totalDebt.label') }}
            </dt>
            <i18n-t
              class="mt-1 text-gray-800 dark:text-gray-200"
              keypath="members.list.nonCompliant.totalDebt.value"
              :plural="totalDebt"
              scope="global"
              tag="dd">
              <template #count>
                <AnimatedNumber
                  class="block text-3xl font-semibold tracking-tight text-gray-900 dark:text-gray-100"
                  :duration="1"
                  :format="
                    (count: number) =>
                      count
                        ? formatAmount(count, {
                            maximumFractionDigits: 1,
                            style: 'decimal',
                          })
                        : $t('members.list.nonCompliant.totalDebt.none')
                  "
                  :to="totalDebt" />
              </template>
            </i18n-t>
          </AppPanel>
          <AppPanel class="min-w-32 shrink grow basis-0">
            <dt class="truncate font-medium text-gray-500 sm:text-sm dark:text-gray-400">
              {{
                $t('members.list.nonCompliant.missingMemberships.label', {
                  count: missingMembershipsCount,
                })
              }}
            </dt>
            <i18n-t
              class="mt-1 text-gray-800 dark:text-gray-200"
              keypath="members.list.nonCompliant.missingMemberships.value"
              :plural="missingMembershipsCount"
              scope="global"
              tag="dd">
              <template #count>
                <AnimatedNumber
                  class="block text-3xl font-semibold tracking-tight text-gray-900 dark:text-gray-100"
                  :duration="1"
                  :format="
                    (count: number) =>
                      count
                        ? formatAmount(count, {
                            maximumFractionDigits: 0,
                            style: 'decimal',
                          })
                        : $t('members.list.nonCompliant.missingMemberships.none')
                  "
                  :to="missingMembershipsCount" />
              </template>
            </i18n-t>
          </AppPanel>
        </dl>
      </aside>
    </section>
  </article>
</template>

<script setup lang="ts">
import MembersListCard from './MembersListCard.vue';
import { isRegularMember } from './memberOnboardings';
import { DEFAULT_NOMAD_TAB, useMemberNomadTabs } from './useMemberNomadTabs';
import {
  DEFAULT_ONBOARDING_TAB,
  useLegacyProspectsRedirect,
  useMemberOnboardingTabs,
} from './useMemberOnboardingTabs';
import AnimatedNumber from '@/components/AnimatedNumber.vue';
import AppIcon from '@/components/AppIcon.vue';
import AppTabs from '@/components/AppTabs.vue';
import EmptyState from '@/components/EmptyState.vue';
import ErrorBadge from '@/components/ErrorBadge.vue';
import LoadingProgressBar from '@/components/LoadingProgressBar.vue';
import AppSearchField from '@/components/form/AppSearchField.vue';
import AppPanel from '@/components/layout/AppPanel.vue';
import { formatAmount } from '@/helpers/currency';
import { useIncrementalList } from '@/helpers/list';
import { searchIn } from '@/helpers/text';
import { ROUTE_NAMES } from '@/router/names';
import {
  MemberListItem,
  getAllMembers,
  getVotingMembers,
  isMemberBalanceInsufficient,
  isMembershipNonCompliant,
} from '@/services/api/members';
import { membersQueryKeys, useAppQuery } from '@/services/query';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue';
import { mdiCheck, mdiChevronDown, mdiSort } from '@mdi/js';
import { Head } from '@unhead/vue/components';
import { useDebounceFn } from '@vueuse/core';
import dayjs from 'dayjs';
import { computed, nextTick, reactive, ref, toRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { parseAsInteger, parseAsString, useQueryStates } from 'vue-qs';
import { useRoute, useRouter } from 'vue-router';

interface Tab {
  key: string;
  hash: string;
  filter?: (m: MemberListItem) => boolean;
  count?: number;
  loading?: boolean;
}

interface ListSorter {
  key: string;
  sort: (a: MemberListItem, b: MemberListItem) => number;
}

const ALL_LIST_SORTERS = computed<ListSorter[]>(() => [
  {
    key: 'name',
    sort: (a, b) =>
      [a.firstName, a.lastName]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()
        .localeCompare([b.firstName, b.lastName].filter(Boolean).join(' ').toLocaleLowerCase()),
  },
  {
    key: 'created',
    sort: (a, b) => new Date(b.created).getTime() - new Date(a.created).getTime(),
  },
  {
    key: 'lastSeen',
    sort: (a, b) => (!b.lastSeen ? -1 : !a.lastSeen ? 1 : dayjs(b.lastSeen).diff(a.lastSeen)),
  },
  {
    key: 'debt',
    sort: (a, b) => a.balance - b.balance,
  },
]);

const SLICE_STEP = 16;

const props = defineProps<{
  tab: string;
}>();

const state = reactive({
  search: null as string | null,
  isSearching: false as boolean,
});

const queryState = useQueryStates({
  search: parseAsString.withDefault(''),
  sort: parseAsString.withDefault('lastSeen'),
  slice: parseAsInteger.withDefault(SLICE_STEP),
  onboarding: parseAsString.withDefault(DEFAULT_ONBOARDING_TAB),
  nomad: parseAsString.withDefault(DEFAULT_NOMAD_TAB),
});

const route = useRoute();
const router = useRouter();
const i18n = useI18n();

const {
  isSuccess,
  isPending: isPendingMembers,
  isFetching: isFetchingMembers,
  data: members,
  errorText: fetchMembersErrorText,
  refetch: refetchMembers,
} = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.all(),
    queryFn: () => getAllMembers(),
    refetchOnMount: true,
  })),
);

const {
  isPending: isPendingVotingMembers,
  isFetching: isFetchingVotingMembers,
  data: votingMembers,
  errorText: fetchVotingMembersErrorText,
  refetch: refetchVotingMembers,
} = useAppQuery(
  computed(() => ({
    queryKey: membersQueryKeys.allVoting(),
    queryFn: () => getVotingMembers(),
  })),
);

// Everyone matching the search, people with an onboarding and no order included (their tab needs them)
const searchedList = computed(() => {
  return (members.value || [])
    .filter((member) =>
      searchIn(
        queryState.search,
        [member.firstName, member.lastName].filter(Boolean).join(' '),
        [member.lastName, member.firstName].filter(Boolean).join(' '),
        member.email,
        member.badgeId,
        member.attending && i18n.t('members.detail.profile.attending'),
        member.location && i18n.t(`members.detail.profile.location.${member.location}`),
        dayjs().isSame(member.lastSeen, 'day')
          ? dayjs(member.lastSeen).fromNow()
          : dayjs(member.lastSeen).calendar(dayjs()),
        isMemberBalanceInsufficient(member) &&
          i18n.t('members.detail.orders.tickets.debt', {
            count: Math.abs(member.balance),
          }),
        isMembershipNonCompliant(member) &&
          (member.lastMembership
            ? i18n.t('members.detail.membership.last', { year: member.lastMembership })
            : i18n.t('members.detail.membership.none')),
      ),
    )
    .sort(ALL_LIST_SORTERS.value.find((s) => s.key === queryState.sort)?.sort);
});

// Regular members only: people who never ordered would skew the counts and the totals
const filteredList = computed(() => searchedList.value.filter(isRegularMember));

// A nomad only belongs to the nomads tab, even if a visit was booked at some point
const onboardingCandidates = computed(() => searchedList.value.filter(({ isNomad }) => !isNomad));
const { onboardingTabs, selectedOnboardingTab, onboardingList, upcomingCount } =
  useMemberOnboardingTabs(onboardingCandidates, toRef(queryState, 'onboarding'));

// Nomads are people too: the tab lists everyone who bought a nomad ticket, mixed profiles included
const { nomadTabs, selectedNomadTab, nomadList, expectedCount } = useMemberNomadTabs(
  searchedList,
  toRef(queryState, 'nomad'),
);

const ALL_TABS = computed<Tab[]>(() => [
  {
    key: 'all',
    hash: '',
    count: filteredList.value.length,
  },
  {
    key: 'nonCompliant',
    hash: 'non-compliant',
    filter: (member: MemberListItem) =>
      isMemberBalanceInsufficient(member) || isMembershipNonCompliant(member),
    count: filteredList.value.filter(
      (member) => isMemberBalanceInsufficient(member) || isMembershipNonCompliant(member),
    ).length,
  },
  {
    key: 'voting',
    hash: 'voting',
    filter: (member: MemberListItem) =>
      votingMembers.value?.some(({ email }) => member.email === email) || false,
    loading: isPendingVotingMembers.value,
    count: isPendingVotingMembers.value
      ? undefined
      : filteredList.value.filter(
          (member) => votingMembers.value?.some(({ email }) => member.email === email) || false,
        ).length,
  },
  {
    key: 'onboardings',
    hash: 'onboarding',
    count: upcomingCount.value,
  },
  {
    key: 'nomads',
    hash: 'nomads',
    count: expectedCount.value,
  },
]);

const selectedTab = computed(() => ALL_TABS.value.find((t) => t.hash === props.tab));

// The onboardings and nomads tabs have their own order: they ignore the user's sort choice
const isOnboardingsTab = computed(() => selectedTab.value?.key === 'onboardings');
const isNomadsTab = computed(() => selectedTab.value?.key === 'nomads');
const hasOwnOrder = computed(() => isOnboardingsTab.value || isNomadsTab.value);

// What the tabs with sub-tabs have in common, for the sub-tabs row and the empty states
const subTabsConfig = computed(() => {
  if (isOnboardingsTab.value) {
    return {
      label: i18n.t('members.list.tabs.onboardings', 2),
      labelsPath: 'members.list.onboardingTabs',
      emptyPath: 'members.list.empty.onboardings',
      queryKey: 'onboarding',
      defaultKey: DEFAULT_ONBOARDING_TAB,
      tabs: onboardingTabs.value,
      selected: selectedOnboardingTab.value.key,
      selectedLabel: selectedOnboardingTab.value.label,
    };
  }
  if (isNomadsTab.value) {
    return {
      label: i18n.t('members.list.tabs.nomads', 2),
      labelsPath: 'members.list.nomadTabs',
      emptyPath: 'members.list.empty.nomads',
      queryKey: 'nomad',
      defaultKey: DEFAULT_NOMAD_TAB,
      tabs: nomadTabs.value,
      selected: selectedNomadTab.value.key,
      selectedLabel: selectedNomadTab.value.label,
    };
  }
  return null;
});

const tabFilteredList = computed(() => {
  if (isOnboardingsTab.value) {
    return onboardingList.value;
  }
  if (isNomadsTab.value) {
    return nomadList.value;
  }
  return filteredList.value.filter(selectedTab.value?.filter ?? (() => true));
});

const emptyTitle = computed(() =>
  subTabsConfig.value
    ? i18n.t(
        queryState.search
          ? `${subTabsConfig.value.emptyPath}.search`
          : `${subTabsConfig.value.emptyPath}.${subTabsConfig.value.selectedLabel}.title`,
      )
    : i18n.t('members.list.empty.title'),
);

useLegacyProspectsRedirect(toRef(props, 'tab'));

const totalDebt = computed(() =>
  filteredList.value.reduce(
    (acc, member) => acc + (member.balance < 0 ? Math.abs(member.balance) : 0),
    0,
  ),
);

const missingMembershipsCount = computed(() =>
  filteredList.value.reduce((acc, member) => acc + Number(isMembershipNonCompliant(member)), 0),
);

const debounceSearch = useDebounceFn((search: string) => {
  queryState.search = search;
  state.isSearching = false;
}, 300);

watch(
  () => state.search,
  (search) => {
    if (search) {
      state.isSearching = true;
      debounceSearch(search);
    } else {
      queryState.search = '';
      state.isSearching = false;
    }
  },
);

watch(
  () => queryState.search,
  (search) => {
    state.search = search;
  },
  { immediate: true },
);

const endOfList = ref<HTMLElement>();
// The number of rendered items is kept in the route query to restore the scroll position
const { slicedList, hasMore } = useIncrementalList(tabFilteredList, endOfList, {
  step: SLICE_STEP,
  count: toRef(queryState, 'slice'),
});

watch(
  () => isSuccess.value,
  (success) => {
    if (success) {
      const top = (router.options.history.state.scroll as { top: number; left: number } | null)
        ?.top;
      if (top && queryState.slice) {
        nextTick(() => {
          scrollTo({ top, behavior: 'smooth' });
        });
      }
    }
  },
);
</script>
