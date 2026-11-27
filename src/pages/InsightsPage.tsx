import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  ColumnMapping,
  DatasetValidationReport,
  ModelMetricsResponse,
  OPTIONAL_DATASET_COLUMNS,
  REQUIRED_DATASET_COLUMNS,
} from '../../shared/types';
import { formatInr } from '../../shared/validation';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  createLaptopIntakeGoogleForm,
  CreatedFormResource,
  downloadDriveFileAsCsv,
  DriveDatasetFile,
  listDriveDatasetFiles,
  readGoogleFormResponses,
  readGoogleSheetAsCsv,
} from '../lib/workspaceApi';
import { DemoModeNotice } from '../components/DemoModeNotice';
import { EmptyStateIllustration } from '../components/LaptopIllustration';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { ConfirmActionModal } from '../components/ConfirmActionModal';

export function InsightsPage() {
  const { accessToken, isConnected, isSigningIn, connectWorkspace } = useWorkspace();

  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [showDemoPreview, setShowDemoPreview] = useState(false);

  // Dataset upload & mapping state
  const [csvText, setCsvText] = useState('');
  const [datasetDescription, setDatasetDescription] = useState('');
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [validationReport, setValidationReport] = useState<DatasetValidationReport | null>(null);
  const [priceTypeBreakdown, setPriceTypeBreakdown] = useState<Record<string, number>>({});
  const [validating, setValidating] = useState(false);
  const [training, setTraining] = useState(false);
  const [trainError, setTrainError] = useState<string | null>(null);
  const [trainSuccess, setTrainSuccess] = useState<string | null>(null);

  // Google Workspace Drive / Sheets / Forms state
  const [driveFiles, setDriveFiles] = useState<DriveDatasetFile[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [sheetIdInput, setSheetIdInput] = useState('');
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [formIdInput, setFormIdInput] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);
  const [confirmCreateFormOpen, setConfirmCreateFormOpen] = useState(false);
  const [creatingForm, setCreatingForm] = useState(false);
  const [createdForm, setCreatedForm] = useState<CreatedFormResource | null>(null);
  const [workspaceStatusMsg, setWorkspaceStatusMsg] = useState<string | null>(null);
  const [workspaceErrorMsg, setWorkspaceErrorMsg] = useState<string | null>(null);

  const fetchMetrics = async () => {
    setLoadingMetrics(true);
    try {
      const res = await fetch('/api/model/metrics');
      const data = (await res.json()) as ModelMetricsResponse;
      setMetrics(data);
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const runValidation = async (rawCsv: string, customMap?: ColumnMapping) => {
    setValidating(true);
    setTrainError(null);
    setTrainSuccess(null);
    try {
      const res = await fetch('/api/dataset/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText: rawCsv, mapping: customMap }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'CSV validation failed.');
      }
      const rep = data.report as DatasetValidationReport;
      setValidationReport(rep);
      setPriceTypeBreakdown(data.priceTypeBreakdown || {});
      if (!customMap) {
        setMapping(rep.suggestedMapping);
      }
    } catch (err) {
      setTrainError(err instanceof Error ? err.message : 'Unable to validate CSV.');
    } finally {
      setValidating(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setDatasetDescription(file.name);
    await runValidation(text);
  };

  const handleMappingChange = async (targetField: string, csvHeader: string) => {
    const next = { ...mapping, [targetField]: csvHeader };
    setMapping(next);
    if (csvText.trim()) {
      await runValidation(csvText, next);
    }
  };

  const handleTrainModel = async () => {
    if (!csvText.trim()) return;
    setTraining(true);
    setTrainError(null);
    setTrainSuccess(null);
    try {
      const res = await fetch('/api/model/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvText,
          mapping,
          datasetDescription: datasetDescription || 'Uploaded CSV resale dataset',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Training failed.');
      }
      setMetrics(data.metrics as ModelMetricsResponse);
      setShowDemoPreview(false);
      setTrainSuccess(
        `Model trained successfully (${data.metrics.selectedAlgorithm}). Predictions across the app now use your trained dataset model.`
      );
    } catch (err) {
      setTrainError(err instanceof Error ? err.message : 'Unable to train model.');
    } finally {
      setTraining(false);
    }
  };

  const handleResetToDemo = async () => {
    const res = await fetch('/api/model/reset-demo', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setMetrics(data.metrics);
      setTrainSuccess(null);
      setShowDemoPreview(false);
    }
  };

  // Google Drive integration
  const handleBrowseDrive = async () => {
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) return;

    setLoadingDrive(true);
    setWorkspaceErrorMsg(null);
    try {
      const files = await listDriveDatasetFiles(token);
      setDriveFiles(files);
      if (files.length === 0) {
        setWorkspaceStatusMsg('No CSV files or Google Sheets found in your Google Drive.');
      }
    } catch (err) {
      setWorkspaceErrorMsg(err instanceof Error ? err.message : 'Unable to list Google Drive files.');
    } finally {
      setLoadingDrive(false);
    }
  };

  const handleLoadDriveFile = async (file: DriveDatasetFile) => {
    if (!accessToken) return;
    setLoadingDrive(true);
    setWorkspaceErrorMsg(null);
    try {
      const text = await downloadDriveFileAsCsv(accessToken, file);
      setCsvText(text);
      setDatasetDescription(`Google Drive: ${file.name}`);
      await runValidation(text);
      setWorkspaceStatusMsg(`Loaded "${file.name}" from Google Drive for validation.`);
    } catch (err) {
      setWorkspaceErrorMsg(err instanceof Error ? err.message : 'Unable to load Drive file.');
    } finally {
      setLoadingDrive(false);
    }
  };

  // Google Sheets import
  const handleImportSheet = async () => {
    if (!sheetIdInput.trim()) return;
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) return;

    setLoadingSheet(true);
    setWorkspaceErrorMsg(null);
    try {
      const match = sheetIdInput.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      const id = match ? match[1] : sheetIdInput.trim();
      const loaded = await readGoogleSheetAsCsv(token, id);
      setCsvText(loaded.csvText);
      setDatasetDescription(`Google Sheet: ${loaded.title} (${loaded.sheetName})`);
      await runValidation(loaded.csvText);
      setWorkspaceStatusMsg(`Imported tab "${loaded.sheetName}" from "${loaded.title}".`);
    } catch (err) {
      setWorkspaceErrorMsg(err instanceof Error ? err.message : 'Unable to read Google Sheet.');
    } finally {
      setLoadingSheet(false);
    }
  };

  // Google Forms create & import responses
  const handleConfirmCreateForm = async () => {
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) {
      setConfirmCreateFormOpen(false);
      return;
    }

    setCreatingForm(true);
    setWorkspaceErrorMsg(null);
    try {
      const created = await createLaptopIntakeGoogleForm(token);
      setCreatedForm(created);
      setFormIdInput(created.formId);
      setWorkspaceStatusMsg('Created Laptop Intake Google Form in your Google Drive.');
    } catch (err) {
      setWorkspaceErrorMsg(err instanceof Error ? err.message : 'Failed to create Google Form.');
    } finally {
      setCreatingForm(false);
      setConfirmCreateFormOpen(false);
    }
  };

  const handleImportFormResponses = async () => {
    if (!formIdInput.trim()) return;
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) return;

    setLoadingForm(true);
    setWorkspaceErrorMsg(null);
    try {
      const match = formIdInput.match(/\/forms\/d\/([a-zA-Z0-9-_]+)/);
      const id = match ? match[1] : formIdInput.trim();
      const data = await readGoogleFormResponses(token, id);
      if (data.responses.length === 0) {
        setWorkspaceStatusMsg(`Form "${data.title}" currently has 0 submitted responses.`);
        return;
      }

      const headers = Array.from(
        new Set(data.responses.flatMap((r) => Object.keys(r.answers)))
      );
      const csvLines = [
        headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
        ...data.responses.map((r) =>
          headers.map((h) => `"${(r.answers[h] || '').replace(/"/g, '""')}"`).join(',')
        ),
      ];
      const generatedCsv = csvLines.join('\n');
      setCsvText(generatedCsv);
      setDatasetDescription(`Google Form Responses: ${data.title}`);
      await runValidation(generatedCsv);
      setWorkspaceStatusMsg(
        `Loaded ${data.responses.length} response(s) from "${data.title}" into the dataset mapper.`
      );
    } catch (err) {
      setWorkspaceErrorMsg(err instanceof Error ? err.message : 'Failed to read Form responses.');
    } finally {
      setLoadingForm(false);
    }
  };

  const shouldRenderMetrics =
    metrics && (metrics.hasTrainedRealModel || showDemoPreview);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
            Model Performance &amp; Dataset Training
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Explore Our AI Model in Action.
          </h1>
          <p className="max-w-2xl text-sm text-[#94A3B8] sm:text-base">
            Inspect held-out regression evaluation metrics, feature importance, and manage your
            used-laptop CSV training dataset.
          </p>
        </div>

        {metrics?.hasTrainedRealModel && (
          <button
            type="button"
            onClick={handleResetToDemo}
            className="inline-flex items-center gap-2 rounded-xl border border-[#24324B] bg-[#121B2D] px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors self-start"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Switch Back to Demo Mode</span>
          </button>
        )}
      </div>

      {metrics && (
        <DemoModeNotice
          isDemoMode={!metrics.hasTrainedRealModel}
          algorithm={metrics.selectedAlgorithm ?? undefined}
          compact
        />
      )}

      {/* EMPTY STATE FOR REAL METRICS WHEN NO REAL DATASET UPLOADED YET */}
      {!loadingMetrics && metrics && !metrics.hasTrainedRealModel && !showDemoPreview && (
        <div className="revalue-card p-8 sm:p-10 text-center space-y-5">
          <EmptyStateIllustration />
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-[#F8FAFC]">
              No Real Used-Laptop Dataset Trained Yet
            </h2>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
              ValuLap AI never fabricates evaluation accuracy or performance claims. Upload a
              verified used-laptop resale CSV dataset below (or import from Google Drive / Google
              Sheets) and run training to see real held-out MAE, RMSE, R², and feature importance.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#dataset-workbench"
              className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload &amp; Train Dataset</span>
            </a>
            <button
              type="button"
              onClick={() => setShowDemoPreview(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-5 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#A78BFA]/60 transition-colors"
            >
              <span>Inspect Illustrative Demo Model Charts</span>
            </button>
          </div>
        </div>
      )}

      {/* METRICS DASHBOARD (Real Model OR Explicitly Selected Illustrative Demo Inspection) */}
      {shouldRenderMetrics && metrics && (
        <div className="space-y-8">
          {!metrics.hasTrainedRealModel && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
              <span>
                <strong>Illustrative Demo Metrics Only:</strong> These charts reflect the built-in
                sample records for demonstration, not genuine Indian market performance.
              </span>
              <button
                type="button"
                onClick={() => setShowDemoPreview(false)}
                className="underline underline-offset-4 hover:text-white"
              >
                Hide Demo Preview
              </button>
            </div>
          )}

          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="revalue-card p-5">
              <p className="text-xs text-[#94A3B8]">Dataset Size</p>
              <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
                {metrics.datasetSize}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                {metrics.trainSize} train / {metrics.testSize} test
              </p>
            </div>

            <div className="revalue-card p-5">
              <p className="text-xs text-[#94A3B8]">Selected Algorithm</p>
              <p className="mt-1.5 text-base font-bold text-[#38BDF8] leading-snug">
                {metrics.selectedAlgorithm}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">Best validated RMSE</p>
            </div>

            <div className="revalue-card p-5">
              <p className="text-xs text-[#94A3B8]">MAE (Held-out)</p>
              <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-[#2DD4BF]">
                {metrics.mae !== null ? formatInr(metrics.mae) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">Mean Absolute Error</p>
            </div>

            <div className="revalue-card p-5">
              <p className="text-xs text-[#94A3B8]">RMSE (Held-out)</p>
              <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-[#A78BFA]">
                {metrics.rmse !== null ? formatInr(metrics.rmse) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">Root Mean Squared Error</p>
            </div>

            <div className="revalue-card p-5">
              <p className="text-xs text-[#94A3B8]">R² Score (Held-out)</p>
              <p className="mt-1.5 font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
                {metrics.r2 !== null ? metrics.r2.toFixed(3) : '—'}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">Variance explained</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Actual vs Predicted */}
            <div className="revalue-card p-6 lg:col-span-6 space-y-4">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Actual vs Predicted Resale Price (Test Split)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 12, right: 16, left: 10, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24324B" />
                    <XAxis
                      type="number"
                      dataKey="actual"
                      name="Actual"
                      stroke="#94A3B8"
                      fontSize={12}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <YAxis
                      type="number"
                      dataKey="predicted"
                      name="Predicted"
                      stroke="#94A3B8"
                      fontSize={12}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <ZAxis range={[65, 65]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#080D19',
                        borderColor: '#24324B',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(val, name) => [formatInr(Number(val ?? 0)), String(name ?? '')]}
                    />
                    <Scatter
                      name="Test Samples"
                      data={metrics.actualVsPredicted}
                      fill="#38BDF8"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Feature Importance */}
            <div className="revalue-card p-6 lg:col-span-6 space-y-4">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Model-Derived Feature Importance (%)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.featureImportance}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 30, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#24324B" horizontal={false} />
                    <XAxis type="number" stroke="#94A3B8" fontSize={12} unit="%" />
                    <YAxis
                      type="category"
                      dataKey="feature"
                      stroke="#94A3B8"
                      fontSize={12}
                      width={128}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#080D19',
                        borderColor: '#24324B',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(val) => [`${Number(val ?? 0)}%`, 'Importance']}
                    />
                    <Bar dataKey="importancePct" radius={[0, 6, 6, 0]} maxBarSize={24}>
                      {metrics.featureImportance.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={idx === 0 ? '#2DD4BF' : idx < 3 ? '#38BDF8' : '#A78BFA'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Price Distribution */}
            <div className="revalue-card p-6 lg:col-span-5 space-y-4">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Dataset Price Distribution (INR)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.priceDistribution} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24324B" vertical={false} />
                    <XAxis dataKey="range" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#080D19',
                        borderColor: '#24324B',
                        borderRadius: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Bar dataKey="count" name="Laptops" fill="#A78BFA" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Model Comparison Table */}
            <div className="revalue-card lg:col-span-7 overflow-hidden">
              <div className="border-b border-[#24324B] px-6 py-4">
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Regression Algorithm Comparison (Held-out Test + Cross-Validation)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#080D19] text-xs uppercase text-[#94A3B8]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Algorithm</th>
                      <th className="px-5 py-3 font-medium">MAE</th>
                      <th className="px-5 py-3 font-medium">RMSE</th>
                      <th className="px-5 py-3 font-medium">CV RMSE</th>
                      <th className="px-5 py-3 font-medium">R²</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24324B]">
                    {metrics.algorithmComparison.map((row) => (
                      <tr
                        key={row.algorithm}
                        className={row.isBest ? 'bg-[#38BDF8]/10' : ''}
                      >
                        <td className="px-5 py-3.5 font-medium text-[#F8FAFC]">
                          {row.algorithm}
                          {row.isBest && (
                            <span className="ml-2 text-xs font-semibold text-[#2DD4BF]">
                              · Selected
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono-tabular text-[#94A3B8]">
                          {formatInr(row.mae)}
                        </td>
                        <td className="px-5 py-3.5 font-mono-tabular text-[#F8FAFC]">
                          {formatInr(row.rmse)}
                        </td>
                        <td className="px-5 py-3.5 font-mono-tabular text-[#94A3B8]">
                          {formatInr(row.cvRmse)}
                        </td>
                        <td className="px-5 py-3.5 font-mono-tabular text-[#2DD4BF]">
                          {row.r2.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DATASET MANAGEMENT & MODEL TRAINING WORKBENCH */}
      <section id="dataset-workbench" className="revalue-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-4 border-b border-[#24324B] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>Dataset Management &amp; Training</span>
            </div>
            <h2 className="text-2xl font-bold text-[#F8FAFC]">
              Upload CSV &amp; Train Regression Pipeline
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Supports local CSV upload or direct import from Google Drive, Google Sheets, and
              Google Forms.
            </p>
          </div>

          <a
            href="/api/dataset/template"
            download="valulap-ai-dataset-template.csv"
            className="inline-flex items-center gap-2 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#38BDF8]/60 transition-colors self-start"
          >
            <Download className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Download Blank CSV Template</span>
          </a>
        </div>

        {/* Upload + Google Workspace Import Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Local CSV Upload */}
          <div className="rounded-xl border border-[#24324B] bg-[#080D19] p-5 lg:col-span-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">1. Upload Local CSV File</h3>
            <label
              htmlFor="csv-file-input"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#24324B] bg-[#121B2D]/40 p-6 text-center hover:border-[#38BDF8]/60 transition-colors"
            >
              <Upload className="h-7 w-7 text-[#38BDF8]" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium text-[#F8FAFC]">
                Choose a used-laptop CSV file
              </span>
              <span className="mt-1 text-[11px] text-[#94A3B8]">
                Requires brand, age_years, CPU, RAM, storage, GPU, condition, resale_price_inr
              </span>
              <input
                id="csv-file-input"
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            <div>
              <label
                htmlFor="dataset-description-input"
                className="mb-1 block text-xs font-medium text-[#94A3B8]"
              >
                Dataset Description
              </label>
              <input
                id="dataset-description-input"
                type="text"
                value={datasetDescription}
                onChange={(e) => setDatasetDescription(e.target.value)}
                placeholder="e.g. Bengaluru Used Laptop Resale Logs Q4 2026"
                className="w-full rounded-xl border border-[#24324B] bg-[#121B2D] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>

          {/* Google Drive, Sheets & Forms Workspace Panel */}
          <div className="rounded-xl border border-[#24324B] bg-[#080D19] p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  2. Import via Google Workspace (Drive · Sheets · Forms)
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  Load training records from Drive CSVs, Sheets, or Laptop Intake Google Forms.
                </p>
              </div>
              {!isConnected && (
                <GoogleSignInButton
                  onClick={() => {
                    connectWorkspace();
                  }}
                  disabled={isSigningIn}
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Drive Browser */}
              <div className="rounded-xl border border-[#24324B] bg-[#121B2D]/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                    <FolderOpen className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                    Google Drive
                  </span>
                  <button
                    type="button"
                    onClick={handleBrowseDrive}
                    disabled={loadingDrive}
                    className="text-xs font-medium text-[#38BDF8] hover:underline"
                  >
                    {loadingDrive ? 'Loading...' : 'List CSV/Sheets'}
                  </button>
                </div>
                {driveFiles.length > 0 && (
                  <ul className="max-h-28 overflow-y-auto space-y-1 text-xs">
                    {driveFiles.map((file) => (
                      <li key={file.id}>
                        <button
                          type="button"
                          onClick={() => handleLoadDriveFile(file)}
                          className="w-full truncate rounded-lg px-2 py-1 text-left text-[#94A3B8] hover:bg-[#080D19] hover:text-[#F8FAFC]"
                        >
                          {file.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Google Sheets Import */}
              <div className="rounded-xl border border-[#24324B] bg-[#121B2D]/60 p-3.5 space-y-2">
                <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  Import Google Sheet
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sheetIdInput}
                    onChange={(e) => setSheetIdInput(e.target.value)}
                    placeholder="Spreadsheet ID or URL"
                    aria-label="Google Sheet ID or URL"
                    className="min-w-0 flex-1 rounded-lg border border-[#24324B] bg-[#080D19] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                  />
                  <button
                    type="button"
                    onClick={handleImportSheet}
                    disabled={loadingSheet || !sheetIdInput.trim()}
                    className="rounded-lg bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] disabled:opacity-50"
                  >
                    {loadingSheet ? '...' : 'Load'}
                  </button>
                </div>
              </div>
            </div>

            {/* Google Forms Intake */}
            <div className="rounded-xl border border-[#24324B] bg-[#121B2D]/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <ClipboardList className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                  Google Forms Laptop Intake Survey
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmCreateFormOpen(true)}
                  className="text-xs font-semibold text-[#A78BFA] hover:underline"
                >
                  + Create Intake Form
                </button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={formIdInput}
                  onChange={(e) => setFormIdInput(e.target.value)}
                  placeholder="Form ID or URL to import submitted responses"
                  aria-label="Google Form ID or URL"
                  className="min-w-0 flex-1 rounded-lg border border-[#24324B] bg-[#080D19] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                />
                <button
                  type="button"
                  onClick={handleImportFormResponses}
                  disabled={loadingForm || !formIdInput.trim()}
                  className="rounded-lg bg-[#A78BFA]/15 border border-[#A78BFA]/40 px-3 py-1.5 text-xs font-semibold text-[#A78BFA] disabled:opacity-50 whitespace-nowrap"
                >
                  {loadingForm ? 'Importing...' : 'Import Responses'}
                </button>
              </div>
              {createdForm && (
                <p className="text-[11px] text-[#2DD4BF]">
                  Form ready:{' '}
                  <a
                    href={createdForm.responderUri}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Open Responder Link
                  </a>{' '}
                  ·{' '}
                  <a
                    href={createdForm.editUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Edit Form
                  </a>
                </p>
              )}
            </div>

            {workspaceStatusMsg && (
              <p className="text-xs text-[#2DD4BF]">{workspaceStatusMsg}</p>
            )}
            {workspaceErrorMsg && (
              <p className="text-xs text-rose-400">{workspaceErrorMsg}</p>
            )}
          </div>
        </div>

        {/* Validation Report & Field Mapper */}
        {validating && (
          <div className="flex items-center gap-2 text-xs text-[#38BDF8]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Validating CSV columns, duplicates, and price types...</span>
          </div>
        )}

        {validationReport && (
          <div className="space-y-6 border-t border-[#24324B] pt-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#080D19] border border-[#24324B] p-3.5">
                <span className="text-[11px] text-[#94A3B8]">Total Rows</span>
                <p className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                  {validationReport.totalRows}
                </p>
              </div>
              <div className="rounded-xl bg-[#080D19] border border-[#24324B] p-3.5">
                <span className="text-[11px] text-[#94A3B8]">Valid Resale Rows</span>
                <p className="font-mono-tabular text-lg font-bold text-[#2DD4BF]">
                  {validationReport.validRows}
                </p>
              </div>
              <div className="rounded-xl bg-[#080D19] border border-[#24324B] p-3.5">
                <span className="text-[11px] text-[#94A3B8]">Duplicates Removed</span>
                <p className="font-mono-tabular text-lg font-bold text-[#A78BFA]">
                  {validationReport.duplicateCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#080D19] border border-[#24324B] p-3.5">
                <span className="text-[11px] text-[#94A3B8]">Dropped / Invalid</span>
                <p className="font-mono-tabular text-lg font-bold text-amber-300">
                  {validationReport.droppedRows}
                </p>
              </div>
            </div>

            {/* Field Mapping Interface */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                Schema Column Mapping
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[...REQUIRED_DATASET_COLUMNS, ...OPTIONAL_DATASET_COLUMNS.slice(0, 2)].map(
                  (field) => {
                    const isReq = (REQUIRED_DATASET_COLUMNS as readonly string[]).includes(field);
                    return (
                      <div key={field} className="space-y-1">
                        <label
                          htmlFor={`map-${field}`}
                          className="block text-[11px] font-medium text-[#94A3B8]"
                        >
                          {field} {isReq ? '*' : '(opt)'}
                        </label>
                        <select
                          id={`map-${field}`}
                          value={mapping[field] || ''}
                          onChange={(e) => handleMappingChange(field, e.target.value)}
                          className="w-full rounded-lg border border-[#24324B] bg-[#080D19] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
                        >
                          <option value="">-- Unmapped --</option>
                          {validationReport.headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Missing Values & Price Type Warnings */}
            {validationReport.priceTypeWarnings.map((warn, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{warn}</span>
              </div>
            ))}

            {Object.keys(priceTypeBreakdown).length > 0 && (
              <p className="text-xs text-[#94A3B8]">
                Price-type breakdown:{' '}
                {Object.entries(priceTypeBreakdown)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(' · ')}
              </p>
            )}

            {validationReport.errors.length > 0 && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300 space-y-1">
                {validationReport.errors.map((err, idx) => (
                  <p key={idx}>{err}</p>
                ))}
              </div>
            )}

            {/* Dataset Preview */}
            {validationReport.previewRows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-[#24324B]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#080D19] text-[#94A3B8]">
                    <tr>
                      {validationReport.headers.map((h) => (
                        <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24324B] bg-[#080D19]/40">
                    {validationReport.previewRows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {validationReport.headers.map((h) => (
                          <td
                            key={h}
                            className="px-3 py-2 text-[#F8FAFC] whitespace-nowrap font-mono-tabular"
                          >
                            {row[h] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Train Button */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleTrainModel}
                disabled={training || !validationReport.valid}
                className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {training ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>TRAINING &amp; EVALUATING MODELS...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>TRAIN &amp; EVALUATE MODEL</span>
                  </>
                )}
              </button>

              {trainSuccess && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#2DD4BF]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{trainSuccess}</span>
                </span>
              )}
              {trainError && <span className="text-xs text-rose-400">{trainError}</span>}
            </div>
          </div>
        )}
      </section>

      <ConfirmActionModal
        open={confirmCreateFormOpen}
        title="Create Laptop Intake Google Form?"
        description="ValuLap AI will create a new Google Form in your Google Drive with structured laptop specification and resale price questions so buyers or sellers can submit entries."
        confirmLabel="Create Google Form"
        isLoading={creatingForm}
        onConfirm={handleConfirmCreateForm}
        onCancel={() => setConfirmCreateFormOpen(false)}
      />
    </div>
  );
}
