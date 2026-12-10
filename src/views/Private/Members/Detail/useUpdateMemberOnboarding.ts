import { handleSilentError } from '@/helpers/errors';
import { Member, updateMember } from '@/services/api/members';
import { membersQueryKeys } from '@/services/query';
import { useNotificationsStore } from '@/store/notifications';
import { useQueryClient } from '@tanstack/vue-query';
import { MaybeRefOrGetter, reactive, toValue } from 'vue';

interface UpdateOnboardingOptions {
  // Already translated notification messages
  success: string;
  fail: string;
  onSuccess?: () => void;
}

/**
 * Changes the onboarding of a member (date, done or not) with its notifications and cache invalidation,
 * shared by the panel and the confirmation dialogs.
 */
export const useUpdateMemberOnboarding = (memberId: MaybeRefOrGetter<string>) => {
  const notificationsStore = useNotificationsStore();
  const queryClient = useQueryClient();
  const state = reactive({
    isSubmitting: false as boolean,
  });

  const updateOnboarding = (
    changes: Pick<Partial<Member>, 'onboardingAt' | 'onboardingDone'>,
    { success, fail, onSuccess }: UpdateOnboardingOptions,
  ) => {
    state.isSubmitting = true;
    return updateMember(toValue(memberId), changes)
      .then(() => {
        notificationsStore.addSuccessNotification(success);
        onSuccess?.();
        // The onboarding decides the tab and the counters of the members list. The stats don't depend on
        // it (they only read tickets, subscriptions and attendance).
        queryClient.invalidateQueries({ queryKey: membersQueryKeys.all() });
      })
      .catch(handleSilentError)
      .catch((error) => {
        notificationsStore.addErrorNotification(error, fail);
        return Promise.reject(error);
      })
      .finally(() => {
        state.isSubmitting = false;
      });
  };

  return { state, updateOnboarding };
};
