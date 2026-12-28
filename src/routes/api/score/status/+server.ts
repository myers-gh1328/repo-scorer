import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { getScoringJobs } from '#lib/server/scoreConcurrency.js';
import { parseEvaluationMode } from '#lib/evaluationModes.js';

export const GET: RequestHandler = async ({ url }) => {
	const modeParam = url.searchParams.get('mode');
	const mode = parseMode(modeParam);
	return Response.json({ jobs: getScoringJobs(mode) });
};

function parseMode(value: unknown) {
	try {
		return parseEvaluationMode(value);
	} catch (cause) {
		throw error(400, cause instanceof Error ? cause.message : 'Unsupported evaluation mode');
	}
}
