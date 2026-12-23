<template>
	<template v-if="user">
		<NormalPage :sidebar="sidebarPosition" :full-width="variant === 'app'">
			<template #header>
				<UserPageHeader
					:user="user"
					:summary="isModrinthUser ? null : profileHeaderSummary"
					:is-modrinth-user="isModrinthUser"
					:is-official-account="isOfficialAccount"
					:projects-count="projects.length"
					:downloads="sumDownloads"
					@copy-id="copyId"
					@copy-permalink="copyPermalink"
				>
					<template v-if="$slots['header-details']" #badges>
						<slot name="header-details" :user="user" />
					</template>
					<template v-if="isModrinthUser" #summary>
						<IntlFormatted :message-id="messages.officialAccountBio">
							<template #support-link>
								<a
									href="https://support.modrinth.com"
									class="text-link hover:underline"
									target="_blank"
									rel="noopener noreferrer"
								>
									https://support.modrinth.com
								</a>
							</template>
							<template #email>
								<a
									href="mailto:support@modrinth.com"
									class="text-link hover:underline"
									target="_blank"
									rel="noopener noreferrer"
								>
									support@modrinth.com
								</a>
							</template>
						</IntlFormatted>
					</template>
				</UserPageHeader>
			</template>

			<NavTabs v-if="navLinks.length > 2" :links="navLinks" replace page-nav />

			<div class="flex flex-col gap-3">
				<ProjectList
					v-if="selectedProjectType !== 'collection' && filteredProjects.length > 0"
					:projects="filteredProjects"
					:layout="displayMode"
					:link-mode="projectLinkMode"
				>
					<template v-if="$slots['project-actions']" #actions="{ project }">
						<slot name="project-actions" :project="project" />
					</template>
				</ProjectList>

				<EmptyState
					v-if="showProjectsEmptyState"
					:icon="BoxesIcon"
					:heading="formatMessage(messages.profileNoProjectsLabel)"
				/>

				<ProjectCardList
					v-if="selectedProjectType === null || selectedProjectType === 'collection'"
					layout="grid"
				>
					<SmartClickable
						v-for="collection in sortedCollections"
						:key="collection.id"
						class="h-full w-full"
					>
						<template #clickable>
							<AutoLink
								:to="collectionLink(collection.id)"
								class="no-click-animation custom-focus-indicator rounded-xl no-outline"
							/>
						</template>
						<div
							class="card-surface smart-clickable:outline-on-focus smart-clickable:highlight-on-hover flex h-full w-full flex-col gap-4 overflow-hidden p-4 text-left transition-all"
						>
							<div class="grid grid-cols-[auto_1fr] gap-4">
								<Avatar :src="collection.icon_url" size="64px" no-shadow />
								<div class="flex min-w-0 flex-col gap-2">
									<h2
										class="smart-clickable:underline-on-hover m-0 truncate text-lg font-semibold text-contrast"
									>
										{{ collection.name }}
									</h2>
									<div class="flex items-center gap-1">
										<LibraryIcon aria-hidden="true" />
										{{ formatMessage(messages.collectionLabel) }}
									</div>
								</div>
							</div>
							<div class="grow text-primary">
								{{ collection.description }}
							</div>
							<div class="mt-auto flex flex-wrap items-center gap-4">
								<div class="flex items-center gap-1">
									<BoxIcon />
									{{
										formatMessage(messages.collectionProjectsCount, {
											count: collection.projects.length,
										})
									}}
								</div>
							</div>
						</div>
					</SmartClickable>
				</ProjectCardList>

				<EmptyState
					v-if="showCollectionsEmptyState"
					:icon="LibraryIcon"
					:heading="formatMessage(messages.profileNoCollectionsLabel)"
				/>
			</div>

			<template #sidebar>
				<div class="flex flex-col" :class="{ 'gap-4': variant === 'web' }">
					<div
						v-if="sortedOrganizations.length > 0"
						:class="[sidebarSectionClass, 'flex flex-col gap-3']"
					>
						<h2 class="m-0 text-lg font-semibold leading-none text-contrast">
							{{ formatMessage(messages.profileOrganizations) }}
						</h2>
						<div class="flex flex-wrap gap-2">
							<AutoLink
								v-for="organization in sortedOrganizations"
								:key="organization.id"
								v-tooltip="organization.name"
								:to="organizationLink(organization.slug)"
								link-class="!inline-flex"
							>
								<Avatar
									:src="organization.icon_url"
									:alt="`Icon for ${organization.name}`"
									size="3rem"
								/>
							</AutoLink>
						</div>
					</div>

					<UserBadges
						:downloads="sumDownloads"
						:join-date="new Date(user.created)"
						:role="user.role"
						:badges="user.badges"
						:has-midas="hasMidas"
						:has-pride="hasPride26Badge(user)"
						:earliest-project-by-type="earliestProjectByType"
						:class="sidebarSectionClass"
					/>

					<slot name="sidebar" />
				</div>
			</template>
		</NormalPage>
	</template>

	<div v-else class="flex min-h-[24rem] items-center justify-center p-6">
		<EmptyState
			:icon="UserXIcon"
			:heading="formatMessage(messages.userNotFoundError)"
			:description="formatMessage(messages.userLoadErrorDescription)"
		>
			<template #actions>
				<Button type="colored" color="brand" native-type="button" @click="retryQueries">
					{{ formatMessage(commonMessages.retryButton) }}
				</Button>
			</template>
		</EmptyState>
	</div>
