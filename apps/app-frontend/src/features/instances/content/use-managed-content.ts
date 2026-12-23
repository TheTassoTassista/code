import type { Labrinth } from '@modrinth/api-client'
import {
	commonMessages,
	type ContentItem,
	contentVersionQueryOptions,
	dedupeManagedContentItems,
	defineMessages,
	injectModrinthClient,
	injectNotificationManager,
	type ManagedContent,
	type ManagedContentModal,
	type ManagedContentProject,
	type ManagedContentUpdate,
	type ManagedContentVersion,
	summarizeManagedContentCounts,
	useVIntl,
} from '@modrinth/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, nextTick, onScopeDispose, type Ref, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { injectInstancePage } from '@/features/instances/instance-context'
import {
	instanceKeys,
	linkedModpackContentCountsQueryOptions,
	linkedModpackContentQueryOptions,
} from '@/features/instances/queries'
import { edit, getInstanceIconUrl } from '@/helpers/instance'
import type { InstanceContentData } from '@/helpers/instance-content'
import type { CacheBehaviour, GameInstance } from '@/helpers/types'

import { injectManagedContentModalMemory } from './managed-content-modal-memory'

const messages = defineMessages({
	modpackContentHeader: {
		id: 'app.instance.content.managed-content.modpack-header',
		defaultMessage: 'Modpack content',
	},
	sharedContentHeader: {
		id: 'app.instance.content.managed-content.shared-header',
		defaultMessage: 'Shared content',
	},
})

export interface ManagedContentOptions {
	instance: Ref<GameInstance>
	instancePage: ReturnType<typeof injectInstancePage>
	contentData: Readonly<Ref<InstanceContentData | undefined>>
	installedItems: Readonly<Ref<ContentItem[]>>
	isInstanceBusy: Readonly<Ref<boolean>>
	isModpackUpdating: Readonly<Ref<boolean>>
	refetchContent: (cacheBehaviour?: CacheBehaviour) => Promise<void>
	fetchProjectVersions: (projectId: string) => Promise<Labrinth.Versions.v2.Version[]>
	installModpackVersion: (version: Labrinth.Versions.v2.Version) => Promise<void>
	managedContentModal: Readonly<Ref<InstanceType<typeof ManagedContentModal> | null | undefined>>
}

