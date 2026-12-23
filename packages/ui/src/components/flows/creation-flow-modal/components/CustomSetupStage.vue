<template>
	<div class="space-y-6">
		<div
			v-if="ctx.projectInstall.value"
			class="flex items-center gap-2.5 rounded-[20px] bg-surface-2 p-3"
		>
			<div class="shrink-0">
				<div class="size-14 shrink-0 overflow-hidden rounded-2xl border border-surface-5">
					<Avatar
						v-if="ctx.projectInstall.value.iconUrl"
						:src="ctx.projectInstall.value.iconUrl"
						:alt="ctx.projectInstall.value.title"
						size="100%"
						class="!rounded-2xl"
						no-shadow
					/>
				</div>
			</div>
			<div class="flex min-w-0 flex-col gap-1">
				<span class="truncate font-semibold text-contrast">
					{{ ctx.projectInstall.value.title }}
				</span>
				<div
					v-if="
						ctx.projectInstall.value.owner ||
						ctx.projectInstall.value.contentType ||
						ctx.projectInstall.value.versionNumber
					"
					class="flex min-w-0 items-center gap-1.5 text-sm text-secondary"
				>
					<div
						v-if="ctx.projectInstall.value.owner"
						class="flex min-w-0 items-center gap-1.5 text-inherit"
					>
						<Avatar
							:src="ctx.projectInstall.value.owner.iconUrl"
							:alt="ctx.projectInstall.value.owner.name"
							size="1.25rem"
							:circle="ctx.projectInstall.value.owner.circle"
							no-shadow
						/>
						<span class="truncate font-medium">{{ ctx.projectInstall.value.owner.name }}</span>
					</div>
					<template v-if="ctx.projectInstall.value.contentType">
						<BulletDivider v-if="ctx.projectInstall.value.owner" class="!mx-0 shrink-0" />
						<span class="shrink-0 whitespace-nowrap">
							{{
								formatMessage(getProjectTypeTitleMessage(ctx.projectInstall.value.contentType), {
									count: 1,
								})
							}}
						</span>
					</template>
					<template v-if="ctx.projectInstall.value.versionNumber">
						<BulletDivider
							v-if="ctx.projectInstall.value.owner || ctx.projectInstall.value.contentType"
							class="!mx-0 shrink-0"
						/>
						<span class="truncate">{{ ctx.projectInstall.value.versionNumber }}</span>
					</template>
				</div>
			</div>
		</div>

		<!-- Instance-specific: Icon upload -->
		<InstanceIconPicker
			:src="ctx.instanceIconUrl.value"
			:randomizing="randomizing"
			@upload="triggerIconInput"
			@remove="removeIcon"
			@randomize="randomizeIcon"
			@customize="ctx.customizeInstanceIcon?.()"
		/>

		<!-- Instance-specific: Name field -->
		<div class="flex flex-col gap-2">
			<span class="font-semibold text-contrast">{{ formatMessage(messages.nameLabel) }}</span>
			<Input
				v-model="ctx.instanceName.value"
				:placeholder="ctx.autoInstanceName.value || formatMessage(messages.instanceNamePlaceholder)"
			/>
		</div>

		<!-- Loader chips -->
		<div v-if="!hideLoaderChips" class="flex flex-col gap-2">
			<span class="font-semibold text-contrast">{{ formatMessage(messages.loaderLabel) }}</span>
			<span
				v-if="lockedLoader"
				v-tooltip="
					formatMessage(messages.contentLoaderLocked, {
						projectType: formatProjectTypeSentence(
							formatMessage,
							ctx.projectInstall.value?.contentType,
						),
						loader: formatLoaderLabel(lockedLoader),
					})
				"
				class="inline-flex h-9 w-fit cursor-default items-center gap-1.5 rounded-xl border border-brand bg-brand-highlight px-[13px] text-sm font-medium text-brand"
			>
				<LockIcon class="size-4 shrink-0" aria-hidden="true" />
				{{ formatLoaderLabel(lockedLoader) }}
			</span>
			<SegmentedControl
				v-else
				v-model="selectedLoader"
				:items="effectiveLoaders"
				:format-label="formatLoaderLabel"
			/>
		</div>

		<!-- Game version -->
		<div class="flex flex-col gap-2">
			<span class="font-semibold text-contrast">{{
				formatMessage(commonMessages.gameVersionLabel)
			}}</span>
			<Combobox
				v-model="selectedGameVersion"
				class="max-w-72"
				:options="gameVersionOptions"
				:no-options-message="
					gameVersionsLoading
						? formatMessage(commonMessages.loadingLabel)
						: formatMessage(commonMessages.noVersionsAvailableLabel)
				"
				searchable
				sync-with-selection
				:placeholder="formatMessage(messages.selectGameVersion)"
				:search-placeholder="formatMessage(commonMessages.searchGameVersionPlaceholder)"
			>
				<template v-if="ctx.showSnapshotToggle" #dropdown-footer>
					<ComboboxSnapshotToggle v-model="ctx.showSnapshots.value" />
				</template>
			</Combobox>
		</div>

		<!-- Loader version -->
		<template v-if="!hideLoaderVersion">
			<Collapsible :collapsed="!selectedLoader || !selectedGameVersion" overflow-visible>
				<div class="flex flex-col gap-2">
					<span class="font-semibold text-contrast">{{
						formatMessage(messages.loaderVersionLabel)
					}}</span>
					<SegmentedControl
						v-model="loaderVersionType"
						:items="loaderVersionTypeItems"
						:disabled-items="loaderVersionTypeDisabledItems"
						:disabled-tooltip="'No such versions available'"
						:format-label="formatLoaderVersionTypeLabel"
					/>
					<div v-if="loaderVersionType === 'other'">
						<Combobox
							v-model="selectedLoaderVersion"
							class="max-w-72"
							:options="loaderVersionOptions"
							:no-options-message="
								loaderVersionsLoading
									? formatMessage(commonMessages.loadingLabel)
									: formatMessage(commonMessages.noVersionsAvailableLabel)
							"
							searchable
							sync-with-selection
							:placeholder="formatMessage(messages.selectLoaderVersion)"
							:search-placeholder="formatMessage(messages.searchLoaderVersion)"
						/>
					</div>
				</div>
			</Collapsible>
		</template>
	</div>
