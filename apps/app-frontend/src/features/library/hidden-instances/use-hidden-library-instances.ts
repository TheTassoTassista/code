import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'

import { instanceListQueryOptions } from '@/features/instances/queries'

import { useHiddenInstances } from './use-hidden-instances'

export function useHiddenLibraryInstances() {
	const instancesQuery = useQuery(instanceListQueryOptions())
	const instances = computed(() => instancesQuery.data.value ?? [])
	const { hiddenIds } = useHiddenInstances()

	return computed(() => {
		const instancesById = new Map(instances.value.map((instance) => [instance.id, instance]))
		return [...hiddenIds.value].flatMap((instanceId) => {
			const instance = instancesById.get(instanceId)
			return instance ? [instance] : []
		})
	})
}
