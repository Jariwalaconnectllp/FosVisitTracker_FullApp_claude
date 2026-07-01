import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ImportData() {
  const [tab, setTab] = useState('dealers');
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const downloadTemplate = async (type) => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    window.open(`${base}/import/template/${type}?token=${localStorage.getItem('token')}`, '_blank');
  };

  const handleImport = async () => {
    if (!file) return toast.error('Please select an Excel file first');
    setLoading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post(`/import/${tab}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data);
      if (data.success > 0) toast.success(data.message);
      else toast.error(data.message);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-1">Bulk Data Import</h1>
      <p className="text-sm text-gray-500 mb-6">Upload your dealers or salesmen data via Excel file</p>

      {/* Tab Switch */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => { setTab('dealers'); setResult(null); setFile(null); }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'dealers' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          🏪 Import Dealers
        </button>
        <button onClick={() => { setTab('salesmen'); setResult(null); setFile(null); }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'salesmen' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
          👥 Import Salesmen
        </button>
      </div>

      <div className="card space-y-6">
        {/* Step 1 */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Step 1 — Download the Template</h3>
          <p className="text-sm text-gray-500 mb-3">
            Download the blank Excel template. Fill in your data (do not change the column headers).
          </p>
          <button onClick={() => downloadTemplate(tab)} className="btn-secondary">
            📥 Download {tab === 'dealers' ? 'Dealer' : 'Salesman'} Template
          </button>
        </div>

        {/* Template instructions */}
        <div className="bg-blue-50 rounded-lg p-4 text-sm">
          {tab === 'dealers' ? (
            <>
              <p className="font-semibold text-blue-800 mb-2">Dealer Template Columns:</p>
              <table className="w-full text-xs text-blue-700">
                <thead><tr className="border-b border-blue-200"><th className="text-left py-1">Column</th><th className="text-left py-1">Required</th><th className="text-left py-1">Example</th></tr></thead>
                <tbody>
                  <tr><td className="py-1">A: Dealer Code</td><td>✅ Yes</td><td>GJ001</td></tr>
                  <tr><td className="py-1">B: Dealer Name</td><td>✅ Yes</td><td>Haresh Electricals</td></tr>
                  <tr><td className="py-1">C: Shop Name</td><td>No</td><td>Haresh Electricals & Hardware</td></tr>
                  <tr><td className="py-1">D: Phone</td><td>No</td><td>9876543210</td></tr>
                  <tr><td className="py-1">E: City</td><td>No</td><td>Surat</td></tr>
                  <tr><td className="py-1">F: Region</td><td>No</td><td>Gujarat</td></tr>
                  <tr><td className="py-1">G: Address</td><td>No</td><td>Ring Road, Surat</td></tr>
                  <tr><td className="py-1">H: Category</td><td>No</td><td>PLATINUM / GOLD / SILVER / GENERAL</td></tr>
                </tbody>
              </table>
              <p className="mt-2 text-blue-600">💡 If a Dealer Code already exists, the record will be updated (not duplicated)</p>
            </>
          ) : (
            <>
              <p className="font-semibold text-blue-800 mb-2">Salesman Template Columns:</p>
              <table className="w-full text-xs text-blue-700">
                <thead><tr className="border-b border-blue-200"><th className="text-left py-1">Column</th><th className="text-left py-1">Required</th><th className="text-left py-1">Example</th></tr></thead>
                <tbody>
                  <tr><td className="py-1">A: Full Name</td><td>✅ Yes</td><td>Amit Patel</td></tr>
                  <tr><td className="py-1">B: Email</td><td>✅ Yes</td><td>amit@yourcompany.com</td></tr>
                  <tr><td className="py-1">C: Phone</td><td>No</td><td>9876543210</td></tr>
                  <tr><td className="py-1">D: Region</td><td>No</td><td>Gujarat</td></tr>
                  <tr><td className="py-1">E: Initial Password</td><td>No</td><td>Leave blank = Sales@1234</td></tr>
                </tbody>
              </table>
              <p className="mt-2 text-blue-600">💡 If email already exists, name/phone/region will be updated. Password not changed on update.</p>
            </>
          )}
        </div>

        {/* Step 2 */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Step 2 — Upload Your Filled File</h3>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" className="input" onChange={(e) => { setFile(e.target.files[0]); setResult(null); }} />
          {file && <p className="text-xs text-green-600 mt-1">✅ Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)</p>}
        </div>

        <button onClick={handleImport} disabled={!file || loading} className="btn-primary w-full py-3">
          {loading ? 'Importing...' : `📤 Import ${tab === 'dealers' ? 'Dealers' : 'Salesmen'}`}
        </button>

        {/* Result */}
        {result && (
          <div className={`rounded-lg p-4 ${result.failed === 0 ? 'bg-green-50 border border-green-200' : 'bg-amber-50 border border-amber-200'}`}>
            <p className="font-semibold text-gray-900 mb-1">{result.message}</p>
            <p className="text-sm text-green-700">✅ Successfully imported: {result.success}</p>
            {result.failed > 0 && <p className="text-sm text-red-600">❌ Failed: {result.failed}</p>}
            {result.errors?.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium text-gray-600 mb-1">Errors:</p>
                <ul className="text-xs text-red-600 space-y-0.5 max-h-32 overflow-y-auto">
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
