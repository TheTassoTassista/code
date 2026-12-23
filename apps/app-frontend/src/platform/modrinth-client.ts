import { TauriModrinthClient, VerboseLoggingFeature } from '@icarus/api-client'
import { getVersion } from '@tauri-apps/api/app'

import { config } from '@/config'

export function createAppClient(): TauriModrinthClient {
	const appVersion = getVersion()

	return new TauriModrinthClient({
		userAgent: async () => `icarus-launcher/${await appVersion}`,
		labrinthBaseUrl: config.labrinthBaseUrl,
		features: [new VerboseLoggingFeature()],
	})
}
