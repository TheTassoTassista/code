import { invoke } from '@tauri-apps/api/core'

export function getInstallJobSupportDetails(jobId: string): Promise<string> {
	return invoke('plugin:install|install_job_support_details', { jobId })
}