</template>

<script setup lang="ts">
import { LockIcon } from '@modrinth/assets'
import { commonMessages, defineMessages, useVIntl } from '@modrinth/ui'
import { computed, onMounted, ref, watch } from 'vue'

import { useDebugLogger } from '#ui/composables/debug-logger'
import { formatProjectTypeSentence, getProjectTypeTitleMessage } from '#ui/utils/common-messages'
import { formatLoaderLabel } from '#ui/utils/loaders'

import { injectFilePicker, injectTags } from '../../../../providers'
import Avatar from '../../../base/Avatar.vue'
import BulletDivider from '../../../base/BulletDivider.vue'
import Collapsible from '../../../base/Collapsible.vue'
import Combobox, { type ComboboxOption } from '../../../base/Combobox.vue'
import ComboboxSnapshotToggle from '../../../base/ComboboxSnapshotToggle.vue'
import Input from '../../../base/inputs/Input.vue'
import InstanceIconPicker from '../../../base/InstanceIconPicker.vue'
import SegmentedControl from '../../../base/tabs/SegmentedControl.vue'
import type { LoaderVersionEntry, LoaderVersionType } from '../creation-flow-context'
import { injectCreationFlowContext } from '../creation-flow-context'

const debug = useDebugLogger('CustomSetupStage')
const ctx = injectCreationFlowContext()
const { formatMessage } = useVIntl()
const {
	selectedLoader,
	selectedGameVersion,
	loaderVersionType,
	selectedLoaderVersion,
	hideLoaderChips,
	hideLoaderVersion,
} = ctx

