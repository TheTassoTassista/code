export default defineNuxtRouteMiddleware((to) => {
	if (/^\/servers(\/|$)/.test(to.path)) {
		const target = to.fullPath.replace('/servers', '/hosting')
		return navigateTo(target, { redirectCode: 301 })
	}
})
