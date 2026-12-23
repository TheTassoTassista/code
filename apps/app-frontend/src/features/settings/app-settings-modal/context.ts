import { createContext } from '@icarus/ui'

export interface AppSettingsModalContext {
	close: () => boolean
}

export const [injectAppSettingsModal, provideAppSettingsModal] =
	createContext<AppSettingsModalContext>('AppSettingsModal', 'appSettingsModal')
