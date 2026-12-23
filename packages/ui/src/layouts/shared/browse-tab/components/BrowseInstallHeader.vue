<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import Admonition from '#ui/components/base/Admonition.vue'
import Avatar from '#ui/components/base/Avatar.vue'
import PageHeaderBackButton from '#ui/components/base/page-header/back-button.vue'
import PageHeader from '#ui/components/base/page-header/index.vue'
import PageHeaderMetadata from '#ui/components/base/page-header/metadata/index.vue'
import PageHeaderMetadataItem from '#ui/components/base/page-header/metadata/page-header-metadata-item.vue'
import TagIcon from '#ui/components/base/TagIcon.vue'
import { formatLoaderLabel } from '#ui/utils/loaders'

import type { BrowseSelection, BrowseTarget } from '../types'
import SelectedProjectsLeaveModal from './SelectedProjectsLeaveModal.vue'

const props = defineProps<{
	target: BrowseTarget
	selection?: BrowseSelection | null
	skipLeavePrompt?: boolean
	divider?: boolean
	bottomPadding?: boolean
}>()

const router = useRouter()
const leaveModal = ref<InstanceType<typeof SelectedProjectsLeaveModal>>()

const loaderName = computed(() => formatLoaderLabel(props.target.loader ?? ''))
const loaderLabel = computed(() =>
	[loaderName.value, props.target.gameVersion].filter(Boolean).join(' '),
)

const selectedCount = computed(() => props.selection?.projects.value.length ?? 0)
const installingSelected = computed(() => props.selection?.installing.value ?? false)

async function handleBack() {
	const selection = props.selection
	if (installingSelected.value) return

	if (selection && selectedCount.value > 0) {
		const result = props.skipLeavePrompt ? 'discard' : await leaveModal.value?.prompt()
		if (result === 'install') await selection.installAndBack()
		else if (result === 'discard') await selection.discardAndBack()
		return
	}

	await router.push(props.target.back.to)
}
</script>

<template>
	<SelectedProjectsLeaveModal
		ref="leaveModal"
		:count="selectedCount"
		:installing="installingSelected"
	/>
	<PageHeader
		:title="target.name"
		:divider="divider ?? false"
		:bottom-padding="bottomPadding ?? false"
	>
		<template #leading>
			<PageHeaderBackButton :label="target.back.label" @click="handleBack" />
			<Avatar
				:src="target.iconSrc"
				:alt="target.name"
				size="64px"
				:tint-by="target.tintBy"
				pad-transparent-corners
			/>
		</template>

		<template v-if="$slots.badges" #badges>
			<slot name="badges" />
		</template>

		<template #metadata>
			<PageHeaderMetadata>
				<slot name="metadata">
					<PageHeaderMetadataItem
						v-if="target.loader"
						:icon="TagIcon"
						:icon-props="{ tag: loaderName, enforceType: 'loader' }"
					>
						{{ loaderLabel }}
					</PageHeaderMetadataItem>
				</slot>
				<PageHeaderMetadataItem v-if="target.heading">
					{{ target.heading }}
				</PageHeaderMetadataItem>
			</PageHeaderMetadata>
		</template>
	</PageHeader>
	<Admonition v-if="target.warning" type="warning" class="mb-1 mt-4">
		{{ target.warning }}
	</Admonition>
</template>
