import { useEffect, useState, type FormEvent } from 'react';
import { api } from './api';
import type { Organization, CheckFlagResult } from './types';

export default function App() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState('');
  const [featureKey, setFeatureKey] = useState('');
  const [result, setResult] = useState<CheckFlagResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.listOrgs().then(setOrgs).catch((err) => setError(err.message));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await api.checkFlag(organizationId, featureKey);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 pb-16 min-h-screen bg-stone-50">
      <div className="flex items-center justify-between pb-6 mb-8 border-b-[3px] border-brand">
        <h1 className="text-lg font-semibold tracking-tight">Byepo — Feature Check</h1>
        <span className="text-xs uppercase tracking-wide text-stone-500 bg-white border border-stone-200 rounded-full px-3 py-1">
          No login required
        </span>
      </div>

      <div className="card">
        <h2 className="text-base font-semibold mb-4">Check a feature flag</h2>
        {error && <div className="banner-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <label className="label-text" htmlFor="org">Your organization</label>
          {orgs.length === 0 ? (
            <p className="text-sm text-stone-500 mb-4">No organizations available yet.</p>
          ) : (
            <select
              id="org"
              className="input-field"
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              required
            >
              <option value="">Select your organization…</option>
              {orgs.map((o) => (
                <option key={o._id} value={o._id}>{o.name}</option>
              ))}
            </select>
          )}

          <label className="label-text" htmlFor="key">Feature key</label>
          <input id="key" type="text" className="input-field" value={featureKey} onChange={(e) => setFeatureKey(e.target.value)} required placeholder="e.g. dark_mode" />

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Checking…' : 'Check feature'}
          </button>
        </form>

        {result && (
          <div className={`${result.enabled ? 'banner-success' : 'banner-error'} mt-5`}>
            <strong>{result.key}</strong> is <strong>{result.enabled ? 'ENABLED' : 'DISABLED'}</strong> for your organization.
            {!result.found && ' (This key has not been defined yet — treated as disabled.)'}
          </div>
        )}
      </div>
    </div>
  );
}
