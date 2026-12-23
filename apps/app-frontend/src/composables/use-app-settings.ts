import { reactive } from 'vue'

export const DEFAULT_FEATURE_FLAGS = {
	project_background: false,
	page_path: false,
	show_version_environment_column: false,
	server_ram_as_bytes_always_on: false,
	always_show_app_controls: false,
	i18n_debug: false,
	sandbox_install_ctas: false,
	app_zoom: false,
	use_local_youtube_embeds: false,
	filter_sidebar_redesign: true,
	project_sidebar_redesign: false,
}

export type FeatureFlag = keyof typeof DEFAULT_FEATURE_FLAGS
type FeatureFlags = Record<FeatureFlag, boolean>

const featureFlags = reactive<FeatureFlags>({ ...DEFAULT_FEATURE_FLAGS })

function getFeatureFlag(key: FeatureFlag): boolean {
	return featureFlags[key] ?? DEFAULT_FEATURE_FLAGS[key]
}

const appSettings = reactive({
	showJumpIn: true,
	alwaysShowCopyDetails: false,
	hideInstalledModpacks: false,
	advancedFiltersCollapsed: true,
	dismissedPhotosensitivityFilterWarning: false,
	refocusOnGameClose: false,
	compactInstanceCards: false,
	showPlayTime: true,
	warnOnUnknownModpacks: true,
	skipNonEssentialWarnings: false,
	hideNametagSkinsPage: false,
	toggleSidebar: false,
	showFilesTabInInstances: true,
	showWorldsTabInInstances: true,
	showScreenshotsTabInInstances: false,
	showSkinSelectorInSidebar: true,
	nativeDecorations: false,
	appZoom: 100,
	devMode: false,
	featureFlags,
	getFeatureFlag,
})

export function useAppSettings() {
	return appSettings
}
