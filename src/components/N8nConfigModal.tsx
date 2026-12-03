import React, { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, AlertCircle, Link2, Radio } from 'lucide-react';
import {
  triggerN8nWorkflow,
} from '../services/n8nService';
import {
  BackendMode,
  ConnectionStatus,
} from '../types/careeros';

interface N8nConfigModalProps {
  isOpen: boolean;
  initialUrl: string;
  initialMode: BackendMode;
  initialStatus: ConnectionStatus;
  onClose: () => void;
  onSaveConfig: (url: string, mode: BackendMode, status: ConnectionStatus) => void;
}

export const N8nConfigModal: React.FC<N8nConfigModalProps> = ({
  isOpen,
  initialUrl,
  initialMode,
  initialStatus,
  onClose,
  onSaveConfig,
}) => {
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [mode, setMode] = useState<BackendMode>(initialMode);
  const [status, setStatus] = useState<ConnectionStatus>(initialStatus);
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(initialUrl);
      setMode(initialMode);
      setStatus(initialStatus);
      setStatusDetail(
        initialStatus === 'connected' ? 'Connected (200 OK)' : ''
      );
    }
  }, [isOpen, initialUrl, initialMode, initialStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUrlChange = (val: string) => {
    setUrlInput(val);
    setStatus('idle');
    setStatusDetail('');
    onSaveConfig(val, mode, 'idle');
  };

  const handleModeChange = (nextMode: BackendMode) => {
    setMode(nextMode);
    onSaveConfig(urlInput, nextMode, status);
  };

  const handleTestConnection = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setStatus('error');
      setStatusDetail('Enter an n8n Production Webhook URL first.');
      onSaveConfig('', mode, 'error');
      return;
    }

    setTesting(true);
    setStatusDetail('');

    const result = await triggerN8nWorkflow(trimmed, 'PING', {
      source: 'CareerOS',
    });

    setTesting(false);

    if (result.ok) {
      setStatus('connected');
      setStatusDetail(`Connected (${result.status} ${result.statusText || 'OK'})`);
      onSaveConfig(trimmed, mode, 'connected');
    } else {
      setStatus('error');
      setStatusDetail(
        result.error || `Connection failed (${result.status || 'Network Error'})`
      );
      onSaveConfig(trimmed, mode, 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/40 dark:bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="n8n-modal-title"
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
            <div>
              <h2
                id="n8n-modal-title"
                className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]"
              >
                n8n Backend Configuration
              </h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                Route CareerOS intelligence events to your n8n Production Webhook
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            aria-label="Close n8n configuration"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Mode Toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                Execution Mode
              </span>
              <span className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                {mode === 'live'
                  ? 'POST requests sent to n8n webhook'
                  : 'Built-in CareerOS local + Gemini engine'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4F2ED] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg">
              <button
                type="button"
                aria-pressed={mode === 'demo'}
                onClick={() => handleModeChange('demo')}
                className={`px-3 py-2 text-xs font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  mode === 'demo'
                    ? 'bg-[#FFFFFF] dark:bg-[#222226] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
                }`}
              >
                Demo Fallback Mode
              </button>
              <button
                type="button"
                aria-pressed={mode === 'live'}
                onClick={() => handleModeChange('live')}
                className={`px-3 py-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  mode === 'live'
                    ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] border border-[#18181B] dark:border-[#FAFAFA]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
                }`}
              >
                <Radio className="w-3 h-3" aria-hidden="true" />
                <span>Live n8n Mode</span>
              </button>
            </div>
          </div>

          {/* Webhook URL Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="careeros-n8n-url"
              className="block text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]"
            >
              n8n Production Webhook URL
            </label>
            <input
              id="careeros-n8n-url"
              type="url"
              value={urlInput}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://your-n8n-instance.app.n8n.cloud/webhook/careeros"
              className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#52525B] dark:placeholder:text-[#A1A1AA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            />
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              Saved automatically in <span className="font-mono">localStorage</span> under{' '}
              <span className="font-mono text-[#18181B] dark:text-[#D4D4D8]">careeros_n8n_url</span>.
            </p>
          </div>

          {/* Test Connection Row + Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="px-4 py-2 bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] text-xs font-semibold rounded-md transition-colors flex items-center gap-2 disabled:opacity-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              {testing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              <span>{testing ? 'Pinging Webhook...' : 'Test Connection'}</span>
            </button>

            {status === 'connected' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/50 border border-[#86EFAC] dark:border-emerald-700/50 text-xs font-medium text-[#166534] dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
                <span>{statusDetail || 'Connected (200 OK)'}</span>
              </span>
            )}

            {status === 'error' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEE2E2] dark:bg-red-950/50 border border-[#FCA5A5] dark:border-red-800/60 text-xs font-medium text-[#991B1B] dark:text-red-300 max-w-full">
                <AlertCircle className="w-3.5 h-3.5 text-[#B91C1C] dark:text-red-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{statusDetail || 'Connection Error'}</span>
              </span>
            )}
          </div>

          {/* Live Event Contract Reference */}
          <div className="p-3.5 bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg space-y-2">
            <div className="text-[11px] font-semibold text-[#18181B] dark:text-[#FAFAFA]">
              Events Dispatched in Live n8n Mode
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA]">
              <div>PING</div>
              <div>DISCOVER_DIAGNOSTIC</div>
              <div>SHIP_PROJECT</div>
              <div>AUDIT_REPO</div>
              <div>SYNC_OPPORTUNITIES</div>
              <div>AGENT_CHAT</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] flex items-center justify-between">
          <span className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
            {mode === 'live' && !urlInput.trim()
              ? 'Paste a webhook URL to activate live requests.'
              : mode === 'live'
              ? 'Live n8n Mode is active for all workflows.'
              : 'Demo Fallback Mode is active.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
