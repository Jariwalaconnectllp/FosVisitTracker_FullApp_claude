import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'dealers', label: '🏪 Import Dealers', role: ['BM','BH','ADMIN'] },
  { id: 'salesmen', label: '👥 Import Salesmen', role: ['BM','BH','ADMIN'] },
  { id: 'bms', label: '👔 Import BMs', role: ['ADMIN'] },
];

const COLUMNS = {
  dealers: [
    { col: 'A', header: 'Dealer Code', req: true, example: 'GJ001', note: 'Unique key — updates if exists' },
    { col: 'B', header: 'Dealer Name', req: true, example: 'Haresh Electricals', note: '' },
    { col: 'C', header: 'Shop Name', req: false, example: 'Haresh Elec & HW', note: '' },
    { col: 'D', header: 'Phone', req: false, example: '9876543210', note: '' },
    { col: 'E', header: 'City', req: false, example: 'Surat', note: '' },
    { col: 'F', header: 'Region', req: false, example: 'Gujarat', note: '' },
    { col: 'G', header: 'Address', req: false, example: 'Ring Road, Surat', note: '' },
    { col: 'H', header: 'Category', req: false, example: 'PLATINUM / GOLD / SILVER / GENERAL', note: 'Default: GENERAL' },
    { col: 'I', header: 'BM Email', req: false, example: 'bm1@yourco.com', note: 'Auto-assigns BM to this dealer' },
  ],
  salesmen: [
    { col: 'A', header: 'Full Name', req: true, example: 'Amit Patel', note: '' },
    { col: 'B', header: 'Email', req: true, example: 'amit@yourco.com', note: 'Unique key — updates if exists' },
    { col: 'C', header: 'Phone', req: false, example: '9876543210', note: '' },
    { col: 'D', header: 'Region', req: false, example: 'Gujarat', note: '' },
    { col: 'E', header: 'Initial Password', req: false, example: '', note: 'Blank = Sales@1234' },
    { col: 'F', header: 'BM Email', req: false, example: 'bm1@yourco.com', note: 'Links salesman to BM' },
  ],
  bms: [
    { col: 'A', header: 'Full Name', req: true, example: 'Rajesh Sharma', note: '' },
    { col: 'B', header: 'Email', req: true, example: 'rajesh@yourco.com', note: 'Unique key — updates if exists' },
    { col: 'C', header: 'Phone', req: false, example: '9876543210', note: '' },
    { col: 'D', header: 'Region', req: false, example: 'Gujarat', note: '' },
    { col: 'E', header: 'Initial Password', req: false, example: '', note: 'Blank = BM@1234' },
    { col: 'F', header: 'Business Head Email', req: false, example: 'bh1@yourco.com', note: 'Links BM to their BH' },
  ],
};

export default function ImportData() {
  const { user } = useAuth();
  const [tab, setTab] = useState('dealers');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const visibleTabs = TABS.filter(t => t.role.includes(user?.role));

  const downloadTemplate = () => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    window.open(`${base}/import/template/${tab}?token=${localStorage.getItem('token')}`, '_blank');
  };

  const handleImport = async () => {
    if (!file) return toast.error('Please select an Excel file first');
    setLoading(true); setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post(`/import/${tab}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data);
      data.success > 0 ? toast.success(data.message) : toast.error(data.message);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally { setLoading(false); }
  };

  const cols = COLUMNS[tab] || [];

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-1">Bulk Data Import</h1>
      <p className="text-sm text-gray-500 mb-6">Upload your data via Excel. Safe to re-upload — existing records update, no duplicates.</p>

      <div className="flex gap-2 mb-6 flex-wrap">
        {visibleTabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setResult(null); setFile(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t.id ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="card space-y-6">
        {/* Step 1 */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold">1</span>
            <h3 className="font-semibold text-gray-900">Download Template</h3>
          </div>
          <button onClick={downloadTemplate} className="btn-secondary">
            📥 Download {tab === 'dealers' ? 'Dealer' : tab === 'salesmen' ? 'Salesman' : 'BM'} Template
          </button>
        </div>

        {/* Column guide */}
        <div className="bg-blue-50 rounded-xl p-4">
          <p className="text-sm font-semibold text-blue-800 mb-3">Column Guide — fill in this exact order:</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-blue-200">
                  <th className="text-left py-1.5 text-blue-700 pr-3">Col</th>
                  <th className="text-left py-1.5 text-blue-700 pr-3">Header</th>
                  <th className="text-left py-1.5 text-blue-700 pr-3">Required</th>
                  <th className="text-left py-1.5 text-blue-700 pr-3">Example</th>
                  <th className="text-left py-1.5 text-blue-700">Note</th>
                </tr>
              </thead>
              <tbody>
                {cols.map(c => (
                  <tr key={c.col} className="border-b border-blue-100 last:border-0">
                    <td className="py-1.5 pr-3 font-bold text-blue-800">{c.col}</td>
                    <td className="py-1.5 pr-3 text-gray-700">{c.header}</td>
                    <td className="py-1.5 pr-3">{c.req ? <span className="text-red-500 font-bold">Required</span> : <span className="text-gray-400">Optional</span>}</td>
                    <td className="py-1.5 pr-3 text-gray-600 font-mono">{c.example || '-'}</td>
                    <td className="py-1.5 text-gray-400 italic">{c.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-blue-600 mt-3">⚠️ Do NOT change the column headers in the template. Start filling data from Row 2.</p>
        </div>

        {/* Step 2 */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-bold">2</span>
            <h3 className="font-semibold text-gray-900">Upload Your Filled File</h3>
          </div>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" className="input" onChange={e => { setFile(e.target.files[0]); setResult(null); }} />
          {file && <p className="text-xs text-green-600 mt-1.5">✅ {file.name} ({(file.size / 1024).toFixed(1)} KB)</p>}
        </div>

        <button onClick={handleImport} disabled={!file || loading} className="btn-primary w-full py-3">
          {loading ? '⏳ Importing...' : `📤 Import ${tab === 'dealers' ? 'Dealers' : tab === 'salesmen' ? 'Salesmen' : 'Branch Managers'}`}
        </button>

        {result && (
          <div className={`rounded-xl p-4 ${result.failed === 0 ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
            <p className="font-semibold text-gray-900 mb-2">{result.message}</p>
            <p className="text-sm text-green-700">✅ Successfully imported: <strong>{result.success}</strong></p>
            {result.failed > 0 && <p className="text-sm text-red-600">❌ Failed: <strong>{result.failed}</strong></p>}
            {result.errors?.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium text-gray-600 mb-1">Error details:</p>
                <ul className="text-xs text-red-600 space-y-0.5 max-h-36 overflow-y-auto">
                  {result.errors.map((e, i) => <li key={i}>• {e}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
