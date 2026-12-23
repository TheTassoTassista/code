import { computed, ref, toValue } from 'vue'

import { injectAppBackup } from '#ui/providers'

export function useInlineBackup() {
	const appBackup = injectAppBackup(null)
	const isBackingUp = ref(false)
	const backupFailed = ref(false)
	const backupComplete = ref(false)

	async function startBackup() {
		if (!appBackup || isBackingUp.value) return

		isBackingUp.value = true
		backupFailed.value = false
		backupComplete.value = false
		try {
			await appBackup.createBackup()
			backupComplete.value = true
		} catch {
			backupFailed.value = true
		} finally {
			isBackingUp.value = false
		}
	}

	return {
		available: computed(() => !!appBackup && (toValue(appBackup.available) ?? true)),
		isBackingUp,
		backupFailed,
		backupComplete,
		startBackup,
	}
}
