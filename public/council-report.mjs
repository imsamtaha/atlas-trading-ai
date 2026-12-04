const unitMetrics = ['oos_mean', 'baseline_oos', 'train_mean', 'calibration_error'];
const identifier = /^[a-z0-9][a-z0-9_.-]{0,79}$/i;
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/;

export function normalizeCouncilReport(input) {
  if (input?.schema_version !== 1 || input.training_environment !== 'OFFLINE_RESEARCH' ||
      input.illustrative_model !== true || input.broker_execution_allowed !== false ||
      input.council_weight_activation !== false || !['SHADOW_REVIEW', 'REJECTED'].includes(input.status) ||
      !['run_id', 'agent', 'model_version'].every(key => typeof input[key] === 'string' && identifier.test(input[key])) ||
      typeof input.generated_at !== 'string' || !timestamp.test(input.generated_at)) return null;

  const date = new Date(input.generated_at);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== input.generated_at.slice(0, 19)) return null;
  const metrics = input.metrics;
  if (!metrics || !unitMetrics.every(key => Number.isFinite(metrics[key]) && metrics[key] >= 0 && metrics[key] <= 1) ||
      !Number.isFinite(metrics.stability) || metrics.stability < 0) return null;

  return {
    runId: input.run_id, agent: input.agent, version: input.model_version,
    finishedAt: date.toISOString(), status: input.status,
    accuracy: metrics.oos_mean, baseline: metrics.baseline_oos,
    stability: metrics.stability, calibration: metrics.calibration_error,
  };
}
