import { AbstractModule } from '../../../core/abstract-module'
import type { Labrinth } from '../types'

export class LabrinthProjectsV3Module extends AbstractModule {
	public getModuleID(): string {
		return 'labrinth_projects_v3'
	}

	/**
	 * Get content disclosures for a project
	 *
	 * @param id - Project ID or slug
	 * @returns Promise resolving to the project's disclosures
	 *
	 * @example
	 * ```typescript
	 * const { disclosures } = await client.labrinth.projects_v3.getDisclosures('sodium')
	 * ```
	 */
	public async getDisclosures(id: string): Promise<Labrinth.Projects.v3.GetProjectDisclosures> {
		return this.client.request<Labrinth.Projects.v3.GetProjectDisclosures>(
			`/project/${id}/disclosures`,
			{
				api: 'labrinth',
				version: 3,
				method: 'GET',
			},
		)
	}
}
