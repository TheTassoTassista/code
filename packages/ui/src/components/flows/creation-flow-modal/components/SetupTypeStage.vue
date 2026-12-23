<template>
	<div class="flex flex-col gap-4" :aria-busy="ctx.navigating.value">
		<span class="font-semibold text-contrast">
			{{ formatMessage(messages.knownProjectPrompt) }}
		</span>
		<Combobox
			ref="projectSearchCombobox"
			v-model="ctx.projectSearchProjectId.value"
			v-tooltip="ctx.finishDisabled.value ? ctx.finishDisabledTooltip.value : undefined"
			:options="ctx.projectSearchOptions.value"
			searchable
			show-search-icon
			:show-chevron="false"
			:disabled="ctx.finishDisabled.value || ctx.navigating.value"
			:search-placeholder="formatMessage(messages.searchProjectPlaceholder)"
			:no-options-message="
				searchLoading
					? formatMessage(commonMessages.loadingLabel)
					: formatMessage(commonMessages.noResultsFoundLabel)
			"
			:disable-search-filter="true"
			@search-input="handleSearch"
		>
			<template #option-suffix="{ item }">
				<div
					class="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-secondary opacity-0 transition-opacity group-hover/option:opacity-100 group-data-[focused=true]/option:opacity-100"
				>
					<span>
						{{
							formatMessage(
								isModpackOption(item.value)
									? messages.installModpack
									: messages.createInstance,
							)
						}}
					</span>
					<DownloadIcon v-if="isModpackOption(item.value)" class="size-5 shrink-0" />
					<RightArrowIcon v-else class="size-5 shrink-0" />
				</div>
			</template>
		</Combobox>

		<div class="flex items-center gap-3">
			<div class="h-[1px] w-full flex-1 bg-surface-5" />
			<span class="text-sm text-secondary">{{ formatMessage(commonMessages.orLabel) }}</span>
			<div class="h-[1px] w-full flex-1 bg-surface-5" />
		</div>

		<span class="font-semibold text-contrast">
			{{ formatMessage(messages.instanceTypeTitle) }}
		</span>

		<div class="flex flex-col gap-3">
			<BigOptionButton
				:disabled="ctx.navigating.value"
				:icon="BoxesIcon"
				:title="formatMessage(messages.customSetupTitle)"
				:description="formatMessage(messages.customSetupDescription)"
				@click="setSetupType('custom')"
			/>
			<BigOptionButton
				:disabled="ctx.navigating.value"
				:icon="CompassIcon"
				:title="formatMessage(messages.modpackBaseTitle)"
				:description="formatMessage(messages.modpackBaseDescription)"
				@click="browseModpacks"
			/>
			<BigOptionButton
				:disabled="ctx.navigating.value"
				:icon="UploadIcon"
				:title="formatMessage(messages.uploadModpackTitle)"
				:description="formatMessage(messages.uploadModpackDescription)"
				@click="triggerFileInput"
			/>
			<BigOptionButton
				:disabled="ctx.navigating.value"
				:icon="BoxImportIcon"
				:title="formatMessage(messages.importInstanceTitle)"
				:description="formatMessage(messages.importInstanceDescription)"
				@click="ctx.setImportMode()"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import {
	BoxesIcon,
	BoxImportIcon,
	CompassIcon,
	DownloadIcon,
	RightArrowIcon,
	UploadIcon,
} from '@modrinth/assets'
import { commonMessages, defineMessages, useVIntl } from '@modrinth/ui'
import { h, markRaw, onMounted, ref, watch } from 'vue'

import { useDebugLogger } from '#ui/composables/debug-logger'

import { injectFilePicker } from '../../../../providers'
import BigOptionButton from '../../../base/BigOptionButton.vue'
import Combobox from '../../../base/Combobox.vue'
import { injectCreationFlowContext } from '../creation-flow-context'

const debug = useDebugLogger('SetupTypeStage')
const ctx = injectCreationFlowContext()
const filePicker = injectFilePicker()
const { setSetupType: _setSetupType } = ctx
const { formatMessage } = useVIntl()

const searchLoading = ref(false)
const projectSearchCombobox = ref<{ $el: HTMLElement }>()

