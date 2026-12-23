<script setup lang="ts">
import Toggle from '#ui/components/base/Toggle.vue'
import { useVIntl } from '#ui/composables'

import AppearanceSettingsThemeSelector from './components/appearance-settings-theme-selector.vue'
import AppearanceSettingRow from './components/AppearanceSettingRow.vue'
import AppearanceZoomControl from './components/AppearanceZoomControl.vue'
import { appearanceSettingsMessages as messages } from './messages'
import { injectAppearanceSettings } from './providers'

const appearance = injectAppearanceSettings()
const { formatMessage } = useVIntl()

const theme = appearance.theme
const currentTheme = theme.current
const themeOptions = theme.options
const systemTheme = theme.system
const preferredDarkTheme = theme.preferredDark
const zoom = appearance.zoom
const zoomEnabled = zoom?.enabled
const advancedRendering = appearance.advancedRendering.value
const nativeDecorations = appearance.nativeDecorations
const nativeDecorationsValue = nativeDecorations?.value
</script>

<template>
	<div>
		<section>
			<div class="flex flex-col gap-1">
				<h2 class="m-0 text-xl font-semibold text-contrast">
					{{ formatMessage(messages.colorThemeTitle) }}
				</h2>
				<p class="m-0 text-secondary">
					{{ formatMessage(messages.colorThemeDescription) }}
				</p>
			</div>

			<AppearanceSettingsThemeSelector
				class="mt-4"
				:aria-label="formatMessage(messages.colorThemeTitle)"
				:model-value="currentTheme"
				:theme-options="themeOptions"
				:system-theme-color="systemTheme"
				:preferred-dark-theme="preferredDarkTheme"
				@update:model-value="theme.update"
			/>
		</section>

		<div class="mt-8 border-0 border-t border-divider pt-6">
			<div class="flex flex-col gap-6">
				<AppearanceSettingRow
					v-if="zoom && zoomEnabled"
					control-id="app-zoom"
					title="Zoom"
					description="Adjust the size of the app interface. Changes are applied after 1s to avoid the UI jumping around."
				>
					<template #default="{ labelledBy }">
						<AppearanceZoomControl
							id="app-zoom"
							:model-value="zoom.value.value"
							:aria-labelledby="labelledBy"
							@update:model-value="zoom.update"
						/>
					</template>
				</AppearanceSettingRow>

				<AppearanceSettingRow
					control-id="advanced-rendering"
					:title="formatMessage(messages.advancedRenderingTitle)"
					:description="formatMessage(messages.advancedRenderingDescription)"
				>
					<template #default="{ labelledBy }">
						<Toggle
							id="advanced-rendering"
							:model-value="advancedRendering"
							:aria-labelledby="labelledBy"
							@update:model-value="appearance.advancedRendering.update"
						/>
					</template>
				</AppearanceSettingRow>

				<AppearanceSettingRow
					v-if="nativeDecorations"
					control-id="native-decorations"
					:title="formatMessage(messages.nativeDecorationsTitle)"
					:description="formatMessage(messages.nativeDecorationsDescription)"
				>
					<template #default="{ labelledBy }">
						<Toggle
							id="native-decorations"
							:model-value="nativeDecorationsValue ?? false"
							:aria-labelledby="labelledBy"
							@update:model-value="nativeDecorations.update"
						/>
					</template>
				</AppearanceSettingRow>
			</div>
		</div>
	</div>
</template>
