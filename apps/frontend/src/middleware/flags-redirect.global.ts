export default defineNuxtRouteMiddleware((to) => {
	if (/^\/flags(\/|$)/.test(to.path)) {
		const target = to.fullPath.replace('/flags', '/settings/flags')
		return navigateTo(target, { redirectCode: 301 })
	}
})
