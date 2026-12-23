<script setup lang="ts">
import { CalendarIcon, UserIcon } from '@modrinth/assets'
import { ButtonLink, defineMessages, useFormatDateTime, UserAvatar, useVIntl } from '@modrinth/ui'
import { computed } from 'vue'

import type { ProjectCreatorMember } from './types'

const props = defineProps<{
	member: ProjectCreatorMember
	profileLink: string
}>()

const { formatMessage } = useVIntl()
const formatDate = useFormatDateTime({ dateStyle: 'medium' })

const joined = computed(() =>
	props.member.user.created ? new Date(props.member.user.created) : null,
)

const messages = defineMessages({
	viewProfile: {
		id: 'project-creators.member-card.view-profile',
		defaultMessage: 'View profile',
	},
	joined: {
		id: 'project-creators.member-card.joined',
		defaultMessage: 'Joined Modrinth {date}',
	},
	cardLabel: {
		id: 'project-creators.member-card.label',
		defaultMessage: "{username}'s profile",
	},
})
</script>

<template>
	<div
		role="dialog"
		:aria-label="formatMessage(messages.cardLabel, { username: member.user.username })"
		class="p-4"
	>
		<div class="flex items-center gap-3">
			<UserAvatar :src="member.user.avatar_url" :alt="member.user.username" size="44px" />
			<div class="flex min-w-0 flex-col">
				<span class="truncate text-lg font-bold leading-tight text-contrast">
					{{ member.user.username }}
				</span>
				<span class="truncate text-secondary">{{ member.role }}</span>
			</div>
		</div>
		<p v-if="member.user.bio" class="m-0 mt-3 whitespace-pre-line break-words text-primary">
			{{ member.user.bio }}
		</p>
		<div
			v-if="joined"
			class="mt-3 flex flex-col gap-1.5 border-0 border-t border-surface-5 pt-3 text-secondary"
		>
			<span class="flex items-center gap-2">
				<CalendarIcon class="size-4 shrink-0" aria-hidden="true" />
				{{ formatMessage(messages.joined, { date: formatDate(joined) }) }}
			</span>
		</div>
		<div class="mt-4 flex items-center gap-2">
			<ButtonLink :to="profileLink" type="colored" color="brand" class="flex-1">
				<UserIcon />
				{{ formatMessage(messages.viewProfile) }}
			</ButtonLink>
		</div>
	</div>
</template>
