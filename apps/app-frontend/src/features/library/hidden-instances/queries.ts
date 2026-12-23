import { getHiddenInstanceIds } from '@/platform/app-lib/hidden-instances/commands'

export const hiddenInstanceIdsKey = ['hidden-instances'] as const

export const hiddenInstanceIdsQueryOptions = {
	networkMode: 'always' as const,
	queryKey: hiddenInstanceIdsKey,
	queryFn: getHiddenInstanceIds,
	staleTime: Infinity,
}
