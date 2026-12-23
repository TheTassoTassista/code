import {
	defineMessages,
	type DropdownFilterBarCategory,
	formatLoader,
	useVIntl,
} from '@modrinth/ui'
import { computed } from 'vue'

import { libraryInstanceTypeMessages } from '@/features/library/messages'

import { injectLibraryView } from '../../library-context'
import type { LibraryInstanceType } from '../../types'

const messages = defineMessages({
	instanceType: { id: 'app.library.filter.instance-type', defaultMessage: 'Instance type' },
	gameVersion: { id: 'app.library.filter.game-version', defaultMessage: 'Game version' },
	loader: { id: 'app.library.filter.loader', defaultMessage: 'Loader' },
})

export function useLibraryFilterCategories() {
	const { filters, libraryInstances, getInstanceType } = injectLibraryView()
	const { formatMessage } = useVIntl()

	const instanceTypeOptions = computed(() => {
		const presentTypes = new Set<string>([
			...libraryInstances.value.map(getInstanceType),
			...filters.value.instanceType,
		])
		if (presentTypes.size < 2 && filters.value.instanceType.length === 0) return []
		return (['modpack', 'server', 'custom'] satisfies LibraryInstanceType[])
			.filter((type) => presentTypes.has(type))
			.map((type) => ({ value: type, label: formatMessage(libraryInstanceTypeMessages[type]) }))
	})

	return computed<DropdownFilterBarCategory[]>(() => {
		const gameVersions = [
			...new Set(libraryInstances.value.map((instance) => instance.game_version)),
		]

		return [
			...(instanceTypeOptions.value.length > 0
				? [
						{
							key: 'instanceType',
							label: formatMessage(messages.instanceType),
							options: instanceTypeOptions.value,
						},
					]
				: []),
			{
				key: 'gameVersion',
				label: formatMessage(messages.gameVersion),
				searchable: gameVersions.length > 5,
				options: gameVersions
					.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
					.map((version) => ({ value: version, label: version })),
			},
			{
				key: 'loader',
				label: formatMessage(messages.loader),
				options: [...new Set(libraryInstances.value.map((instance) => instance.loader))]
					.map((loader) => ({
						value: loader,
						label: formatLoader(formatMessage, loader),
					}))
					.sort((a, b) => a.label.localeCompare(b.label)),
			},
		]
	})
}
