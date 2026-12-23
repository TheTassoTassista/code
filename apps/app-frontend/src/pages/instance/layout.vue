<template>
	<div v-if="instance" :class="{ 'flex min-h-full flex-col': isFillRender }">
		<div class="p-6 pb-4" @contextmenu.prevent.stop="(event) => handleRightClick(event)">
			<ExportModal ref="exportModal" :instance="instance" />
			<ConfirmDeleteInstanceModal
				ref="deleteConfirmModal"
				:instances="selectedInstanceToDelete ? [selectedInstanceToDelete] : []"
				@delete="deleteSelectedInstance"
			/>
			<UpdateToPlayModal ref="updateToPlayModal" :instance="instance" />
			<InstancePageHeader
				:instance="instance"
				:icon-src="icon"
				:is-server-instance="isServerInstance"
				:show-instance-play-time="showInstancePlayTime"
				:time-played="timePlayed"
				:playing="playing"
				:loading="loading || instanceLaunch.isStarting(instance.id)"
				:stopping="stopping"
				:loading-server-ping="loadingServerPing"
				:players-online="playersOnline"
				:status-online="statusOnline"
				:ping="ping"
				:minecraft-server="minecraftServer"
				:browse-transition="browseTransition"
				@repair="() => repairInstance()"
				@stop="() => stopInstance()"
				@play="() => startInstance()"
				@play-server="() => handlePlayServer()"
				@settings="() => openSettings()"
				@open-folder="() => instance && showInstanceInFolder(instance.id)"
				@export="() => exportModal?.show()"
			/>
		</div>
		<div class="px-6">
			<Collapsible
				:collapsed="browseTransition.active"
				:duration-ms="ROUTE_TRANSITION_MS"
				overflow-visible
				fade
			>
				<div class="pb-4">
					<NavTabs :links="tabs" />
				</div>
				<div ref="contentHeaderTarget" />
			</Collapsible>
		</div>
		<div :class="['px-6 pb-6', { 'flex flex-1 flex-col': isFillRender }]">
			<RouterView v-slot="{ Component }">
				<template v-if="Component">
					<Suspense
						:key="instance.id"
						@pending="subpagePending = true"
						@resolve="subpagePending = false"
					>
						<component :is="Component" />
					</Suspense>
				</template>
			</RouterView>
		</div>
		<ContextMenu ref="options" :label="formatMessage(messages.instanceActionsLabel)" />
	</div>
