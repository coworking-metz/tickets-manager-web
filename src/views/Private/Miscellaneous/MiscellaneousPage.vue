<template>
  <article class="mx-auto flex w-full max-w-7xl grow flex-col items-stretch gap-6">
    <Head>
      <title>{{ $t('miscellaneous.head.title') }}</title>
    </Head>

    <div
      class="flex max-w-3xl shrink-0 grow flex-col gap-6 pt-12 pb-6 [@media_((min-height:840px)_and_(min-width:1024px))]:pt-40">
      <header class="flex flex-col items-start max-sm:px-3">
        <h1
          class="text-2xl leading-7 font-bold text-gray-900 sm:mx-0 sm:truncate sm:text-3xl sm:tracking-tight dark:text-gray-100">
          {{ $t('miscellaneous.title') }}
        </h1>
        <p class="mt-1 text-base text-slate-500 dark:text-slate-400">
          {{ $t('miscellaneous.description') }}
        </p>
      </header>

      <AppPanel>
        <h3
          class="flex flex-row items-center gap-2 text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
          <AppIcon class="size-5" :icon="mdiBookOpenVariantOutline" />
          {{ $t('miscellaneous.guide.title') }}
        </h3>
        <p class="mt-2 max-w-prose text-sm whitespace-pre-line text-gray-500 dark:text-gray-400">
          {{ $t('miscellaneous.guide.description') }}
        </p>
        <div class="mt-5 flex flex-row flex-wrap items-center gap-3">
          <AppButtonTonal
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://cloud.coworking-metz.fr/apps/files/files/25562?dir=/Shared/Drive/_Accueil&editing=false&openfile=true"
            :icon="mdiOpenInNew"
            referrerpolicy="no-referrer"
            target="_blank">
            {{ $t('miscellaneous.guide.navigate') }}
          </AppButtonTonal>
        </div>
      </AppPanel>

      <AppPanel>
        <h3
          class="flex flex-row items-center gap-2 text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
          <AppIcon class="size-5" :icon="mdiTelevisionGuide" />
          {{ $t('miscellaneous.digitalSignage.title') }}
        </h3>
        <p class="mt-2 max-w-prose text-sm whitespace-pre-line text-gray-500 dark:text-gray-400">
          {{ $t('miscellaneous.digitalSignage.description') }}
        </p>
        <div class="mt-5 flex flex-row flex-wrap items-center gap-3">
          <AppButtonTonal
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://ecrans.coworking-metz.fr"
            :icon="mdiOpenInNew"
            target="_blank">
            {{ $t('miscellaneous.digitalSignage.navigate') }}
          </AppButtonTonal>
          <AppButtonTonal
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://eink.coworking-metz.fr/"
            :icon="mdiOpenInNew"
            target="_blank">
            {{ $t('miscellaneous.digitalSignage.navigateEink') }}
          </AppButtonTonal>
        </div>
      </AppPanel>

      <AppPanel>
        <h3
          class="flex flex-row items-center gap-2 text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
          <AppIcon class="size-5" :icon="mdiCalendarMultiple" />
          {{ $t('miscellaneous.events.title') }}
        </h3>
        <p class="mt-2 max-w-prose text-sm whitespace-pre-line text-gray-500 dark:text-gray-400">
          {{ $t('miscellaneous.events.description') }}
        </p>
        <h4
          class="mt-5 max-w-prose text-base leading-6 font-medium text-gray-900 dark:text-gray-100">
          {{ $t('miscellaneous.events.features.label') }}
        </h4>
        <ul class="mt-2 max-w-prose pl-6">
          <li
            v-for="feature in $tm('miscellaneous.events.features.list')"
            :key="feature"
            class="list-disc text-sm text-gray-500 dark:text-gray-400">
            {{ feature }}
          </li>
        </ul>
        <div class="mt-5 flex flex-row flex-wrap items-center gap-3">
          <AppButtonTonal
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://calendrier.coworking-metz.fr/"
            :icon="mdiOpenInNew"
            target="_blank">
            {{ $t('miscellaneous.events.navigateApp') }}
          </AppButtonTonal>
          <AppButtonOutline
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://cloud.coworking-metz.fr/apps/calendar/"
            :icon="mdiOpenInNew"
            target="_blank">
            {{ $t('miscellaneous.events.navigate') }}
          </AppButtonOutline>
          <AppButtonText
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            href="https://markdownlivepreview.com/"
            :icon="mdiOpenInNew"
            referrerpolicy="no-referrer"
            target="_blank">
            {{ $t('miscellaneous.events.writeMarkdown') }}
          </AppButtonText>
        </div>
      </AppPanel>

      <AppPanel>
        <h3
          class="flex flex-row items-center gap-2 text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
          <AppIcon class="size-5" :icon="mdiLabelOutline" />
          {{ $t('miscellaneous.labelPrinter.title') }}
        </h3>
        <p class="mt-2 max-w-prose text-sm whitespace-pre-line text-gray-500 dark:text-gray-400">
          {{ $t('miscellaneous.labelPrinter.description') }}
        </p>
        <div class="mt-5 flex flex-row flex-wrap items-center gap-3">
          <AppButtonTonal
            class="dark:focus:ring-offset-neutral-800"
            color="indigo"
            :icon="mdiPrinter"
            @click="state.isLabelPrintVisible = true">
            {{ $t('miscellaneous.labelPrinter.open') }}
          </AppButtonTonal>
        </div>
        <LabelPrintDialog v-model="state.isLabelPrintVisible" />
      </AppPanel>
    </div>
  </article>
</template>

<script lang="ts" setup>
import AppIcon from '@/components/AppIcon.vue';
import LabelPrintDialog from '@/components/LabelPrintDialog.vue';
import AppButtonOutline from '@/components/form/AppButtonOutline.vue';
import AppButtonText from '@/components/form/AppButtonText.vue';
import AppButtonTonal from '@/components/form/AppButtonTonal.vue';
import AppPanel from '@/components/layout/AppPanel.vue';
import {
  mdiBookOpenVariantOutline,
  mdiCalendarMultiple,
  mdiLabelOutline,
  mdiOpenInNew,
  mdiPrinter,
  mdiTelevisionGuide,
} from '@mdi/js';
import { Head } from '@unhead/vue/components';
import { reactive } from 'vue';

const state = reactive({
  isLabelPrintVisible: false,
});
</script>
