import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { OPENROUTER_MODELS } from '../data/promptLibrary';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  hasEnvKey: boolean;
  primaryModel: string;
  compareModel: string;
  batchSize: number;
  onSave: (cfg: {
    apiKey: string;
    primaryModel: string;
    compareModel: string;
    batchSize: number;
  }) => void;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  open,
  onClose,
  apiKey,
  hasEnvKey,
  primaryModel,
  compareModel,
  batchSize,
  onSave,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [draftPrimary, setDraftPrimary] = useState(primaryModel);
  const [draftCompare, setDraftCompare] = useState(compareModel);
  const [draftBatch, setDraftBatch] = useState(batchSize);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setDraftKey(apiKey);
      setDraftPrimary(primaryModel);
      setDraftCompare(compareModel);
      setDraftBatch(batchSize);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, apiKey, primaryModel, compareModel, batchSize]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      apiKey: draftKey.trim(),
      primaryModel: draftPrimary.trim() || OPENROUTER_MODELS[0].id,
      compareModel: draftCompare.trim() || OPENROUTER_MODELS[1].id,
      batchSize: Math.min(40, Math.max(5, Number(draftBatch) || 20)),
    });
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-header">
        <h1 id="settings-title">
          <KeyRound size={18} style={{ verticalAlign: 'text-bottom', marginInlineEnd: 6 }} />
          OpenRouter API &amp; Model Settings
        </h1>
        <button type="button" onClick={onClose} aria-label="Close settings">
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="or-api-key">OpenRouter API Key</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              id="or-api-key"
              name="apiKey"
              type={showKey ? 'text' : 'password'}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder={hasEnvKey ? 'Using .env OPENROUTER_API_KEY (optional override)' : 'sk-or-v1-...'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              style={{ flex: 1 }}
            />
            <button
              type="button"
              aria-pressed={showKey}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              onClick={() => setShowKey((s) => !s)}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <span className="hint">
            Stored only in browser sessionStorage (or server .env). Never committed to Git.
          </span>
        </div>

        <div className="field">
          <label htmlFor="primary-model">Primary Model (OpenRouter Model ID)</label>
          <input
            id="primary-model"
            list="openrouter-model-list"
            value={draftPrimary}
            onChange={(e) => setDraftPrimary(e.target.value)}
            required
          />
          <span className="hint">Used for the 4-stage prompt chain and 10-run reliability tests.</span>
        </div>

        <div className="field">
          <label htmlFor="compare-model">Comparison Model (Tool B)</label>
          <input
            id="compare-model"
            list="openrouter-model-list"
            value={draftCompare}
            onChange={(e) => setDraftCompare(e.target.value)}
            required
          />
          <span className="hint">Compared side-by-side against Primary Model in the Validation tab.</span>
        </div>

        <datalist id="openrouter-model-list">
          {OPENROUTER_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.pricingNote})
            </option>
          ))}
        </datalist>

        <div className="field">
          <label htmlFor="batch-size">Notes Batch Size per Run (5–40)</label>
          <input
            id="batch-size"
            type="text"
            inputMode="numeric"
            pattern="\d+"
            value={draftBatch}
            onChange={(e) => setDraftBatch(Number(e.target.value) || 20)}
          />
          <span className="hint">
            20–30 notes per batch keeps OpenRouter context clean and lets you verify with Pivot Tables.
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Save Settings
          </button>
        </div>
      </form>
    </dialog>
  );
};
