import type { PageServerLoad } from './$types';
import { KNOWN_MODEL_IDS } from '#lib/modelCatalog.js';
import { readAppSettings } from '#lib/server/appSettings.js';
import { discoverRepos, readRepoConfig } from '#lib/server/repoConfig.js';

export const load: PageServerLoad = async () => {
	const [configured, discovered, settings] = await Promise.all([
		readRepoConfig(),
		discoverRepos(),
		readAppSettings()
	]);
	return { configured, discovered, settings, models: KNOWN_MODEL_IDS };
};
