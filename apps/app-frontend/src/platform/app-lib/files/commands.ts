import { invoke } from '@tauri-apps/api/core'

export interface LocalFileInfo {
	name: string
	size: number
}

export function getLocalFileInfo(path: string): Promise<LocalFileInfo> {
	return invoke('plugin:files|file_local_info', { path })
}
