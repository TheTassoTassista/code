import { AbstractModule } from '../../../core/abstract-module'
import type { Labrinth } from '../types'

export class LabrinthUsersV3Module extends AbstractModule {
	public getModuleID(): string {
		return 'labrinth_users_v3'
	}

	/**
	 * Get a user by ID or username
	 *
	 * @param idOrUsername - The user's ID or username
	 * @returns Promise resolving to the user data
	 *
	 * GET /v3/user/{id}
	 */
	public async get(idOrUsername: string): Promise<Labrinth.Users.v3.User> {
		return this.client.request<Labrinth.Users.v3.User>(
			`/user/${encodeURIComponent(idOrUsername)}`,
			{
				api: 'labrinth',
				version: 3,
				method: 'GET',
			},
		)
	}
}
