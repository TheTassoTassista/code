import type { Labrinth } from '@modrinth/api-client'
import type { ComputedRef, Ref } from 'vue'

export type AppearanceTheme = Labrinth.Users.v3.Theme
export type AppearanceThemeSelection = AppearanceTheme | 'system'
export type AppearanceRef<T> = Ref<T> | ComputedRef<T>
export type AppearanceSetter<T> = (value: T) => void | Promise<void>

export interface WritableAppearanceSetting<T> {
	value: AppearanceRef<T>
	set: AppearanceSetter<T>
}
