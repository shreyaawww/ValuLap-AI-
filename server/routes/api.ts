import { Router, Request, Response } from 'express';
import { ColumnMapping } from '../../shared/types';
import { validateLaptopInput } from '../../shared/validation';
import { generateCsvTemplate, validateAndNormalizeDataset } from '../ml/csv';
import { generateAssistantReply } from '../services/assistantService';
import {
  clearRealArtifact,
  compareTwoLaptops,
  generateDepreciationCurve,
  getModelMetrics,
  getModelStatus,
  predictLaptopValue,
  saveRealArtifact,
  trainRegressionPipeline,
} from '../services/modelService';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'valulap-ai-api',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/model/status', (_req: Request, res: Response) => {
  res.json(getModelStatus());
});

apiRouter.get('/model/metrics', (_req: Request, res: Response) => {
  res.json(getModelMetrics());
});

apiRouter.post('/model/reset-demo', (_req: Request, res: Response) => {
  clearRealArtifact();
  res.json({
    ok: true,
    status: getModelStatus(),
    metrics: getModelMetrics(),
  });
});

apiRouter.get('/dataset/template', (_req: Request, res: Response) => {
  const csv = generateCsvTemplate();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="valulap-ai-dataset-template.csv"');
  res.send(csv);
});

apiRouter.post('/dataset/validate', (req: Request, res: Response) => {
  const { csvText, mapping } = req.body ?? {};
  if (typeof csvText !== 'string' || csvText.trim().length === 0) {
    res.status(400).json({ error: 'Provide non-empty CSV text for validation.' });
    return;
  }

  const cleanMapping: ColumnMapping | undefined =
    mapping && typeof mapping === 'object' ? mapping : undefined;

  const { report, priceTypeBreakdown } = validateAndNormalizeDataset(csvText, cleanMapping);
  res.json({ report, priceTypeBreakdown });
});

apiRouter.post('/model/train', (req: Request, res: Response) => {
  const { csvText, mapping, datasetDescription } = req.body ?? {};
  if (typeof csvText !== 'string' || csvText.trim().length === 0) {
    res.status(400).json({ error: 'Provide valid CSV dataset content before training.' });
    return;
  }

  const cleanMapping: ColumnMapping | undefined =
    mapping && typeof mapping === 'object' ? mapping : undefined;

  const { report, rows, priceTypeBreakdown } = validateAndNormalizeDataset(csvText, cleanMapping);
  if (!report.valid || rows.length < 15) {
    res.status(422).json({
      error: report.errors[0] || 'Dataset validation failed.',
      report,
    });
    return;
  }

  const description =
    typeof datasetDescription === 'string' && datasetDescription.trim()
      ? datasetDescription.trim().slice(0, 140)
      : `Uploaded CSV dataset (${rows.length} validated records)`;

  const artifact = trainRegressionPipeline(rows, {
    isDemoMode: false,
    datasetDescription: description,
    priceTypeBreakdown,
  });

  saveRealArtifact(artifact);

  res.json({
    ok: true,
    report,
    status: getModelStatus(),
    metrics: getModelMetrics(),
  });
});

apiRouter.post('/predict', (req: Request, res: Response) => {
  const validation = validateLaptopInput(req.body ?? {});
  if (!validation.valid || !validation.sanitized) {
    res.status(400).json({
      error: 'Invalid laptop specification input.',
      fieldErrors: validation.errors,
    });
    return;
  }

  const result = predictLaptopValue(validation.sanitized);
  res.json(result);
});

apiRouter.post('/compare', (req: Request, res: Response) => {
  const { laptopA, laptopB } = req.body ?? {};
  const valA = validateLaptopInput(laptopA ?? {});
  const valB = validateLaptopInput(laptopB ?? {});

  if (!valA.valid || !valA.sanitized || !valB.valid || !valB.sanitized) {
    res.status(400).json({
      error: 'Both Laptop A and Laptop B require valid specifications.',
      errorsA: valA.errors,
      errorsB: valB.errors,
    });
    return;
  }

  const result = compareTwoLaptops(valA.sanitized, valB.sanitized);
  res.json(result);
});

apiRouter.post('/depreciation', (req: Request, res: Response) => {
  const validation = validateLaptopInput({
    ...(req.body ?? {}),
    ageYears: req.body?.ageYears ?? 1,
  });

  if (!validation.valid || !validation.sanitized) {
    res.status(400).json({
      error: 'Invalid laptop configuration for depreciation analysis.',
      fieldErrors: validation.errors,
    });
    return;
  }

  const result = generateDepreciationCurve(validation.sanitized);
  res.json(result);
});

apiRouter.post('/assistant', async (req: Request, res: Response) => {
  const { message, history, laptopContext } = req.body ?? {};
  if (typeof message !== 'string' || message.trim().length === 0) {
    res.status(400).json({ error: 'Message cannot be empty.' });
    return;
  }

  const safeMessage = message.trim().slice(0, 2000);
  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string'
        )
        .slice(-10)
    : [];

  const result = await generateAssistantReply({
    message: safeMessage,
    history: safeHistory,
    laptopContext: laptopContext ?? null,
  });

  res.json(result);
});