export function useManagedContent({
	instance,
	instancePage,
	contentData,
	installedItems,
	isInstanceBusy,
	isModpackUpdating,
	refetchContent,
	fetchProjectVersions,
	installModpackVersion,
	managedContentModal,
}: ManagedContentOptions) {
	const { formatMessage } = useVIntl()
	const { handleError } = injectNotificationManager()
	const queryClient = useQueryClient()
	const client = injectModrinthClient()
	const route = useRoute()
	const router = useRouter()
	const savedModalState = injectManagedContentModalMemory()

	const localImportedModpackUnlinked = ref(false)
	watch(
		() => instance.value.link,
		() => {
			localImportedModpackUnlinked.value = false
		},
	)

	const linkedModpackProject = computed<ManagedContentProject | null>(
		() => contentData.value?.modpack?.project ?? null,
	)
	const linkedModpackVersion = computed<ManagedContentVersion | null>(
		() => contentData.value?.modpack?.version ?? null,
	)

	const localImportedModpackProject = computed<ManagedContentProject | null>(() => {
		const link = instance.value.link
		if (localImportedModpackUnlinked.value || link?.type !== 'imported_modpack') return null
		return {
			id: link.filename ?? instance.value.id,
			slug: link.filename ?? instance.value.id,
			title: link.name ?? instance.value.name,
			icon_url: getInstanceIconUrl(instance.value.icon_path) ?? undefined,
			filename: link.filename ?? undefined,
		}
	})

	const displayedModpackProject = computed(
		() => linkedModpackProject.value ?? localImportedModpackProject.value,
	)

	const modpackContentEnabled = computed(
		() =>
			!!instance.value?.id &&
			!!instance.value?.link &&
			instance.value.install_stage === 'installed',
	)
	const modpackContentQuery = useQuery(
		computed(() => ({
			...linkedModpackContentQueryOptions(instance.value.id),
			enabled: modpackContentEnabled.value,
		})),
	)
	const modpackContentCountsQuery = useQuery(
		computed(() => ({
			...linkedModpackContentCountsQueryOptions(instance.value.id),
			enabled: modpackContentEnabled.value,
		})),
	)

	const isServerManaged = computed(() => {
		const linkType = instance.value.link?.type
		return linkType === 'server_project' || linkType === 'server_project_modpack'
	})

	const sourcedManagedContentItems = computed(() =>
		isServerManaged.value
			? installedItems.value.filter((item) => item.source_kind === 'server_project')
			: [],
	)

	const managedContentItems = computed(() => {
		const linkedContent = instance.value.link ? (modpackContentQuery.data.value ?? []) : []
		return dedupeManagedContentItems([...linkedContent, ...sourcedManagedContentItems.value])
	})

	const managedContentSummary = computed(() =>
		modpackContentCountsQuery.isLoading.value
			? undefined
			: summarizeManagedContentCounts(
					instance.value.link ? (modpackContentCountsQuery.data.value ?? {}) : {},
					sourcedManagedContentItems.value,
				),
	)

	const isPackLocked = computed(
		() =>
			instance.value?.link?.type === 'modrinth_modpack' ||
			instance.value?.link?.type === 'server_project_modpack',
	)

	const modpackUpdate = computed<ManagedContentUpdate | undefined>(() => {
		const link = instance.value.link
		if (link?.type !== 'modrinth_modpack') return undefined
		const projectId = link.project_id
		return {
			currentVersionId: link.version_id,
			initialVersionId: contentData.value?.modpack?.updateVersionId ?? link.version_id,
			fetchVersions: () => fetchProjectVersions(projectId),
			install: installModpackVersion,
		}
	})

	const managed = computed<ManagedContent | null>(() => {
		const linkedProject = instancePage.linkedProject.value
		const actions = {
			locked: isPackLocked.value,
			view: openManagedContent,
			update: modpackUpdate.value,
			openSettings: () => instancePage.openSettings(1),
			unlink: unpairInstance,
			prefetchView,
			prefetchPrimaryAction,
		}

		if (isServerManaged.value) {
			if (!managedContentSummary.value?.length) return null
			return {
				...actions,
				card: {
					kind: 'server',
					installing: isInstanceBusy.value,
					manager: {
						name: linkedProject?.name ?? instance.value.name,
						iconUrl: linkedProject?.icon_url ?? undefined,
						link: linkedProject
							? {
									path: `/project/${linkedProject.slug ?? linkedProject.id}`,
									query: { i: instancePage.instanceId.value },
								}
							: undefined,
					},
					summary: managedContentSummary.value,
				},
				disabledReason: isInstanceBusy.value
					? formatMessage(commonMessages.updatingLabel)
					: undefined,
			}
		}

		const project = displayedModpackProject.value
		if (!project) return null
		const disabled = isModpackUpdating.value || isInstanceBusy.value

		return {
			...actions,
			card: {
				kind: 'modpack',
				installing: isInstanceBusy.value,
				manager: {
					name: project.title,
					iconUrl: project.icon_url ?? undefined,
					link: linkedModpackProject.value
						? {
								path: `/project/${project.slug ?? project.id}`,
								query: { i: instancePage.instanceId.value },
							}
						: undefined,
				},
				summary: managedContentSummary.value,
				versionNumber: linkedModpackVersion.value?.version_number,
				versionLink:
					linkedModpackProject.value && linkedModpackVersion.value
						? {
								path: `/project/${linkedModpackProject.value.slug ?? linkedModpackProject.value.id}/version/${linkedModpackVersion.value.id}`,
								query: { i: instancePage.instanceId.value },
							}
						: undefined,
				updatedAt: linkedModpackVersion.value?.date_published,
			},
			disabledReason: disabled ? formatMessage(commonMessages.updatingLabel) : undefined,
		}
	})

	const managedContentModalHeader = computed(() =>
		formatMessage(
			managed.value?.card.kind === 'modpack'
				? messages.modpackContentHeader
				: messages.sharedContentHeader,
		),
	)

	function prefetchView() {
		if (!instance.value.link || instance.value.install_stage !== 'installed') return
		void queryClient.prefetchQuery(linkedModpackContentQueryOptions(instance.value.id))
	}

	function prefetchPrimaryAction() {
		const link = instance.value.link
		if (link?.type !== 'modrinth_modpack' || !link.project_id) return
		void queryClient.prefetchQuery(
			contentVersionQueryOptions.projectVersions(link.project_id, client),
		)
		const updateVersionId = contentData.value?.modpack?.updateVersionId
		if (updateVersionId) {
			void queryClient.prefetchQuery(contentVersionQueryOptions.version(updateVersionId, client))
		}
	}

	async function openManagedContent() {
		if (!instance.value?.id) return
		if (modpackContentQuery.data.value !== undefined) {
			managedContentModal.value?.show(managedContentItems.value)
			return
		}
		managedContentModal.value?.showLoading()
		const { data, error } = await modpackContentQuery.refetch()
		if (data !== undefined) {
			managedContentModal.value?.show(managedContentItems.value)
		} else {
			if (error) handleError(error)
			managedContentModal.value?.hide()
		}
	}

	async function refreshManagedContentItems(cacheBehaviour?: CacheBehaviour) {
		if (!instance.value?.id) return
		const contentItems = await queryClient
			.fetchQuery(linkedModpackContentQueryOptions(instance.value.id, cacheBehaviour))
			.catch(handleError)
		if (contentItems) managedContentModal.value?.setItems(managedContentItems.value)
	}

	const unpairMutation = useMutation({
		networkMode: 'always',
		mutationFn: (instanceId: string) => edit(instanceId, { link: null as unknown as undefined }),
		onMutate: async (instanceId) => {
			const contentKey = instanceKeys.content(instanceId)
			await queryClient.cancelQueries({ queryKey: contentKey })
			const previous = queryClient.getQueryData<InstanceContentData>(contentKey)
			queryClient.setQueryData<InstanceContentData>(contentKey, (data) =>
				data ? { ...data, modpack: null } : data,
			)
			const previousLocalUnlinked = localImportedModpackUnlinked.value
			localImportedModpackUnlinked.value = true
			return { previous, previousLocalUnlinked }
		},
		onError: (error, instanceId, context) => {
			if (context?.previous) {
				queryClient.setQueryData(instanceKeys.content(instanceId), context.previous)
			}
			if (context) localImportedModpackUnlinked.value = context.previousLocalUnlinked
			handleError(error)
		},
		onSettled: () => refetchContent().catch(handleError),
	})

	function unpairInstance() {
		unpairMutation.mutate(instance.value.id)
	}

	function matchesHighlightedFile(item: ContentItem) {
		const path = route.query.highlight
		return (
			typeof path === 'string' && (item.file_path === path || item.file_path === `${path}.disabled`)
		)
	}

	function watchHighlightedManagedItem(visibleItems: Readonly<Ref<ContentItem[]>>) {
		const highlightedManagedItemId = computed(() =>
			visibleItems.value.some(matchesHighlightedFile)
				? undefined
				: managedContentItems.value.find(matchesHighlightedFile)?.id,
		)
		watch(
			[highlightedManagedItemId, managedContentModal],
			([id, modal]) => {
				if (id && modal) modal.show(managedContentItems.value, id)
			},
			{ flush: 'post' },
		)
	}

	async function restoreModalState() {
		const saved = savedModalState.value
		savedModalState.value = null
		if (saved?.instanceId !== instance.value.id) return
		await nextTick()
		managedContentModal.value?.restore(saved.state)
	}

	const removeBeforeEach = router.beforeEach(() => {
		const state = managedContentModal.value?.getState()
		savedModalState.value = state ? { instanceId: instance.value.id, state } : null
	})
	onScopeDispose(removeBeforeEach)

	return {
		managedContentItems,
		managed,
		managedContentModalHeader,
		displayedModpackProject,
		isPackLocked,
		matchesHighlightedFile,
		watchHighlightedManagedItem,
		refreshManagedContentItems,
		restoreModalState,
	}
}
