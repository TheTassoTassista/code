export default defineNuxtRouteMiddleware((to) => {
	if (/^\/(mods|modpacks|plugins|datapacks|resourcepacks|shaders)(\/|$)/.test(to.path)) {
		const target = '/discover' + to.fullPath
		return navigateTo(target, { redirectCode: 301 })
	}
})
