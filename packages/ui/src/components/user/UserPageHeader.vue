<template>
	<PageHeader :title="user.username" :summary="summary">
		<template #leading>
			<Avatar
				:src="user.avatar_url"
				:raw-src="user.raw_avatar_url"
				:alt="user.username"
				:size="isModrinthUser ? '64px' : '96px'"
				:tint-by="user.username"
				circle
			/>
		</template>

		<template v-if="$slots.badges || isOfficialAccount" #badges>
			<slot name="badges" />
			<PageHeaderBadgeItem
				v-if="isOfficialAccount"
				:icon="BadgeCheckIcon"
				:icon-props="{ fill: 'var(--color-brand-highlight)' }"
				:tooltip="formatMessage(messages.officialAccount)"
				class="border-brand-highlight bg-brand-highlight !text-brand"
			>
				{{ formatMessage(messages.officialAccount) }}
			</PageHeaderBadgeItem>
		</template>

		<template v-if="$slots.summary" #summary>
			<slot name="summary" />
		</template>

		<template v-if="!isModrinthUser" #metadata>
			<PageHeaderMetadata>
				<PageHeaderMetadataNumberItem
					:icon="BoxIcon"
					:value="projectsCount"
					:label="formatMessage(messages.profileProjectCountLabel, { count: projectsCount })"
				/>
				<PageHeaderMetadataNumberItem
					:icon="DownloadIcon"
					:value="downloads"
					:label="formatMessage(messages.profileDownloadCountLabel, { count: downloads })"
					:tooltip="downloadsTooltip"
				/>
				<PageHeaderMetadataTimeItem
					:icon="CalendarIcon"
					:date="user.created"
					:label="formatMessage(messages.profileJoinedLabel)"
					:tooltip="joinedTooltip"
				/>
			</PageHeaderMetadata>
		</template>

		<template #actions>
			<PageHeaderActions>
				<TeleportOverflowMenu
					type="quiet"
					size="xl"
					:label="formatMessage(commonMessages.moreOptionsButton)"
					:tooltip="formatMessage(commonMessages.moreOptionsButton)"
					:options="moreActions"
				>
					<MoreVerticalIcon />
				</TeleportOverflowMenu>
			</PageHeaderActions>
		</template>
	</PageHeader>
</template>

<script setup lang="ts">
import type { Labrinth } from '@modrinth/api-client'
import {
	BadgeCheckIcon,
	BoxIcon,
	CalendarIcon,
	ClipboardCopyIcon,
	DownloadIcon,
	MoreVerticalIcon,
} from '@modrinth/assets'
import { computed } from 'vue'

import Avatar from '#ui/components/base/Avatar.vue'
import type { ButtonMenuOption } from '#ui/components/base/buttons'
import { TeleportOverflowMenu } from '#ui/components/base/buttons'
import PageHeader from '#ui/components/base/page-header/index.vue'
import PageHeaderMetadata from '#ui/components/base/page-header/metadata/index.vue'
import PageHeaderMetadataNumberItem from '#ui/components/base/page-header/metadata/page-header-metadata-number-item.vue'
import PageHeaderMetadataTimeItem from '#ui/components/base/page-header/metadata/page-header-metadata-time-item.vue'
import PageHeaderActions from '#ui/components/base/page-header/page-header-actions.vue'
import PageHeaderBadgeItem from '#ui/components/base/page-header/page-header-badge-item.vue'
import { defineMessages, useFormatDateTime, useFormatNumber, useVIntl } from '#ui/composables'
import { commonMessages } from '#ui/utils'

const messages = defineMessages({
	officialAccount: {
		id: 'profile.official-account',
		defaultMessage: 'Official Modrinth account',
	},
	profileJoinedLabel: {
		id: 'profile.label.joined',
		defaultMessage: 'Joined',
	},
	profileProjectCountLabel: {
		id: 'profile.label.project-count',
		defaultMessage: '{count, plural, one {project} other {projects}}',
	},
	profileDownloadCountLabel: {
		id: 'profile.label.download-count',
		defaultMessage: '{count, plural, one {download} other {downloads}}',
	},
})

const props = withDefaults(
	defineProps<{
		user: Labrinth.Users.v3.User
		summary?: string | null
		isModrinthUser?: boolean
		isOfficialAccount?: boolean
		projectsCount?: number
		downloads?: number
	}>(),
	{
		summary: null,
		isModrinthUser: false,
		isOfficialAccount: false,
		projectsCount: 0,
		downloads: 0,
	},
)

const emit = defineEmits<{
	copyId: []
	copyPermalink: []
}>()

const { formatMessage } = useVIntl()
const formatNumber = useFormatNumber()
const formatDateTime = useFormatDateTime({
	timeStyle: 'short',
	dateStyle: 'long',
})
const downloadsTooltip = computed(() => formatNumber(props.downloads))
const joinedTooltip = computed(() => formatDateTime(props.user.created))

const moreActions = computed<ButtonMenuOption[]>(() => [
	{
		id: 'copy-id',
		label: formatMessage(commonMessages.copyIdButton),
		icon: ClipboardCopyIcon,
		action: () => emit('copyId'),
	},
	{
		id: 'copy-permalink',
		label: formatMessage(commonMessages.copyPermalinkButton),
		icon: ClipboardCopyIcon,
		action: () => emit('copyPermalink'),
	},
])
</script>
