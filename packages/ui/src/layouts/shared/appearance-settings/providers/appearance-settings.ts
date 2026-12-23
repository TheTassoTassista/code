import { createContext } from '#ui/providers/create-context'

import type {
	AppearanceRef,
	AppearanceSetter,
	AppearanceTheme,
	AppearanceThemeSelection,
	WritableAppearanceSetting,
} from '../types'

interface AppearanceSetting<T> {
	value: AppearanceRef<T>
	update: AppearanceSetter<T>
}

interface ThemeSettings {
	current: AppearanceRef<AppearanceThemeSelection>
	options: AppearanceRef<readonly AppearanceThemeSelection[]>
	system: AppearanceRef<AppearanceTheme>
	preferredDark: AppearanceRef<AppearanceTheme>
	update: AppearanceSetter<AppearanceThemeSelection>
}

export interface AppearanceSettingsContext {
	theme: ThemeSettings
	advancedRendering: AppearanceSetting<boolean>
	zoom?: AppearanceSetting<number> & { enabled: AppearanceRef<boolean> }
	nativeDecorations?: AppearanceSetting<boolean>
}

export interface AppearanceSettingsProviderOptions {
	theme: {
		current: AppearanceRef<AppearanceThemeSelection>
		options: AppearanceRef<readonly AppearanceThemeSelection[]>
		system: AppearanceRef<AppearanceTheme>
		preferredDark: AppearanceRef<AppearanceTheme>
		set: AppearanceSetter<AppearanceThemeSelection>
	}
	advancedRendering: WritableAppearanceSetting<boolean>
	zoom?: WritableAppearanceSetting<number> & { enabled: AppearanceRef<boolean> }
	nativeDecorations?: WritableAppearanceSetting<boolean>
}

const [injectAppearanceSettings, provideAppearanceSettingsContext] =
	createContext<AppearanceSettingsContext>('AppearanceSettingsLayout', 'appearanceSettings')

export { injectAppearanceSettings }

function createSetting<T>(setting: WritableAppearanceSetting<T>): AppearanceSetting<T> {
	return {
		value: setting.value,
		update: setting.set,
	}
}

export function provideAppearanceSettings(
	options: AppearanceSettingsProviderOptions,
): AppearanceSettingsContext {
	const context: AppearanceSettingsContext = {
		theme: {
			current: options.theme.current,
			options: options.theme.options,
			system: options.theme.system,
			preferredDark: options.theme.preferredDark,
			update: options.theme.set,
		},
		advancedRendering: createSetting(options.advancedRendering),
		zoom: options.zoom
			? {
					...createSetting(options.zoom),
					enabled: options.zoom.enabled,
				}
			: undefined,
		nativeDecorations: options.nativeDecorations
			? createSetting(options.nativeDecorations)
			: undefined,
	}

	return provideAppearanceSettingsContext(context)
}
