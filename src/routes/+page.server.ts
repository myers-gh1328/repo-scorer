import type { PageServerLoad } from './$types';
import { readRepoConfig } from '#lib/server/repoConfig.js';
import { storage } from '#lib/server/storage.js';
import { evaluationModeDefinition, listEvaluationModes, parseEvaluationMode, readEvaluationRubric } from '#lib/evaluationModes.js';
import { readAppSettings } from '#lib/server/appSettings.js';
import { localProfileKey, type RepoConfig } from '#lib/types.js';

export const load: PageServerLoad = async ({ url }) => {
  const mode = parseEvaluationMode(url.searchParams.get('mode'));
  const repos: RepoConfig[] = await readRepoConfig();
  const scores = storage().getScoresStore(mode);
  const scoreHistory = storage().getScoreHistoryStore(mode);

  const { definition: rubricDefinition } = await readEvaluationRubric(mode);
  const rubric = {
    version: rubricDefinition.version,
    totalScore: rubricDefinition.totalScore,
    categories: rubricDefinition.categories,
    bands: rubricDefinition.bands,
    categoryLabels: rubricDefinition.categoryLabels
  };

  const { localModelTier } = await readAppSettings();
  const localProfile = rubricDefinition.profiles?.find(profile => profile.key === localProfileKey(localModelTier));

  return {
    repos,
    scores,
    scoreHistory,
    rubric,
    mode,
    modeDefinition: evaluationModeDefinition(mode),
    modes: listEvaluationModes(),
    localProfile: localProfile ? { key: localProfile.key, label: localProfile.label } : null
  };
};
