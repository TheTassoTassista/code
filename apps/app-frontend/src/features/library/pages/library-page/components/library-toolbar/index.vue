<script setup lang="ts">
import { PlusIcon, SquarePlusIcon } from '@modrinth/assets'
import {
	Button,
	commonMessages,
	defineMessages,
	groupingMessages,
	ListToolbar,
	useVIntl,
} from '@modrinth/ui'
import { computed } from 'vue'

import { injectInstanceCreation } from '@/features/instances/instance-creation-context'

import {
	injectLibraryActions,
	injectLibrarySelection,
	injectLibraryView,
} from '../../library-context'
import GroupMenu from './group-menu.vue'
import SortMenu from './sort-menu.vue'
import { useLibraryFilterCategories } from './use-library-filter-categories'

const { search, filters, libraryInstances, groupsLoaded } = injectLibraryView()

const showingEmptyStateCta = computed(
	() => groupsLoaded.value && libraryInstances.value.length === 0,
)
const { selectedInstanceIds } = injectLibrarySelection()
const instanceCreation = injectInstanceCreation()
const { openNewGroupModal } = injectLibraryActions()
const filterCategories = useLibraryFilterCategories()
const { formatMessage } = useVIntl()
const messages = defineMessages({
	searchLabel: { id: 'app.library.search.label', defaultMessage: 'Search instances' },
	searchPlaceholder: {
		id: 'app.library.search.instances-placeholder',
		defaultMessage: 'Search {count, plural, one {# instance} other {# instances}}...',
	},
})

const searchPlaceholder = computed(() =>
	formatMessage(messages.searchPlaceholder, { count: libraryInstances.value.length }),
)

function openNewGroup(event: MouseEvent) {
	openNewGroupModal(selectedInstanceIds.value, event)
}
</script>

<template>
	<div class="flex flex-col gap-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="ml-auto flex gap-2">
				<Button
					v-if="libraryInstances.length > 0"
					type="outlined"
					size="lg"
					@click="openNewGroup"
				>
					<SquarePlusIcon aria-hidden="true" />
					{{ formatMessage(groupingMessages.newGroup) }}
				</Button>
				<Button
					v-if="!showingEmptyStateCta"
					type="colored"
					color="brand"
					size="lg"
					@click="instanceCreation.showCreationModal()"
				>
					<PlusIcon aria-hidden="true" />
					{{ formatMessage(commonMessages.newInstanceButton) }}
				</Button>
			</div>
		</div>
		<ListToolbar
			v-if="libraryInstances.length > 0"
			v-model:search="search"
			v-model:filters="filters"
			:search-label="formatMessage(messages.searchLabel)"
			:search-placeholder="searchPlaceholder"
			:filter-categories="filterCategories"
		>
			<template #controls>
				<SortMenu />
				<GroupMenu />
			</template>
		</ListToolbar>
	</div>
</template>
