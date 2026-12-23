<template>
	<NewModal
		ref="modal"
		:header="formatMessage(accountChoiceMessages.useOfflineNickname)"
		max-width="460px"
		:initial-focus="nicknameInput"
	>
		<div class="flex flex-col gap-4">
			<p class="m-0 text-primary">{{ formatMessage(messages.description) }}</p>
			<div class="flex flex-col gap-2">
				<label for="offline-nickname" class="font-semibold text-contrast">
					{{ formatMessage(messages.nickname) }}
				</label>
				<Input
					id="offline-nickname"
					v-model="nickname"
					autocomplete="off"
					autocapitalize="off"
					:spellcheck="false"
					:maxlength="16"
					:error="showError"
					aria-describedby="offline-nickname-rules"
					@keydown.enter="create"
				/>
				<span
					id="offline-nickname-rules"
					class="text-sm"
					:class="showError ? 'text-red' : 'text-secondary'"
					aria-live="polite"
				>
					{{ formatMessage(messages.rules) }}
				</span>
			</div>
		</div>

		<template #actions>
			<div class="flex justify-end gap-2">
				<Button type="outlined" :disabled="creating" @click="modal?.hide()">
					<XIcon />
					{{ formatMessage(commonMessages.cancelButton) }}
				</Button>
				<Button type="colored" color="brand" :disabled="creating || !isValid" @click="create">
					<SpinnerIcon v-if="creating" class="animate-spin" />
					<CheckIcon v-else />
					{{ formatMessage(messages.confirm) }}
				</Button>
			</div>
		</template>
	</NewModal>
</template>

<script setup lang="ts">
import { CheckIcon, SpinnerIcon, XIcon } from '@modrinth/assets'
import {
	Button,
	commonMessages,
	defineMessages,
	injectNotificationManager,
	Input,
	NewModal,
	useVIntl,
} from '@modrinth/ui'
import { computed, ref } from 'vue'

import { create_offline_account } from '@/helpers/auth'

import { accountChoiceMessages } from './messages'

const emit = defineEmits<{
	created: []
}>()

const { formatMessage } = useVIntl()
const { handleError } = injectNotificationManager()

const modal = ref<InstanceType<typeof NewModal>>()
const nickname = ref('')
const creating = ref(false)
const attempted = ref(false)

const isValid = computed(() => /^[A-Za-z0-9_]{3,16}$/.test(nickname.value))
const nicknameInput = () => document.getElementById('offline-nickname')
const showError = computed(
	() => /[^A-Za-z0-9_]/.test(nickname.value) || (attempted.value && !isValid.value),
)

function show() {
	nickname.value = ''
	attempted.value = false
	modal.value?.show()
}

async function create() {
	attempted.value = true
	if (!isValid.value || creating.value) return

	creating.value = true
	try {
		await create_offline_account(nickname.value)
		emit('created')
		modal.value?.hide()
	} catch (error) {
		handleError(error as Error)
	} finally {
		creating.value = false
	}
}

defineExpose({ show })

const messages = defineMessages({
	description: {
		id: 'minecraft-account.offline.description',
		defaultMessage:
			'Play in singleplayer, on your local network and on servers that do not check accounts. Other servers will refuse this nickname.',
	},
	nickname: {
		id: 'minecraft-account.offline.nickname',
		defaultMessage: 'Nickname',
	},
	rules: {
		id: 'minecraft-account.offline.rules',
		defaultMessage: '3 to 16 characters: letters, numbers and underscores.',
	},
	confirm: {
		id: 'minecraft-account.offline.confirm',
		defaultMessage: 'Use this nickname',
	},
})
</script>
