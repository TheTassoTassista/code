<template>
	<div class="flex flex-col gap-3">
		<span v-if="backup.available.value" class="text-primary">
			{{ formatMessage(messages.warningBody) }}
		</span>

		<div v-if="backup.available.value" class="flex items-center gap-2">
			<!-- Button / Loading state -->
			<Button
				v-if="!backup.backupComplete.value && !backup.backupFailed.value"
				:disabled="backup.isBackingUp.value"
				@click="backup.startBackup"
			>
				<SpinnerIcon v-if="backup.isBackingUp.value" class="size-5 animate-spin" />
				<PlusIcon v-else class="size-5" />
				{{ formatMessage(backup.isBackingUp.value ? messages.backingUp : messages.createBackup) }}
			</Button>

			<!-- Success -->
			<div
				v-else-if="backup.backupComplete.value"
				class="flex items-center gap-1.5 text-sm font-medium text-green"
			>
				<CheckCircleIcon class="size-5" />
				{{ formatMessage(messages.backupComplete) }}
			</div>

			<!-- Failed -->
			<div v-else-if="backup.backupFailed.value" class="text-sm text-red">
				{{ formatMessage(messages.backupFailed) }}
			</div>
		</div>
		<span v-if="!props.hideShiftClickHint" class="text-secondary">
			{{ props.shiftClickHintOverride ?? formatMessage(messages.shiftClickHint) }}
		</span>
	</div>
</template>

<script setup lang="ts">
import { CheckCircleIcon, PlusIcon, SpinnerIcon } from '@modrinth/assets'
import { watch } from 'vue'

import { Button } from '#ui/components/base/buttons'
import { defineMessages, useVIntl } from '#ui/composables/i18n'

import { useInlineBackup } from '../../composables/use-inline-backup'

const props = defineProps<{
	hideShiftClickHint?: boolean
	shiftClickHintOverride?: string
}>()

const emit = defineEmits<{
	(e: 'update:buttonsDisabled', value: boolean): void
}>()

const { formatMessage } = useVIntl()

const backup = useInlineBackup()

watch(
	() => backup.isBackingUp.value,
	(backing) => {
		emit('update:buttonsDisabled', backing)
	},
)

defineExpose({
	isBackingUp: backup.isBackingUp,
})

const messages = defineMessages({
	warningBody: {
		id: 'content.inline-backup.warning-body',
		defaultMessage:
			'We recommend creating a backup before proceeding so you can restore your instance if anything breaks.',
	},
	createBackup: {
		id: 'content.inline-backup.create-backup',
		defaultMessage: 'Create backup',
	},
	backingUp: {
		id: 'content.inline-backup.backing-up',
		defaultMessage: 'Creating backup...',
	},
	backupComplete: {
		id: 'content.inline-backup.backup-complete',
		defaultMessage: 'Backup created successfully',
	},
	backupFailed: {
		id: 'content.inline-backup.backup-failed',
		defaultMessage: 'Backup creation failed. You can still proceed.',
	},
	shiftClickHint: {
		id: 'content.inline-backup.shift-click-hint',
		defaultMessage: 'Hold Shift while clicking to skip confirmation.',
	},
})
</script>
