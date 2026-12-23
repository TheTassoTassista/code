import { useQueryClient } from '@tanstack/vue-query'
import { onScopeDispose } from 'vue'
import { type RouteLocationNormalized, useRouter } from 'vue-router'

import {
	instanceDetailQueryOptions,
	instanceLinkedProjectQueryOptions,
} from '@/features/instances/queries'

import {
	browseTagsQueryOptions,
	installedProjectIdsQueryOptions,
	readQueryString,
} from './queries'

export function useBrowseRoutePrefetch() {
	const router = useRouter()
	const queryClient = useQueryClient()

	const ensure = queryClient.ensureQueryData.bind(queryClient)

	function quietly<T>(promise: Promise<T>) {
		return promise.catch(() => undefined)
	}

	async function prefetchInstance(instanceId: string, fromWorlds: boolean) {
		const [instance] = await Promise.all([
			instanceId ? quietly(ensure(instanceDetailQueryOptions(instanceId))) : undefined,
			quietly(ensure(installedProjectIdsQueryOptions(instanceId, fromWorlds))),
		])
		const linkedProjectId = instance?.link?.project_id
		if (linkedProjectId) {
			await quietly(ensure(instanceLinkedProjectQueryOptions(linkedProjectId)))
		}
	}

	async function prefetch(to: RouteLocationNormalized) {
		if (!to.path.startsWith('/browse/')) return
		await Promise.all([
			quietly(ensure(browseTagsQueryOptions())),
			prefetchInstance(
				readQueryString(to.query.i) ?? '',
				readQueryString(to.query.from) === 'worlds',
			),
		])
	}

	let pendingPrefetch: Promise<void> | undefined
	const cleanups = [
		router.beforeEach((to) => {
			pendingPrefetch = prefetch(to)
		}),
		router.beforeResolve(() => pendingPrefetch),
	]

	onScopeDispose(() => cleanups.forEach((cleanup) => cleanup()))
}