</template>
<script setup lang="ts">
import {
	BoxesIcon,
	EditIcon,
	FolderOpenIcon,
	ImageIcon,
	PlayIcon,
	StopCircleIcon,
	TerminalSquareIcon,
} from '@modrinth/assets'
import {
	Collapsible,
	commonMessages,
	ContextMenu,
	defineMessages,
	injectNotificationManager,
	NavTabs,
	ROUTE_TRANSITION_MS,
	useContentHeaderHost,
	useLoadingBarToken,
	useVIntl,
} from '@modrinth/ui'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { useOnline } from '@vueuse/core'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { computed, type ComputedRef, onUnmounted, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'

import ExportModal from '@/components/ui/ExportModal.vue'
import ConfirmDeleteInstanceModal from '@/components/ui/modal/ConfirmDeleteInstanceModal.vue'
import UpdateToPlayModal from '@/components/ui/modal/UpdateToPlayModal.vue'
import { useAppEvent } from '@/composables/use-app-event'
import { useAppSettings } from '@/composables/use-app-settings.ts'
import { handleSevereError } from '@/composables/use-error.js'
import { useInstanceConsole } from '@/composables/useInstanceConsole'
import { injectInstanceActions } from '@/features/instances/instance-actions/context'
import { provideInstancePage } from '@/features/instances/instance-context'
import { injectInstanceLaunchState } from '@/features/instances/launch-state'
import {
	instanceContentQueryOptions,
	instanceDetailQueryOptions,
	instanceKeys,
	instanceLinkedProjectQueryOptions,
	instanceProcessesQueryOptions,
	linkedModpackContentCountsQueryOptions,
} from '@/features/instances/queries'
import { useInstanceMenu } from '@/features/instances/use-instance-menu'
import { serverStatusQueryOptions } from '@/features/servers/queries'
import { toError } from '@/helpers/errors'
import { install_existing_instance, install_pack_to_existing_instance } from '@/helpers/install'
import {
	getInstanceIconUrl,
	kill,
	refresh_content_updates,
	remove,
	run,
	sync_content_files,
} from '@/helpers/instance'
import type { GameInstance } from '@/helpers/types'
import { showInstanceInFolder } from '@/helpers/utils.js'
import { startJoinServer } from '@/platform/app-lib/worlds/commands'
import { provideInstanceBackup } from '@/providers/instance-backup'
import { injectServerInstall } from '@/providers/server-install'
import { useRootBreadcrumb } from '@/shared/breadcrumbs'

import InstancePageHeader from './components/page-header/index.vue'

dayjs.extend(relativeTime)

const { handleError } = injectNotificationManager()
const { playServerProject } = injectServerInstall()
const queryClient = useQueryClient()
const route = useRoute()
const { formatMessage } = useVIntl()
const { getOpenFolderOption } = useInstanceMenu()
const { openSettings: openInstanceSettings } = injectInstanceActions()

const messages = defineMessages({
	play: { id: 'app.instance.action.play', defaultMessage: 'Play' },
	stop: { id: 'app.instance.action.stop', defaultMessage: 'Stop' },
	edit: { id: 'app.instance.action.edit', defaultMessage: 'Edit' },
	instanceActionsLabel: {
		id: 'app.instance.actions.label',
		defaultMessage: 'Instance actions',
	},
	contentTab: { id: 'app.instance.tab.content', defaultMessage: 'Content' },
	filesTab: { id: 'app.instance.tab.files', defaultMessage: 'Files' },
	screenshotsTab: { id: 'app.instance.tab.screenshots', defaultMessage: 'Screenshots' },
	quickplayTab: { id: 'app.instance.tab.quickplay', defaultMessage: 'Quickplay' },
	logsTab: { id: 'app.instance.tab.logs', defaultMessage: 'Logs' },
})

const router = useRouter()
const displayedInstanceRoute = shallowRef(router.currentRoute.value)
watch(
	() => router.currentRoute.value,
	(nextRoute) => {
		if (nextRoute.path.startsWith('/instance/')) {
			displayedInstanceRoute.value = nextRoute
		}
	},
	{ immediate: true },
)
const appSettings = useAppSettings()
const showInstancePlayTime = computed(() => appSettings.showPlayTime)

const online = useOnline()
const offline = computed(() => !online.value)
const instanceId = computed(() => String(displayedInstanceRoute.value.params.id ?? ''))
const instanceQuery = useQuery(
	computed(() => ({
		...instanceDetailQueryOptions(instanceId.value),
		enabled: !!instanceId.value,
	})),
)
useQuery(
	computed(() => ({
		...instanceContentQueryOptions(instanceId.value, (error) => handleError(toError(error))),
		enabled: !!instanceId.value,
	})),
)
const instance = computed(() => instanceQuery.data.value)
const { target: contentHeaderTarget, browseTransition } = useContentHeaderHost(
	(route) => route.path.startsWith('/browse') && route.query.i === instanceId.value,
)

async function invalidateContent(targetInstanceId: string) {
	await Promise.all([
		queryClient.invalidateQueries({ queryKey: instanceKeys.content(targetInstanceId) }),
		queryClient.invalidateQueries({ queryKey: instanceKeys.linkedContent(targetInstanceId) }),
	])
}

const contentSyncQuery = useQuery(
	computed(() => {
		const targetInstanceId = instanceId.value
		return {
			queryKey: instanceKeys.contentSync(targetInstanceId),
			queryFn: async () => {
				try {
					await sync_content_files(targetInstanceId)
					await invalidateContent(targetInstanceId)
					return targetInstanceId
				} catch (error) {
					handleError(toError(error))
					throw error
				}
			},
			enabled: !!targetInstanceId && instance.value?.install_stage === 'installed',
			networkMode: 'always' as const,
			staleTime: 0,
			gcTime: 0,
			refetchOnWindowFocus: false,
			refetchOnReconnect: false,
			retry: false,
		}
	}),
)
useQuery(
	computed(() => ({
		queryKey: instanceKeys.contentUpdateCheck(instanceId.value),
		queryFn: async () => {
			const targetInstanceId = instanceId.value
			await refresh_content_updates(targetInstanceId)
			await invalidateContent(targetInstanceId)
			return targetInstanceId
		},
		enabled:
			!!instanceId.value &&
			!offline.value &&
			instance.value?.install_stage === 'installed' &&
			contentSyncQuery.isSuccess.value &&
			!contentSyncQuery.isFetching.value &&
			contentSyncQuery.data.value === instanceId.value,
		staleTime: 10 * 60_000,
		gcTime: 30 * 60_000,
		retry: false,
	})),
)
const linkedProjectId = computed(
	() => instance.value?.link?.server_project_id ?? instance.value?.link?.project_id ?? '',
)
const linkedProjectQuery = useQuery(
	computed(() => ({
		...instanceLinkedProjectQueryOptions(linkedProjectId.value),
		enabled: !!linkedProjectId.value && !offline.value,
	})),
)
const linkedProjectV3 = computed(() => linkedProjectQuery.data.value ?? undefined)
const isServerInstance = computed(() => linkedProjectV3.value?.minecraft_server != null)
const processesQuery = useQuery(
	computed(() => ({
		...instanceProcessesQueryOptions(instanceId.value),
		enabled: !!instanceId.value,
	})),
)
const playing = computed(() => (processesQuery.data.value?.length ?? 0) > 0)

async function ensureCriticalContent(targetInstanceId: string) {
	await queryClient.ensureQueryData(
		instanceContentQueryOptions(targetInstanceId, (error) => handleError(toError(error))),
	)
}

async function prefetchLinkedContentCounts(targetInstanceId: string) {
	const instance = await queryClient.ensureQueryData(instanceDetailQueryOptions(targetInstanceId))
	if (!instance.link || instance.install_stage !== 'installed') return
	await queryClient.prefetchQuery(linkedModpackContentCountsQueryOptions(targetInstanceId))
}

async function ensureCriticalInstanceData(targetInstanceId: string) {
	await Promise.all([
		queryClient.ensureQueryData(instanceDetailQueryOptions(targetInstanceId)),
		ensureCriticalContent(targetInstanceId),
		prefetchLinkedContentCounts(targetInstanceId),
	])
}

function isUnmanagedInstanceError(error: unknown) {
	return error instanceof Error && error.message.includes('is not managed')
}

try {
	await ensureCriticalInstanceData(instanceId.value)
} catch (error) {
	if (isUnmanagedInstanceError(error)) await router.replace('/')
	else handleError(toError(error))
}

onBeforeRouteUpdate(async (to, from) => {
	const targetInstanceId = String(to.params.id ?? '')
	const currentInstanceId = String(from.params.id ?? '')
	if (!targetInstanceId || targetInstanceId === currentInstanceId) return

	try {
		await ensureCriticalInstanceData(targetInstanceId)
		instanceId.value = targetInstanceId
	} catch (error) {
		if (isUnmanagedInstanceError(error)) return { path: '/' }
		handleError(toError(error))
		return false
	}
})

useRootBreadcrumb({
	slot: 'instance',
	id: () => `instance:${instanceId.value}`,
	label: () => instance.value?.name ?? formatMessage(commonMessages.loadingLabel),
	visual: () => ({
		type: 'image',
		src: getInstanceIconUrl(instance.value?.icon_path),
		alt: instance.value?.name,
		tintBy: instance.value?.id ?? instanceId.value,
	}),
	to: () => `/instance/${encodeURIComponent(instanceId.value)}`,
})

const loading = ref(false)
const instanceLaunch = injectInstanceLaunchState()
const subpagePending = ref(false)
const stopping = ref(false)
const exportModal = ref<InstanceType<typeof ExportModal>>()
const updateToPlayModal = ref<InstanceType<typeof UpdateToPlayModal>>()
const deleteConfirmModal = ref<InstanceType<typeof ConfirmDeleteInstanceModal>>()
const selectedInstanceToDelete = ref<GameInstance | null>(null)
useLoadingBarToken(subpagePending)
useLoadingBarToken(computed(() => instanceQuery.isPending.value && !instance.value))

const minecraftServer = computed(() => linkedProjectV3.value?.minecraft_server)
const javaServerPingData = computed(() => linkedProjectV3.value?.minecraft_java_server?.ping?.data)
const serverAddress = computed(() => linkedProjectV3.value?.minecraft_java_server?.address)
const serverStatusQuery = useQuery(
	computed(() => ({
		...serverStatusQueryOptions(serverAddress.value ?? ''),
		enabled: isServerInstance.value && !!serverAddress.value && !offline.value,
		refetchInterval: 30_000,
	})),
)
const serverStatus = computed(() =>
	serverStatusQuery.isError.value ? undefined : serverStatusQuery.data.value,
)
const serverStatusLoading = computed(
	() => isServerInstance.value && !offline.value && serverStatusQuery.isPending.value,
)
async function refreshServerStatus() {
	if (!serverAddress.value || offline.value) return
	await serverStatusQuery.refetch({ throwOnError: false })
}
const statusOnline = computed(() => !!serverStatus.value || !!javaServerPingData.value)
const playersOnline = computed(() => serverStatus.value?.players?.online)
const ping = computed(() => serverStatus.value?.ping)
const loadingServerPing = computed(() => serverStatusQuery.isFetched.value || offline.value)

async function refreshInstance() {
	await instanceQuery.refetch()
}

async function refreshPlayState() {
	await processesQuery.refetch()
}

watch(
	instanceQuery.error,
	(error) => {
		if (!error) return
		if (error.message.includes('is not managed')) void router.replace('/')
		else handleError(toError(error))
	},
	{ immediate: true },
)
watch(
	linkedProjectQuery.error,
	(error) => {
		if (error) handleError(toError(error))
	},
	{ immediate: true },
)

const basePath = computed(() => `/instance/${encodeURIComponent(instanceId.value)}`)

/**
 * Per-route layout mode.
 * - `'scroll'` (default): the whole instance page scrolls inside `.app-viewport`. This lets
 *   `position: sticky` children (and the viewport-rooted `IntersectionObserver` used by
 *   `useStickyObserver`) work correctly.
 * - `'fill'`: the page is at least as tall as the viewport and the tab body stretches to fill the
 *   remaining space with `flex-1`. Content that sets a minimum height (e.g. the log console) can
 *   grow past the viewport, in which case the whole page scrolls like `'scroll'`.
 */
const renderMode = computed<'scroll' | 'fill'>(() =>
	route.meta.renderMode === 'fill' ? 'fill' : 'scroll',
)
const isFillRender = computed(() => renderMode.value === 'fill')
const tabs = computed(() => {
	const instanceTabs = [
		{
			label: formatMessage(messages.contentTab),
			href: `${basePath.value}`,
			icon: BoxesIcon,
		},
	]

	if (appSettings.showFilesTabInInstances) {
		instanceTabs.push({
			label: formatMessage(messages.filesTab),
			href: `${basePath.value}/files`,
			icon: FolderOpenIcon,
		})
	}

	if (appSettings.showScreenshotsTabInInstances) {
		instanceTabs.push({
			label: formatMessage(messages.screenshotsTab),
			href: `${basePath.value}/screenshots`,
			icon: ImageIcon,
		})
	}

	if (appSettings.showWorldsTabInInstances) {
		instanceTabs.push({
			label: formatMessage(messages.quickplayTab),
			href: `${basePath.value}/worlds`,
			icon: PlayIcon,
		})
	}

	instanceTabs.push({
		label: formatMessage(messages.logsTab),
		href: `${basePath.value}/logs`,
		icon: TerminalSquareIcon,
	})

	return instanceTabs
})

const options = ref<InstanceType<typeof ContextMenu> | null>(null)

const launchInstance = async (address?: string) => {
	if (!instance.value) return
	const currentInstance = instance.value
	loading.value = true
	try {
		await instanceLaunch.run(currentInstance.id, async () => {
			if (address) await startJoinServer(currentInstance.id, address)
			else await run(currentInstance.id)
			queryClient.setQueryData(instanceKeys.processes(currentInstance.id), [true])
		})
	} catch (err) {
		handleSevereError(err, { instanceId: currentInstance.id })
	}
	loading.value = false
}

const startInstance = async (address?: string) => {
	if (
		!instance.value ||
		loading.value ||
		playing.value ||
		instanceLaunch.isStarting(instance.value.id)
	)
		return

	if (updateToPlayModal.value?.hasUpdate) {
		updateToPlayModal.value.show(instance.value)
		return
	}

	await launchInstance(address)
}

const stopInstance = async () => {
	const currentInstance = instance.value
	if (!currentInstance) return
	stopping.value = true
	await kill(currentInstance.id).catch((error) => handleError(toError(error)))
	stopping.value = false
	queryClient.setQueryData(instanceKeys.processes(currentInstance.id), [])
}

const handlePlayServer = async () => {
	if (!instance.value?.link?.project_id) return
	loading.value = true
	try {
		await playServerProject(instance.value.link.project_id)
	} finally {
		await refreshPlayState()
		loading.value = false
	}
}

function openSettings(tab?: number) {
	if (!instance.value) return
	openInstanceSettings(instance.value, tab)
}

watch(
	[instance, () => route.query.settings],
	([currentInstance, settings]) => {
		if (!currentInstance || settings !== 'true' || !route.path.startsWith('/instance/')) return
		openInstanceSettings(currentInstance)
		const query = { ...route.query }
		delete query.settings
		void router.replace({ path: route.path, query, hash: route.hash })
	},
	{ flush: 'post' },
)

async function browseContent(projectType?: string) {
	const currentInstance = instance.value
	if (!currentInstance) return
	await router.push({
		path: `/browse/${projectType ?? (currentInstance.loader === 'vanilla' ? 'resourcepack' : 'mod')}`,
		query: { i: currentInstance.id },
	})
}

async function browseServers() {
	if (!instance.value) return
	await router.push({
		path: '/browse/server',
		query: { i: instance.value.id, from: 'worlds' },
	})
}

const repairInstance = async () => {
	const currentInstance = instance.value
	if (!currentInstance) return
	if (
		currentInstance.install_stage !== 'pack_installed' &&
		(currentInstance.link?.type === 'modrinth_modpack' ||
			currentInstance.link?.type === 'server_project_modpack')
	) {
		await install_pack_to_existing_instance(currentInstance.id, {
			type: 'fromVersionId',
			project_id: currentInstance.link.project_id ?? currentInstance.link.server_project_id ?? '',
			version_id: currentInstance.link.version_id ?? currentInstance.link.content_version_id ?? '',
			title: currentInstance.name,
		}).catch((error) => handleError(toError(error)))
	} else {
		await install_existing_instance(currentInstance.id, false).catch((error) =>
			handleError(toError(error)),
		)
	}
}

async function deleteSelectedInstance() {
	const selectedInstance = selectedInstanceToDelete.value
	selectedInstanceToDelete.value = null
	if (!selectedInstance) return

	await router.push({ path: '/' })
	await remove(selectedInstance.id).catch((error) => handleError(toError(error)))
}

const handleRightClick = (event: MouseEvent) => {
	const currentInstance = instance.value
	if (!currentInstance) return

	options.value?.open(event, () => [
		{
			id: 'stop',
			label: formatMessage(messages.stop),
			icon: StopCircleIcon,
			shown: playing.value,
			tone: 'red',
			action: () => void stopInstance(),
		},
		{
			id: 'play',
			label: formatMessage(messages.play),
			icon: PlayIcon,
			shown: !playing.value,
			tone: 'brand',
			action: () => void startInstance(),
		},
		{ type: 'divider' },
		{
			id: 'edit',
			label: formatMessage(messages.edit),
			icon: EditIcon,
			action: openSettings,
		},
		getOpenFolderOption(currentInstance.id, () => showInstanceInFolder(currentInstance.id)),
	])
}

provideInstancePage({
	instanceId,
	instance: instance as ComputedRef<GameInstance>,
	linkedProject: linkedProjectV3,
	isServerInstance,
	serverAddress,
	serverStatus,
	serverStatusLoading,
	offline,
	playing,
	loading,
	stopping,
	refreshInstance,
	refreshPlayState,
	refreshServerStatus,
	play: startInstance,
	stop: stopInstance,
	playServer: handlePlayServer,
	openSettings,
	browseContent,
	browseServers,
})
provideInstanceBackup(() => instance.value!)

function destroyInstanceConsole(targetInstanceId: string) {
	void useInstanceConsole(targetInstanceId).destroy()
	queryClient.removeQueries({ queryKey: instanceKeys.console(targetInstanceId), exact: true })
}

watch(instanceId, (currentInstanceId, previousInstanceId) => {
	if (!previousInstanceId || previousInstanceId === currentInstanceId) return
	destroyInstanceConsole(previousInstanceId)
})

useAppEvent('instance', async (event) => {
	if (event.instance_id !== instanceId.value || event.event !== 'removed') return
	if (route.path !== '/') await router.push({ path: '/' })
})

useAppEvent('process', (event) => {
	if (event.instance_id !== instanceId.value) return
	if (event.event === 'finished') {
		queryClient.setQueryData(instanceKeys.processes(event.instance_id), [])
		useInstanceConsole(event.instance_id).invalidate()
		void queryClient.invalidateQueries({ queryKey: instanceKeys.logs(event.instance_id) })
	} else if (event.event === 'launched') {
		queryClient.setQueryData(instanceKeys.processes(event.instance_id), [true])
	}
})

const icon = computed(() => getInstanceIconUrl(instance.value?.icon_path))

const timePlayed = computed(() => {
	return instance.value
		? instance.value.recent_time_played + instance.value.submitted_time_played
		: 0
})

onUnmounted(() => {
	if (instanceId.value) {
		destroyInstanceConsole(instanceId.value)
	}
})
</script>