</template>

<script setup lang="ts">
import type { Labrinth } from '@modrinth/api-client'
import {
	BoxesIcon,
	BoxIcon,
	LibraryIcon,
	UserXIcon,
} from '@modrinth/assets'
import {
	getPrimaryProjectType,
	isModrinthUser as checkIsModrinthUser,
	isOfficialAccount as checkIsOfficialAccount,
	UserBadge,
} from '@modrinth/utils'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, watch } from 'vue'

import AutoLink from '#ui/components/base/AutoLink.vue'
import Avatar from '#ui/components/base/Avatar.vue'
import { Button } from '#ui/components/base/buttons'
import EmptyState from '#ui/components/base/EmptyState.vue'
import IntlFormatted from '#ui/components/base/IntlFormatted.vue'
import NavTabs from '#ui/components/base/NavTabs.vue'
import SmartClickable from '#ui/components/base/SmartClickable.vue'
import NormalPage from '#ui/components/page/NormalPage.vue'
import ProjectCardList from '#ui/components/project/ProjectCardList.vue'
import ProjectList from '#ui/components/project/ProjectList.vue'
import UserBadges from '#ui/components/user/UserBadges.vue'
import UserPageHeader from '#ui/components/user/UserPageHeader.vue'
import { defineMessages, useVIntl } from '#ui/composables'
import { injectPageContext } from '#ui/providers'
import {
	catalogProjectTypes,
	commonMessages,
	filterProjectsByType,
	getProjectTypeTitleMessage,
	parseProjectTypeRouteParam,
	sortProjectTypes,
} from '#ui/utils'

import { injectUserProfile } from './providers'
import { hasActivePride26Midas, hasPride26Badge, projectUserSorting } from './utils'

type DisplayMode = 'list' | 'grid' | 'gallery'
type ModalRef = {
	show: () => void
	hide: () => void
}
type EarlyAdopterProjectType =
	| 'modpack'
	| 'resourcepack'
	| 'plugin'
	| 'datapack'
	| 'shader'
	| 'server'

const props = withDefaults(
	defineProps<{
		userId: string
		projectType?: string
		displayMode?: DisplayMode
		sidebarPosition?: 'left' | 'right'
		variant?: 'web' | 'app'
		siteUrl?: string
		externalNavigation?: boolean
		projectLinkMode?: 'website' | 'app'
	}>(),
	{
		projectType: undefined,
		displayMode: 'list',
		sidebarPosition: 'right',
		variant: 'web',
		siteUrl: 'https://modrinth.com',
		externalNavigation: false,
		projectLinkMode: 'website',
	},
)