const messages = defineMessages({
	nameLabel: {
		id: 'creation-flow.modal.custom-setup.name.label',
		defaultMessage: 'Name',
	},
	instanceNamePlaceholder: {
		id: 'creation-flow.modal.custom-setup.name.placeholder',
		defaultMessage: 'Enter instance name',
	},
	loaderLabel: {
		id: 'creation-flow.modal.custom-setup.loader.label',
		defaultMessage: 'Loader',
	},
	contentLoaderLocked: {
		id: 'creation-flow.modal.custom-setup.content-loader.locked',
		defaultMessage: 'This {projectType} is only available for {loader}',
	},
	selectGameVersion: {
		id: 'creation-flow.modal.custom-setup.game-version.placeholder',
		defaultMessage: 'Select game version',
	},
	loaderVersionLabel: {
		id: 'creation-flow.modal.custom-setup.loader-version.label',
		defaultMessage: 'Loader version',
	},
	selectLoaderVersion: {
		id: 'creation-flow.modal.custom-setup.loader-version.placeholder',
		defaultMessage: 'Select loader version',
	},
	searchLoaderVersion: {
		id: 'creation-flow.modal.custom-setup.loader-version.search-placeholder',
		defaultMessage: 'Search loader version...',
	},
	stableLoaderVersionType: {
		id: 'creation-flow.modal.custom-setup.loader-version-type.stable',
		defaultMessage: 'Stable',
	},
	latestLoaderVersionType: {
		id: 'creation-flow.modal.custom-setup.loader-version-type.latest',
		defaultMessage: 'Latest',
	},
	otherLoaderVersionType: {
		id: 'creation-flow.modal.custom-setup.loader-version-type.other',
		defaultMessage: 'Other',
	},
})

function formatLoaderVersionTypeLabel(type: LoaderVersionType): string {
	switch (type) {
		case 'stable':
			return formatMessage(messages.stableLoaderVersionType)
		case 'latest':
			return formatMessage(messages.latestLoaderVersionType)
		case 'other':
			return formatMessage(messages.otherLoaderVersionType)
	}
}

const effectiveLoaders = computed(() => {
	if (ctx.projectInstall.value) {
		return ctx.projectInstall.value.compatibleLoaders
	}
	return ['vanilla', ...ctx.availableLoaders.filter((l) => l !== 'vanilla')]
})

const lockedLoader = computed(() =>
	ctx.projectInstall.value?.compatibleLoaders.length === 1
		? ctx.projectInstall.value.compatibleLoaders[0]
		: null,
)

onMounted(() => {
	void randomizeIcon()
	if (!selectedLoader.value) selectedLoader.value = 'fabric'
})

const tags = injectTags()

const loaderVersionTypeItems: LoaderVersionType[] = ['stable', 'latest', 'other']

const loaderVersionTypeDisabledItems = computed<LoaderVersionType[]>(() => {
	const noStableVersions = !loaderVersionsData.value.some((v: LoaderVersionEntry) => v.stable)
	return noStableVersions ? ['stable'] : []
})

// Icon upload handling
const filePicker = injectFilePicker()

async function triggerIconInput() {
	const picked = await filePicker.pickImage()
	if (picked) {
		ctx.instanceIcon.value = picked.file
		ctx.instanceIconUrl.value = picked.previewUrl
		ctx.instanceIconPath.value = picked.path ?? null
	}
}

function removeIcon() {
	ctx.instanceIcon.value = null
	ctx.instanceIconUrl.value = null
	ctx.instanceIconPath.value = null
}

const randomizing = ref(false)

async function randomizeIcon() {
	if (!ctx.randomizeInstanceIcon || randomizing.value) return

	randomizing.value = true
	try {
		const generated = await ctx.randomizeInstanceIcon()
		if (!generated) return
		ctx.instanceIcon.value = null
		ctx.instanceIconUrl.value = generated.previewUrl
		ctx.instanceIconPath.value = generated.path
	} finally {
		randomizing.value = false
	}
}

