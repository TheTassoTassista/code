import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { readQueryString } from './queries'
import { useBrowseBreadcrumbs } from './use-browse-breadcrumbs'
import { useInstanceBrowseTarget } from './use-instance-browse-target'

export type AppBrowseTargets = ReturnType<typeof useAppBrowseTargets>

export function useAppBrowseTargets() {
	const route = useRoute()
	const router = useRouter()

	const active = computed(() => route.path.startsWith('/browse/'))
	const projectType = ref(String(route.params.projectType ?? ''))
	const isFromWorlds = computed(() => readQueryString(route.query.from) === 'worlds')

	const instanceTarget = useInstanceBrowseTarget({ projectType, isFromWorlds })

	useBrowseBreadcrumbs({ instance: instanceTarget.instance })

	if (isFromWorlds.value && route.params.projectType !== 'server') {
		void router.replace({ path: '/browse/server', query: route.query })
	}

	watch(
		() => route.params.projectType,
		(next) => {
			if (!active.value) return
			const type = String(next ?? '')
			if (type) projectType.value = type
		},
	)

	return {
		active,
		projectType,
		isFromWorlds,
		instanceTarget,
	}
}