const messages = defineMessages({
	knownProjectPrompt: {
		id: 'creation-flow.modal.project.known-project.prompt',
		defaultMessage: 'Already know what you want to play?',
	},
	searchProjectPlaceholder: {
		id: 'creation-flow.modal.project.search.placeholder',
		defaultMessage: 'Search mods, modpacks, and more...',
	},
	installModpack: {
		id: 'creation-flow.modal.project.search.install-modpack',
		defaultMessage: 'Install modpack',
	},
	createInstance: {
		id: 'creation-flow.modal.project.search.create-instance',
		defaultMessage: 'Create instance',
	},
	instanceTypeTitle: {
		id: 'creation-flow.modal.setup-type.title.instance',
		defaultMessage: 'Choose instance type',
	},
	customSetupTitle: {
		id: 'creation-flow.modal.setup-type.option.custom-setup.title',
		defaultMessage: 'Custom setup',
	},
	customSetupDescription: {
		id: 'creation-flow.modal.setup-type.option.custom-setup.description',
		defaultMessage: 'Start from scratch by picking a loader and game version.',
	},
	modpackBaseTitle: {
		id: 'creation-flow.modal.setup-type.option.modpack-base.title',
		defaultMessage: 'Start from a mod or modpack',
	},
	modpackBaseDescription: {
		id: 'creation-flow.modal.setup-type.option.modpack-base.description',
		defaultMessage: 'Choose a project and we’ll use its latest version.',
	},
	uploadModpackTitle: {
		id: 'creation-flow.modal.setup-type.option.upload-modpack.title',
		defaultMessage: 'Upload a modpack',
	},
	uploadModpackDescription: {
		id: 'creation-flow.modal.setup-type.option.upload-modpack.description',
		defaultMessage: 'Install a modpack from an .mrpack file on your device.',
	},
	importInstanceTitle: {
		id: 'creation-flow.modal.setup-type.option.import-instance.title',
		defaultMessage: 'Import instance',
	},
	importInstanceDescription: {
		id: 'creation-flow.modal.setup-type.option.import-instance.description',
		defaultMessage: 'Import an instance from Prism, CurseForge, or similar.',
	},
})

function isModpackOption(projectId: string) {
	return ctx.projectSearchHits.value[projectId]?.projectType === 'modpack'
}

function setSetupType(type: 'custom') {
	debug('selected:', type)
	_setSetupType(type)
}

function selectModpack() {
	debug('selected: modpack')
	_setSetupType('modpack')
}

function browseModpacks() {
	if (ctx.finishDisabled.value) return

	selectModpack()
	ctx.browseModpacks()
}

async function triggerFileInput() {
	if (ctx.finishDisabled.value) return

	const picked = await filePicker.pickModpackFile({ readFile: false })
	if (!picked) return

	selectModpack()
	ctx.modpackFile.value = picked.file ?? null
	ctx.modpackFilePath.value = picked.path ?? null
	ctx.finish()
}

async function search(query: string) {
	try {
		if (!query.trim()) {
			ctx.projectSearchOptions.value = []
			return
		}
		const results = await ctx.searchProjects(query.trim(), 10)

		ctx.projectSearchHits.value = {}
		for (const hit of results.hits) {
			ctx.projectSearchHits.value[hit.project_id] = {
				title: hit.title,
				iconUrl: hit.icon_url,
				latestVersion: hit.latest_version,
				projectType: hit.project_type ?? 'modpack',
			}
		}

		ctx.projectSearchOptions.value = results.hits.map((hit) => ({
			label: hit.title,
			value: hit.project_id,
			icon: markRaw({
				setup: () => () =>
					h('img', {
						src: hit.icon_url,
						alt: hit.title,
						class: 'h-5 w-5 rounded',
					}),
			}),
		}))
	} catch (error) {
		debug('project search failed:', error)
		ctx.projectSearchOptions.value = []
	} finally {
		searchLoading.value = false
	}
}

async function handleSearch(query: string) {
	searchLoading.value = true
	await search(query)
}

onMounted(() => {
	ctx.projectSearchProjectId.value = undefined
	search('')
	setTimeout(() => {
		projectSearchCombobox.value?.$el.querySelector('input')?.focus()
	}, 150)
})

watch(
	() => ctx.projectSearchProjectId.value,
	(projectId) => {
		if (!projectId) return
		void ctx.selectProject(projectId, ctx.projectSearchHits.value[projectId]?.projectType ?? 'mod')
	},
)
</script>