const userProfile = injectUserProfile()
const pageContext = injectPageContext()
const queryClient = useQueryClient()
const { formatMessage } = useVIntl()
const sidebarSectionClass = computed(() =>
	props.variant === 'app'
		? 'border-0 border-b border-[--brand-gradient-border] p-4'
		: 'card-surface p-4',
)

const messages = defineMessages({
	collectionProjectsCount: {
		id: 'profile.collection.projects-count',
		defaultMessage: '{count, plural, one {# project} other {# projects}}',
	},
	bioFallbackUser: {
		id: 'profile.bio.fallback.user',
		defaultMessage: 'A Modrinth user.',
	},
	bioFallbackCreator: {
		id: 'profile.bio.fallback.creator',
		defaultMessage: 'A Modrinth creator.',
	},
	collectionLabel: {
		id: 'profile.label.collection',
		defaultMessage: 'Collection',
	},
	collectionsLabel: {
		id: 'project-type.collection.plural',
		defaultMessage: 'Collections',
	},
	profileOrganizations: {
		id: 'profile.label.organizations',
		defaultMessage: 'Organizations',
	},
	profileNoProjectsLabel: {
		id: 'profile.label.no-projects',
		defaultMessage: 'This user has no projects!',
	},
	profileNoCollectionsLabel: {
		id: 'profile.label.no-collections',
		defaultMessage: 'This user has no collections!',
	},
	userNotFoundError: {
		id: 'profile.error.not-found',
		defaultMessage: 'User not found',
	},
	userLoadErrorDescription: {
		id: 'profile.error.load-description',
		defaultMessage: 'The user profile could not be loaded.',
	},
	officialAccountBio: {
		id: 'profile.official-account.bio',
		defaultMessage:
			'The official user account of Modrinth. Get support at <support-link></support-link> or via email at <email></email>',
	},
})

const canLoadProfile = computed(() => props.userId.length > 0)
const userQuery = useQuery({
	queryKey: computed(() => ['user', props.userId]),
	queryFn: () => userProfile.getUser(props.userId),
	enabled: canLoadProfile,
	placeholderData: (previousData) => previousData,
	staleTime: 30_000,
})
const projectsQuery = useQuery({
	queryKey: computed(() => ['user', props.userId, 'projects']),
	queryFn: () => userProfile.getProjects(props.userId),
	enabled: canLoadProfile,
	placeholderData: (previousData) => previousData,
	staleTime: 30_000,
})
const organizationsQuery = useQuery({
	queryKey: computed(() => ['user', props.userId, 'organizations']),
	queryFn: () => userProfile.getOrganizations(props.userId),
	enabled: canLoadProfile,
	placeholderData: (previousData) => previousData,
	staleTime: 30_000,
})
const collectionsQuery = useQuery({
	queryKey: computed(() => ['user', props.userId, 'collections']),
	queryFn: () => userProfile.getCollections(props.userId),
	enabled: canLoadProfile,
	placeholderData: (previousData) => previousData,
	staleTime: 30_000,
})
const user = computed(() => userQuery.data.value)
const projects = computed(() => projectsQuery.data.value ?? [])
watch(
	() => projectsQuery.data.value,
	(projects) => {
		if (props.projectLinkMode !== 'app') return

		for (const project of projects ?? []) {
			for (const identifier of [project.id, project.slug]) {
				if (identifier) {
					queryClient.setQueryData(['projects', 'summary', identifier], project)
				}
			}
		}
	},
	{ immediate: true },
)
const organizations = computed(() => organizationsQuery.data.value ?? [])
const collections = computed(() => collectionsQuery.data.value ?? [])
const selectedProjectType = computed(() => parseProjectTypeRouteParam(props.projectType))

