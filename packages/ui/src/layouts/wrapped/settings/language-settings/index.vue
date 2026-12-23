<template>
	<div>
		<h2 class="m-0 text-xl font-semibold text-contrast">
			{{ formatMessage(commonSettingsMessages.language) }}
		</h2>

		<Admonition type="warning" class="mb-4 mt-2 shadow-none">
			{{ formatMessage(languageSelectorMessages.languageWarning, { platform }) }}
		</Admonition>

		<LanguageSettingsSelector
			:current-locale="locale"
			:locales="LOCALES"
			:on-locale-change="onLocaleChange"
			:coverage-by-locale="languageCoverage.app"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Admonition } from '#ui/components/base'
import { LOCALES, useVIntl } from '#ui/composables'
import { injectI18n } from '#ui/providers'
import { commonSettingsMessages, languageSelectorMessages } from '#ui/utils'

import { languageCoverage } from './language-settings-coverage.generated'
import LanguageSettingsSelector from './language-settings-selector.vue'

const props = defineProps<{
	persistLocale?: (locale: string) => void | Promise<void>
}>()

const { formatMessage } = useVIntl()
const { locale, setLocale } = injectI18n()
const platform = computed(() => formatMessage(languageSelectorMessages.platformApp))

async function onLocaleChange(newLocale: string): Promise<void> {
	await setLocale(newLocale, { persist: true })
	await props.persistLocale?.(newLocale)
}
</script>
