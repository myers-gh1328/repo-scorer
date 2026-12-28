import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { clearStaleScoringJobs } from '#lib/server/scoreConcurrency.js';
import { parseEvaluationMode } from '#lib/evaluationModes.js';

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json().catch(() => null);
	const mode = parseMode(body?.mode);
	return Response.json({ cleared: clearStaleScoringJobs(mode) });
};

function parseMode(value: unknown) {
	try {
		return parseEvaluationMode(value);
	} catch (cause) {
		throw error(400, cause instanceof Error ? cause.message : 'Unsupported evaluation mode');
	}
}