const loaderVersionsLoading = ref(false)
const loaderVersionsData = ref<LoaderVersionEntry[]>([])

function toApiLoaderName(loader: string): string {
	return loader === 'neoforge' ? 'neo' : loader
}

const gameVersionsLoading = computed(() => {
	if (ctx.projectInstall.value) return false
	const loader = selectedLoader.value
	if (!loader || loader === 'vanilla') return false
	return ctx.loaderVersionsCache.value[toApiLoaderName(loader)] === undefined
})

// Game versions from tags provider, filtered by loader support
const gameVersionOptions = computed<ComboboxOption<string>[]>(() => {
	if (ctx.projectInstall.value) {
		const versions =
			ctx.showSnapshots.value || ctx.projectInstall.value.releaseGameVersions.size === 0
				? ctx.projectInstall.value.gameVersions
				: ctx.projectInstall.value.gameVersions.filter((version) =>
						ctx.projectInstall.value!.releaseGameVersions.has(version),
					)
		return versions.map((version) => ({ value: version, label: version }))
	}

	const versions = ctx.showSnapshots.value
		? tags.gameVersions.value
		: tags.gameVersions.value.filter((v) => v.version_type === 'release')

	// For loaders with per-version data, only show game versions that have builds
	if (selectedLoader.value && selectedLoader.value !== 'vanilla') {
		const apiLoader = toApiLoaderName(selectedLoader.value)
		const manifest = ctx.loaderVersionsCache.value[apiLoader]
		if (!manifest) return []

		const hasPlaceholder = manifest.gameVersions.some((x) => x.id === '${modrinth.gameVersion}')
		const supportedVersions = new Set(
			manifest.gameVersions
				.filter(
					(x) =>
						x.id !== '${modrinth.gameVersion}' &&
						(hasPlaceholder || x.loaders.length > 0 || !!x.versionGroup),
				)
				.map((x) => x.id),
		)
		return versions
			.filter((v) => supportedVersions.has(v.version))
			.map((v) => ({ value: v.version, label: v.version }))
	}

	return versions.map((v) => ({ value: v.version, label: v.version }))
})

// Auto-select latest game version when options change and current selection is missing or invalid
watch(
	gameVersionOptions,
	(options) => {
		if (options.length === 0) {
			selectedGameVersion.value = null
			return
		}
		if (!selectedGameVersion.value || !options.some((o) => o.value === selectedGameVersion.value)) {
			selectedGameVersion.value = options[0].value
		}
	},
	{ immediate: true },
)

async function fetchLoaderManifest(loader: string) {
	const apiLoader = toApiLoaderName(loader)
	debug(
		'fetchLoaderManifest:',
		loader,
		'apiLoader:',
		apiLoader,
		'cached:',
		!!ctx.loaderVersionsCache.value[apiLoader],
	)
	await ctx.fetchLoaderMetadata(loader)
}

async function fetchLoaderMetadata(loader?: string | null) {
	await ctx.fetchLoaderMetadata(loader)
}

