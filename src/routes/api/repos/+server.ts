import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import {
	discoverRepos,
	isGitRepo,
	normalizeRepoName,
	readRepoConfig,
	writeRepoConfig
} from '#lib/server/repoConfig.js';

export const GET: RequestHandler = async () => {
	const [configured, discovered] = await Promise.all([readRepoConfig(), discoverRepos()]);
	return Response.json({ configured, discovered });
};

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	const action = body?.action;
	const path = typeof body?.path === 'string' ? body.path.trim() : '';
	const explicitName = typeof body?.name === 'string' ? body.name.trim() : '';

	if (!path) {
		throw error(400, 'Repo path is required');
	}

	const repos = await readRepoConfig();

	if (action === 'remove') {
		await writeRepoConfig(repos.filter(repo => repo.path !== path));
		return Response.json({ configured: await readRepoConfig() });
	}

	if (action === 'setExport') {
		const allowPlanExport = Boolean(body?.allowPlanExport);
		const repo = repos.find(repo => repo.path === path);
		if (!repo) {
			throw error(400, 'Repo is not configured');
		}
		await writeRepoConfig(repos.map(repo => repo.path === path ? { ...repo, allowPlanExport } : repo));
		return Response.json({ configured: await readRepoConfig() });
	}

	if (action !== 'add') {
		throw error(400, 'Unsupported repo action');
	}

	if (!(await isGitRepo(path))) {
		throw error(400, 'Path must be an existing Git repository');
	}

	const name = explicitName || normalizeRepoName(path);
	if (!name) {
		throw error(400, 'Repo name is required');
	}
	if (repos.some(repo => repo.path === path)) {
		throw error(400, 'Repo is already configured');
	}
	if (repos.some(repo => repo.name === name)) {
		throw error(400, `Repo name "${name}" is already configured`);
	}

	repos.push({ name, path, allowPlanExport: false });
	await writeRepoConfig(repos);
	return Response.json({ configured: await readRepoConfig() });
};

