<template>
	<div class="flex w-full flex-col gap-1">
		<span class="font-semibold text-contrast">{{ formatMessage(messages.title) }}</span>
		<p class="m-0 text-primary">{{ formatMessage(messages.description) }}</p>
	</div>
</template>

<script setup lang="ts">
import { defineMessages, useVIntl } from '../../composables/i18n'

const { formatMessage } = useVIntl()

const messages = defineMessages({
	title: {
		id: 'unknown-file-sandbox-notice.title',
		defaultMessage: 'Limit mod access with a sandbox',
	},
	description: {
		id: 'unknown-file-sandbox-notice.description',
		defaultMessage:
			'The sandbox isolates Minecraft, limiting mods to your system files, .minecraft, and anything we allow or you allow below. Some mods may not work if the sandbox blocks access they need.',
	},
})
</script>
