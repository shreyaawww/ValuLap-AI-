import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  FileSpreadsheet,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SavedPrediction } from '../../shared/types';
import { formatInr, formatStorageLabel } from '../../shared/validation';
import {
  clearAllPredictions,
  deletePredictionRecord,
  getSavedPredictions,
} from '../lib/historyStorage';
import { exportHistoryToGoogleSheet } from '../lib/workspaceApi';
import { useWorkspace } from '../context/WorkspaceContext';
import { EmptyStateIllustration } from '../components/LaptopIllustration';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { ConfirmActionModal } from '../components/ConfirmActionModal';

export function HistoryPage() {
  const { accessToken, isConnected, isSigningIn, connectWorkspace } = useWorkspace();
  const [records, setRecords] = useState<SavedPrediction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<SavedPrediction | null>(null);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmSheetOpen, setConfirmSheetOpen] = useState(false);
  const [isExportingSheet, setIsExportingSheet] = useState(false);
  const [sheetResult, setSheetResult] = useState<{ url?: string; error?: string } | null>(null);

  useEffect(() => {
    setRecords(getSavedPredictions());
  }, []);

  const filteredRecords = records.filter((rec) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      rec.specs.brand.toLowerCase().includes(q) ||
      rec.specs.processorSeries.toLowerCase().includes(q) ||
      rec.specs.processorBrand.toLowerCase().includes(q) ||
      rec.specs.condition.toLowerCase().includes(q)
    );
  });

  const handleDeleteOne = (id: string) => {
    const updated = deletePredictionRecord(id);
    setRecords(updated);
    if (selectedRecord?.id === id) setSelectedRecord(null);
  };

  const handleConfirmClearAll = () => {
    setRecords(clearAllPredictions());
    setSelectedRecord(null);
    setConfirmClearOpen(false);
  };

  const handleConfirmExportSheet = async () => {
    let token = accessToken;
    if (!token) token = await connectWorkspace();
    if (!token) {
      setConfirmSheetOpen(false);
      return;
    }

    setIsExportingSheet(true);
    setSheetResult(null);
    try {
      const created = await exportHistoryToGoogleSheet(token, records);
      setSheetResult({ url: created.url });
    } catch (err) {
      setSheetResult({
        error: err instanceof Error ? err.message : 'Failed to export Google Sheet.',
      });
    } finally {
      setIsExportingSheet(false);
      setConfirmSheetOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
            Your Records
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Your Previous Valuations.
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Saved locally in your browser ·{' '}
            <span className="font-mono-tabular text-[#F8FAFC]" data-testid="history-count">
              {records.length}
            </span>{' '}
            saved prediction{records.length === 1 ? '' : 's'}
          </p>
        </div>

        {records.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {isConnected ? (
              <button
                type="button"
                onClick={() => setConfirmSheetOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-4 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/20 transition-colors"
              >
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>Export to Google Sheets</span>
              </button>
            ) : (
              <GoogleSignInButton
                onClick={() => {
                  connectWorkspace();
                }}
                disabled={isSigningIn}
                label="Sync with Google Sheets"
              />
            )}

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          </div>
        )}
      </div>

      {sheetResult?.url && (
        <div className="rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-4 py-3 text-xs text-[#2DD4BF]">
          History exported to Google Sheets:{' '}
          <a
            href={sheetResult.url}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-white"
          >
            Open Spreadsheet →
          </a>
        </div>
      )}
      {sheetResult?.error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          {sheetResult.error}
        </div>
      )}

      {records.length === 0 ? (
        <div className="revalue-card p-10 text-center space-y-5">
          <EmptyStateIllustration />
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-[#F8FAFC]">No Saved Valuations Yet</h2>
            <p className="mx-auto max-w-md text-sm text-[#94A3B8]">
              Generate a laptop resale price estimate and click &ldquo;Save to History&rdquo; to
              track valuations across sessions.
            </p>
          </div>
          <Link
            to="/predict"
            className="revalue-cta-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white"
          >
            <span>Predict Laptop Price</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search filter */}
          <div className="relative max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <label htmlFor="history-search" className="sr-only">
              Filter history
            </label>
            <input
              id="history-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by brand, processor, or condition..."
              className="w-full rounded-xl border border-[#24324B] bg-[#121B2D] pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/70 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          {/* Desktop Table */}
          <div className="revalue-card hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#080D19] text-xs uppercase text-[#94A3B8]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Laptop Brand</th>
                    <th className="px-6 py-3.5 font-medium">Age</th>
                    <th className="px-6 py-3.5 font-medium">RAM</th>
                    <th className="px-6 py-3.5 font-medium">Processor</th>
                    <th className="px-6 py-3.5 font-medium">Estimated Price</th>
                    <th className="px-6 py-3.5 font-medium">Date</th>
                    <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24324B]">
                  {filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#18233A]/50 transition-colors">
                      <td className="px-6 py-3.5 font-semibold text-[#F8FAFC]">
                        {rec.specs.brand}
                        <span className="block text-[11px] font-normal text-[#94A3B8]">
                          {rec.specs.condition} · {rec.isDemoMode ? 'Demo Mode' : 'Trained Model'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono-tabular text-[#94A3B8]">
                        {rec.specs.ageYears} yrs
                      </td>
                      <td className="px-6 py-3.5 font-mono-tabular text-[#94A3B8]">
                        {rec.specs.ramGb}GB
                      </td>
                      <td className="px-6 py-3.5 text-[#F8FAFC]">
                        {rec.specs.processorBrand} {rec.specs.processorSeries}
                      </td>
                      <td className="px-6 py-3.5 font-mono-tabular font-semibold text-[#2DD4BF]">
                        {formatInr(rec.estimatedPriceInr)}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#94A3B8] font-mono-tabular">
                        {new Date(rec.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(rec)}
                            aria-label={`View ${rec.specs.brand} ${rec.specs.processorSeries} valuation`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#24324B] text-[#38BDF8] hover:bg-[#38BDF8]/15 transition-colors"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOne(rec.id)}
                            aria-label={`Delete ${rec.specs.brand} ${rec.specs.processorSeries} valuation`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#24324B] text-rose-400 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {filteredRecords.map((rec) => (
              <div key={rec.id} className="revalue-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-[#F8FAFC]">
                      {rec.specs.brand} · {rec.specs.processorSeries}
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      {rec.specs.ageYears} yrs · {rec.specs.ramGb}GB RAM · {rec.specs.condition}
                    </p>
                  </div>
                  <p className="font-mono-tabular text-lg font-bold text-[#2DD4BF]">
                    {formatInr(rec.estimatedPriceInr)}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-[#24324B] pt-3 text-xs text-[#94A3B8]">
                  <span>{new Date(rec.createdAt).toLocaleDateString('en-IN')}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedRecord(rec)}
                      className="rounded-lg border border-[#24324B] px-3 py-1.5 text-[#38BDF8]"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOne(rec.id)}
                      className="rounded-lg border border-[#24324B] px-3 py-1.5 text-rose-400"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#24324B] bg-[#121B2D] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 id="record-detail-title" className="text-lg font-semibold text-[#F8FAFC]">
                Saved Valuation Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close valuation details"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-[#2DD4BF]/35 bg-[#080D19] p-4 text-center">
              <p className="text-xs text-[#94A3B8]">Estimated Resale Price</p>
              <p className="mt-1 font-mono-tabular text-3xl font-bold text-[#2DD4BF]">
                {formatInr(selectedRecord.estimatedPriceInr)}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                {selectedRecord.isDemoMode ? 'DEMO MODE Sample Model' : 'Trained Model'} ·{' '}
                {selectedRecord.algorithm}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">Brand</span>
                <span className="font-medium text-[#F8FAFC]">{selectedRecord.specs.brand}</span>
              </div>
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">Age</span>
                <span className="font-medium text-[#F8FAFC]">{selectedRecord.specs.ageYears} yrs</span>
              </div>
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">Processor</span>
                <span className="font-medium text-[#F8FAFC]">
                  {selectedRecord.specs.processorBrand} {selectedRecord.specs.processorSeries}
                </span>
              </div>
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">RAM &amp; Storage</span>
                <span className="font-medium text-[#F8FAFC]">
                  {selectedRecord.specs.ramGb}GB ·{' '}
                  {formatStorageLabel(selectedRecord.specs.storageGb)}{' '}
                  {selectedRecord.specs.storageType}
                </span>
              </div>
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">Graphics</span>
                <span className="font-medium text-[#F8FAFC]">
                  {selectedRecord.specs.graphicsType}
                </span>
              </div>
              <div className="rounded-xl bg-[#080D19] p-3 border border-[#24324B]">
                <span className="text-[#94A3B8] block">Condition</span>
                <span className="font-medium text-[#F8FAFC]">
                  {selectedRecord.specs.condition}
                </span>
              </div>
            </div>

            {selectedRecord.coverageWarning && (
              <p className="text-xs text-amber-300">{selectedRecord.coverageWarning}</p>
            )}
          </div>
        </div>
      )}

      <ConfirmActionModal
        open={confirmClearOpen}
        title="Clear All Prediction History?"
        description="This will permanently remove all saved laptop valuations stored in this browser."
        confirmLabel="Clear All"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmActionModal
        open={confirmSheetOpen}
        title="Export History to Google Sheets?"
        description={`ValuLap AI will create a new Google Sheet containing ${records.length} saved laptop valuation record(s) in your Google Drive.`}
        confirmLabel="Create Google Sheet"
        isLoading={isExportingSheet}
        onConfirm={handleConfirmExportSheet}
        onCancel={() => setConfirmSheetOpen(false)}
      />
    </div>
  );
}
