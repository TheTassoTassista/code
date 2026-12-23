<script setup lang="ts">
import type { Component } from 'vue'

import { Tooltip } from '#ui/components/floating'
import { type MessageDescriptor, useVIntl } from '#ui/composables/i18n.ts'

const { formatMessage } = useVIntl()

defineProps<{
	icon: Component
	name: MessageDescriptor
	about: MessageDescriptor[]
	values?: Record<string, unknown>
}>()
</script>
<template>
	<Tooltip class="flex">
		<span class="flex rounded-2xl" tabindex="0">
			<component :is="icon" class="size-full p-0.5" />
		</span>
		<template #popper>
			<div class="flex flex-col max-w-[22rem] leading-tight gap-0.5">
				<span class="text-contrast mb-1">{{ formatMessage(name, values) }}</span>
				<span v-for="message in about" :key="message.id" class="text-primary">
					{{ formatMessage(message, values) }}
				</span>
			</div>
		</template>
	</Tooltip>
</template>