const filteredProjects = computed(() =>
	filterProjectsByType(projects.value, selectedProjectType.value).slice().sort(projectUserSorting),
)

const sortedOrganizations = computed(() =>
	organizations.value.slice().sort((first, second) => first.name.localeCompare(second.name)),
)
const sortedCollections = computed(() =>
	collections.value.slice().sort((first, second) => {
		const updatedDifference = new Date(second.updated).getTime() - new Date(first.updated).getTime()
		if (updatedDifference !== 0) return updatedDifference
		return new Date(second.created).getTime() - new Date(first.created).getTime()
	}),
)

const projectTypes = computed(() => {
	const types = catalogProjectTypes(projects.value)
	if (collections.value.length > 0) types.push('collection')
	return sortProjectTypes(types)
})

const navLinks = computed(() => {
	if (!user.value) return []
	const profilePath = `/user/${encodeURIComponent(props.userId)}`
	return [
		{
			label: formatMessage(commonMessages.allProjectType),
			href: profilePath,
		},
		...projectTypes.value.map((projectType) => ({
			label:
				projectType === 'collection'
					? formatMessage(messages.collectionsLabel)
					: formatMessage(getProjectTypeTitleMessage(projectType), { count: 2 }),
			href: `${profilePath}/${projectType}s`,
		})),
	]
})

const sumDownloads = computed(() =>
	projects.value.reduce((total, project) => total + project.downloads, 0),
)
const profileHeaderSummary = computed(() => {
	if (!user.value) return ''
	if (user.value.bio) return user.value.bio
	return projects.value.length === 0
		? formatMessage(messages.bioFallbackUser)
		: formatMessage(messages.bioFallbackCreator)
})
const earliestProjectByType = computed(() => {
	const earliest = {} as Record<EarlyAdopterProjectType, Date>
	for (const project of projects.value) {
		const projectType = getPrimaryProjectType(project) as EarlyAdopterProjectType
		const published = new Date(project.published)
		if (!earliest[projectType] || published < earliest[projectType]) {
			earliest[projectType] = published
		}
	}
	return earliest
})

const isModrinthUser = computed(() => checkIsModrinthUser(user.value?.id))
const isOfficialAccount = computed(() => checkIsOfficialAccount(user.value?.id))
const hasMidas = computed(
	() => Boolean((user.value?.badges ?? 0) & UserBadge.MIDAS) || hasActivePride26Midas(user.value),
)
const showProjectsEmptyState = computed(
	() =>
		selectedProjectType.value !== 'collection' &&
		filteredProjects.value.length === 0 &&
		(selectedProjectType.value !== null || collections.value.length === 0),
)
const showCollectionsEmptyState = computed(
	() => selectedProjectType.value === 'collection' && collections.value.length === 0,
)

const normalizedSiteUrl = computed(() => props.siteUrl.replace(/\/$/, ''))

function externalUrl(path: string): string {
	return `${normalizedSiteUrl.value}${path.startsWith('/') ? path : `/${path}`}`
}

function linkTarget(path: string): string | (() => void) {
	if (!props.externalNavigation) return path
	return () => pageContext.openExternalUrl(externalUrl(path))
}

function organizationLink(slug: string): string | (() => void) {
	return linkTarget(`/organization/${encodeURIComponent(slug)}`)
}

function collectionLink(id: string): string | (() => void) {
	return linkTarget(`/collection/${encodeURIComponent(id)}`)
}

async function copyId(): Promise<void> {
	if (user.value) await navigator.clipboard.writeText(user.value.id)
}

async function copyPermalink(): Promise<void> {
	if (user.value) {
		await navigator.clipboard.writeText(externalUrl(`/user/${user.value.id}`))
	}
}

async function retryQueries(): Promise<void> {
	await Promise.allSettled([
		userQuery.refetch(),
		projectsQuery.refetch(),
		organizationsQuery.refetch(),
		collectionsQuery.refetch(),
	])
}
</script>
