<script setup lang="ts">
import { ExternalIcon, GlobeIcon } from '@modrinth/assets'
import {
	BrowseInstallHeader,
	BrowsePageLayout,
	BrowseSidebar,
	ContextMenu,
	defineMessages,
	LegacyBrowseSidebar,
	useVIntl,
} from '@modrinth/ui'

import { useAppSettings } from '@/composables/use-app-settings.ts'
import InstanceMetadataItems from '@/features/instances/InstanceMetadataItems.vue'

import StickyBrowseHeader from '../StickyBrowseHeader.vue'
import { useAppBrowseManager, useBrowseTags } from '../use-app-browse-manager'
import { useAppBrowseTargets } from '../use-app-browse-targets'

const messages = defineMessages({
	projectActionsLabel: {
		id: 'app.browse.project-actions.label',
		defaultMessage: 'Project actions',
	},
})

const { formatMessage } = useVIntl()
const appSettings = useAppSettings()

const browseTags = useBrowseTags()
const targets = useAppBrowseTargets()
const { active } = targets
const { instance, target } = targets.instanceTarget

await Promise.all([browseTags.ready(), targets.instanceTarget.ready()])

const { contextMenuRef } = useAppBrowseManager({ tags: browseTags.tags, targets })
</script>

<template>
	<div class="flex flex-col gap-2 p-6">
		<StickyBrowseHeader v-if="target" class="mb-2">
			<BrowseInstallHeader
				:target="target"
				:skip-leave-prompt="appSettings.skipNonEssentialWarnings"
			>
				<template v-if="instance" #metadata>
					<InstanceMetadataItems
						:instance="instance"
						:show-instance-play-time="appSettings.showPlayTime"
					/>
				</template>
			</BrowseInstallHeader>
		</StickyBrowseHeader>
		<BrowsePageLayout dense sidebar-to="#sidebar-teleport-target">
			<template v-if="active" #sidebar>
				<BrowseSidebar
					v-if="appSettings.getFeatureFlag('filter_sidebar_redesign')"
					:locked-by="target?.name"
				/>
				<LegacyBrowseSidebar v-else layout="app" />
			</template>
			<template #after>
				<ContextMenu ref="contextMenuRef" :label="formatMessage(messages.projectActionsLabel)">
					<template #open_link="{ option }">
						<GlobeIcon /> {{ option.label }} <ExternalIcon />
					</template>
				</ContextMenu>
			</template>
		</BrowsePageLayout>
	</div>
</template>