function getLoaderVersionsForGameVersion(
	loader: string,
	gameVersion: string,
): LoaderVersionEntry[] {
	const apiLoader = toApiLoaderName(loader)
	const manifest = ctx.loaderVersionsCache.value[apiLoader]
	debug('getLoaderVersionsForGameVersion:', {
		loader,
		apiLoader,
		gameVersion,
		hasManifest: !!manifest,
		manifestLength: manifest?.gameVersions.length,
	})
	if (!manifest) return []

	// Some loaders (e.g. Fabric) list all versions under a placeholder entry
	const placeholder = manifest.gameVersions.find((x) => x.id === '${modrinth.gameVersion}')
	if (placeholder) {
		if (!manifest.gameVersions.some((x) => x.id === gameVersion)) return []
		debug(
			'getLoaderVersionsForGameVersion: using placeholder, loaders:',
			placeholder.loaders.length,
		)
		return placeholder.loaders
	}

	const entry = manifest.gameVersions.find((x) => x.id === gameVersion)
	if (entry?.versionGroup) {
		const loaders =
			manifest.versionGroups?.find((group) => group.id === entry.versionGroup)?.loaders ?? []
		debug(
			'getLoaderVersionsForGameVersion: version group for',
			gameVersion,
			':',
			entry.versionGroup,
			loaders.length + ' loaders',
		)
		return loaders
	}

	debug(
		'getLoaderVersionsForGameVersion: entry for',
		gameVersion,
		':',
		entry ? entry.loaders.length + ' loaders' : 'NOT FOUND',
	)
	return entry?.loaders ?? []
}

// Fetch version data when loader changes so game versions can be filtered
watch(
	() => selectedLoader.value,
	async (loader) => {
		if (ctx.projectInstall.value) return
		await fetchLoaderMetadata(loader)
	},
	{ immediate: true },
)

// Watch loader + game version to resolve loader versions
let loaderVersionWatchId = 0
watch(
	[() => selectedLoader.value, () => selectedGameVersion.value],
	async ([loader, gameVersion]) => {
		const watchId = ++loaderVersionWatchId
		debug('watch [loader, gameVersion] fired:', { loader, gameVersion, watchId })
		loaderVersionsData.value = []
		selectedLoaderVersion.value = null

		if (ctx.projectInstall.value) return
		if (!loader || !gameVersion || loader === 'vanilla') return

		loaderVersionsLoading.value = true

		await fetchLoaderManifest(loader)
		if (watchId !== loaderVersionWatchId) {
			debug('watch [loader, gameVersion]: stale execution, skipping', {
				watchId,
				current: loaderVersionWatchId,
			})
			return
		}
		loaderVersionsData.value = getLoaderVersionsForGameVersion(loader, gameVersion)
		debug(
			'watch [loader, gameVersion]: loaderVersionsData set, count:',
			loaderVersionsData.value.length,
		)
		loaderVersionsLoading.value = false

		// Auto-select based on loaderVersionType
		autoSelectLoaderVersion()
	},
	{ immediate: true },
)

watch(
	() => loaderVersionType.value,
	() => autoSelectLoaderVersion(),
)

function autoSelectLoaderVersion() {
	debug(
		'autoSelectLoaderVersion: type:',
		loaderVersionType.value,
		'dataCount:',
		loaderVersionsData.value.length,
		'stableCount:',
		loaderVersionsData.value.filter((v) => v.stable).length,
		'first:',
		loaderVersionsData.value[0]?.id,
	)
	if (
		loaderVersionType.value === 'stable' &&
		loaderVersionTypeDisabledItems.value.includes('stable')
	) {
		debug("'stable' loader version type is disabled, switching to 'latest'...")
		loaderVersionType.value = 'latest'
	}
	if (loaderVersionType.value === 'stable') {
		const stable = loaderVersionsData.value.find((v) => v.stable)
		selectedLoaderVersion.value = stable?.id ?? loaderVersionsData.value[0]?.id ?? null
	} else if (loaderVersionType.value === 'latest') {
		selectedLoaderVersion.value = loaderVersionsData.value[0]?.id ?? null
	} else if (loaderVersionType.value === 'other' && !selectedLoaderVersion.value) {
		selectedLoaderVersion.value = loaderVersionsData.value[0]?.id ?? null
	}
	debug('autoSelectLoaderVersion: result:', selectedLoaderVersion.value)
}

const loaderVersionOptions = computed<ComboboxOption<string>[]>(() => {
	return loaderVersionsData.value.map((v) => ({
		value: v.id,
		label: v.stable ? `${v.id} (stable)` : v.id,
	}))
})
</script>
