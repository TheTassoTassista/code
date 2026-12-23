import { useAppQueryClient } from '~/composables/query-client'
import { createServerModrinthClient } from '~/helpers/server-api-client'

export default defineNuxtRouteMiddleware(async (to) => {
	const userParam = to.params.user ?? to.params.id
	const userId = Array.isArray(userParam) ? userParam[0] : userParam

	if (!to.path.startsWith('/user/') || !userId) {
		return
	}

	const queryClient = useAppQueryClient()
	const authToken = useCookie('auth-token')
	const client = createServerModrinthClient(useRuntimeConfig(), {
		authToken: authToken.value || undefined,
	})

	try {
		const user = await queryClient.fetchQuery({
			queryKey: ['user', userId],
			queryFn: () => client.labrinth.users_v3.get(userId),
			staleTime: 30_000,
		})

		if (!user) return

		if (user.username !== userId) {
			const remainder = to.path.split('/').slice(3).filter(Boolean).join('/')

			return navigateTo(
				{
					path: `/user/${user.username}${remainder ? `/${remainder}` : ''}`,
					query: to.query,
					hash: to.hash,
				},
				{ redirectCode: 301 },
			)
		}
	} catch {
		// Let the page handle 404s and other errors
	}
})
