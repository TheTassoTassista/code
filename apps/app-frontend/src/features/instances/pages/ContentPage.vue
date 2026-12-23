<template>
	<ReadyTransition :pending="loading">
		<ContentPageLayout :highlighted-item-id="highlightedItemId">
			<template #modals="{ switchVersion }">
				<SyncedContentModal ref="syncedContentModal" />
				<UnknownFileWarningModal
					ref="unknownFileWarningModal"
					mode="mod"
					:file-name="unknownFileName"
					:offer-sandbox="offerSandbox"
					@cancel="resolveUnknownFileWarning(false)"
					@continue="handleUnknownFileContinue"
					@sandbox="handleUnknownFileSandbox"
				/>
				<ManagedContentModal
					ref="managedContentModal"
					:header="managedContentModalHeader"
					:source-name="managed?.card.manager.name"
					:source-icon-url="managed?.card.manager.iconUrl"
					:enable-toggle="!isServerInstance"
					:action-disabled="isBlocking || isInstanceBusy"
					override-files
					:get-overflow-options="menu"
					:switch-version="isServerInstance ? undefined : switchVersion"
					@update:enabled="(item, enabled) => setEnabled([item], enabled)"
					@bulk:enable="(items) => setEnabled(items, true)"
					@bulk:disable="(items) => setEnabled(items, false)"
				/>
				<ExportModal
					v-if="installedItems.length > 0"
					ref="exportModal"
					:instance="instance"
				/>
			</template>
		</ContentPageLayout>
	</ReadyTransition>
</template>

<script setup lang="ts">
import {
	ContentPageLayout,
	ManagedContentModal,
	provideContentManager,
	ReadyTransition,
	UnknownFileWarningModal,
} from '@modrinth/ui'
import { ref } from 'vue'

import ExportModal from '@/components/ui/ExportModal.vue'
import SyncedContentModal from '@/components/ui/instance/SyncedContentModal.vue'
import { useInstanceContentManager } from '@/features/instances/content/use-instance-content-manager'

const {
	context,
	instance,
	installedItems,
	loading,
	highlightedItemId,
	isInstanceBusy,
	isServerInstance,
	isBlocking,
	syncedContentModal,
	managedContentModal,
	managedState,
	setEnabled,
	upload,
	menu,
} = useInstanceContentManager()

provideContentManager(context)

const { managed, managedContentModalHeader } = managedState

const {
	unknownFileWarningModal,
	unknownFileName,
	offerSandbox,
	resolveUnknownFileWarning,
	handleUnknownFileContinue,
	handleUnknownFileSandbox,
} = upload

const exportModal = ref(null)
</script>
