import type { IconConfig } from '@modrinth/api-client'
import type { AbstractWebNotificationManager } from '@modrinth/ui'

import { provideDebugInfoExports } from '@/features/debug-info/context'
import { createDebugInfoExports } from '@/features/debug-info/debug-info-exports'
import {
	createManagedContentModalMemory,
	provideManagedContentModalMemory,
} from '@/features/instances/content/managed-content-modal-memory'
import { setupInstanceActionsProvider } from '@/features/instances/instance-actions/context'

import type { AppEvents } from './app-events'
import { setupOnboardingChecklistProvider } from './onboarding-checklist'
import { setupCreationModal } from './setup/creation-modal'
import { setupFileDropProvider } from './setup/file-drop'
import { setupFilePickerProvider } from './setup/file-picker'
import { setupImageViewerEditorProvider } from './setup/image-viewer-editor'
import { setupInstanceImportProvider } from './setup/instance-import'
import { setupTagsProvider } from './setup/tags'

export function setupProviders(
	notificationManager: AbstractWebNotificationManager,
	appEvents: AppEvents,
	getGeneratedIconConfig?: (iconPath: string) => IconConfig | null,
) {
	const tags = setupTagsProvider(notificationManager)
	setupFileDropProvider()
	setupFilePickerProvider()
	setupImageViewerEditorProvider()
	setupInstanceImportProvider(notificationManager)
	const onboardingChecklist = setupOnboardingChecklistProvider(appEvents)
	setupInstanceActionsProvider()
	provideDebugInfoExports(createDebugInfoExports())
	provideManagedContentModalMemory(createManagedContentModalMemory())

	return {
		...setupCreationModal(notificationManager, getGeneratedIconConfig),
		onboardingChecklist,
		tags,
	}
}
