import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { normalizeBaseUrl, readAppSettings, llmApiKeyFor, writeAppSettings } from '#lib/server/appSettings.js';
import { llmRequestHeaders } from '#lib/llmClient.js';
import { DEFAULT_MODEL_ID, blockedModelMessage, isBlockedModelId, isKnownModelId } from '#lib/modelCatalog.js';

export const GET: RequestHandler = async () => {
	return Response.json(await readAppSettings());
};

export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = await request.json().catch(() => null);
	const llmBaseUrl = typeof body?.llmBaseUrl === 'string'
		? body.llmBaseUrl
		: typeof body?.mlxBaseUrl === 'string'
			? body.mlxBaseUrl
			: '';
	const llmModel = typeof body?.llmModel === 'string'
		? body.llmModel
		: typeof body?.mlxModel === 'string'
			? body.mlxModel
			: DEFAULT_MODEL_ID;
	const aiTooling = typeof body?.aiTooling === 'string' ? body.aiTooling : 'generic';
	const useJsonSchema = Boolean(body?.useJsonSchema);
	const localModelTier = typeof body?.localModelTier === 'string' ? body.localModelTier : undefined;
	const llmContextTokens = typeof body?.llmContextTokens === 'number' || typeof body?.llmContextTokens === 'string'
		? body.llmContextTokens
		: null;

	try {
		await assertModelAllowedByServer(llmBaseUrl, llmModel, fetch);
		return Response.json(await writeAppSettings({ llmBaseUrl, llmModel, aiTooling, useJsonSchema, localModelTier, llmContextTokens }));
	} catch (e) {
		const msg = e instanceof Error ? e.message : String(e);
		throw error(400, msg);
	}
};

async function assertModelAllowedByServer(baseUrlValue: string, model: string, fetch: typeof globalThis.fetch): Promise<void> {
	const normalizedModel = model.trim() || DEFAULT_MODEL_ID;
	if (isBlockedModelId(normalizedModel)) {
		throw new Error(blockedModelMessage(normalizedModel));
	}
	if (isKnownModelId(normalizedModel)) {
		return;
	}
	const baseUrl = normalizeBaseUrl(baseUrlValue);
	const response = await fetch(`${baseUrl}/v1/models`, { headers: llmRequestHeaders(await llmApiKeyFor(baseUrl)) });
	if (!response.ok) {
		throw new Error(`Could not validate model list: LLM server returned ${response.status}`);
	}
	const body = await response.json().catch(() => null) as { data?: Array<{ id?: unknown }> } | null;
	const discovered = body?.data
		?.map(item => item.id)
		.filter((id): id is string => typeof id === 'string' && !isBlockedModelId(id)) ?? [];
	if (!discovered.includes(normalizedModel)) {
		throw new Error(`Model "${normalizedModel}" was not reported by the configured LLM server`);
	}
}
