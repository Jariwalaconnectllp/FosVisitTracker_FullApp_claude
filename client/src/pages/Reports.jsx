import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../services/api';
import SearchableDropdown from '../components/common/SearchableDropdown';
import Loader from '../components/common/Loader';
import { formatDate, formatDateTime, MONTHS, currentMonthYear, timeAgoLabel } from '../utils/dateHelpers';
import { purposeLabel, categoryBadge } from '../utils/formatters';

const TABS = [
  { id: 'dealer-visits', label: 'Dealer Visit Report' },
  { id: 'date-range', label: '📅 Date Range Report' },
  { id: 'salesman-perf', label: 'Salesman Performance' },
  { id: 'monthly-summary', label: 'Monthly Summary' },
  { id: 'dealer-coverage', label: 'Dealer Coverage' },
  { id: 'purpose', label: 'Purpose Analysis' },
  { id: 'bm-vs-salesman', label: 'BM vs Salesman' },
];

const COLORS = ['#2563eb', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#84cc16'];

export default function Reports() {
  const [tab, setTab] = useState('dealer-visits');
  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-1">Reports</h1>
      <p className="text-sm text-gray-500 mb-6">Visit analytics and performance reports</p>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${tab === t.id ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dealer-visits' && <DealerVisitReport />}
      {tab === 'date-range' && <DateRangeReport />}
      {tab === 'salesman-perf' && <SalesmanPerformanceReport />}
      {tab === 'monthly-summary' && <MonthlySummaryReport />}
      {tab === 'dealer-coverage' && <DealerCoverageReport />}
      {tab === 'purpose' && <PurposeAnalysisReport />}
      {tab === 'bm-vs-salesman' && <BMvsSalesmanReport />}
    </div>
  );
}

function DealerVisitReport() {
  const { month: curM, year: curY } = currentMonthYear();
  const [dealer, setDealer] = useState(null);
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchDealers = useCallback(async (q) => {
    const { data } = await api.get('/dealers', { params: { search: q, limit: 10 } });
    return data.dealers;
  }, []);

  useEffect(() => {
    if (!dealer) return;
    setLoading(true);
    api.get('/reports/dealer-visits', { params: { dealerId: dealer.id, month, year } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [dealer, month, year]);

  const exportExcel = () => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    window.open(`${base}/reports/export/excel?type=dealer-visits&dealerId=${dealer.id}&month=${month}&year=${year}&token=${localStorage.getItem('token')}`, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[250px]">
          <label className="label">Select Dealer</label>
          <SearchableDropdown value={dealer} onChange={setDealer} fetchOptions={fetchDealers} placeholder="Search dealer..." renderOption={(d) => <div><p className="font-medium">{d.name}</p><p className="text-xs text-gray-400">{d.city}</p></div>} />
        </div>
        <div><label className="label">Month</label><select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}</select></div>
        <div><label className="label">Year</label><select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[curY, curY-1].map(y => <option key={y} value={y}>{y}</option>)}</select></div>
      </div>

      {loading && <Loader full />}

      {data && !loading && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="stat-card"><span className="text-xs text-gray-500 uppercase">Total Visits</span><span className="text-3xl font-bold text-blue-600">{data.summary.total}</span></div>
            <div className="stat-card"><span className="text-xs text-gray-500 uppercase">Salesman Visits</span><span className="text-3xl font-bold text-green-600">{data.summary.salesmanVisits}</span></div>
            <div className="stat-card"><span className="text-xs text-gray-500 uppercase">BM Visits</span><span className="text-3xl font-bold text-amber-600">{data.summary.bmVisits}</span></div>
          </div>

          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-900">{data.dealer?.name} — Visit History</h3>
              <button onClick={exportExcel} className="btn-secondary text-xs">📥 Export Excel</button>
            </div>
            <div className="table-container">
              <table className="table">
                <thead><tr><th className="th">Date</th><th className="th">Visitor</th><th className="th">Role</th><th className="th">Purpose</th><th className="th">Remarks</th></tr></thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {data.visits.map(v => (
                    <tr key={v.id}>
                      <td className="td">{formatDate(v.visitDate)}</td>
                      <td className="td">{v.visitor.name}</td>
                      <td className="td"><span className={v.visitorRole === 'BM' ? 'badge-amber' : 'badge-blue'}>{v.visitorRole}</span></td>
                      <td className="td">{purposeLabel(v.purpose)}</td>
                      <td className="td max-w-xs truncate">{v.remarks}</td>
                    </tr>
                  ))}
                  {data.visits.length === 0 && <tr><td colSpan={5} className="td text-center py-8 text-gray-400">No visits in this period</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {!dealer && <div className="card text-center py-12 text-gray-400">Select a dealer to view their visit report</div>}
    </div>
  );
}

function SalesmanPerformanceReport() {
  const [salesman, setSalesman] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchSalesmen = useCallback(async (q) => {
    const { data } = await api.get('/salesmen');
    return data.filter(s => s.name.toLowerCase().includes(q.toLowerCase()));
  }, []);

  useEffect(() => {
    if (!salesman) return;
    setLoading(true);
    api.get('/reports/salesman-performance', { params: { salesmanId: salesman.id } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [salesman]);

  return (
    <div className="space-y-4">
      <div className="card">
        <label className="label">Select Salesman</label>
        <SearchableDropdown value={salesman} onChange={setSalesman} fetchOptions={fetchSalesmen} placeholder="Search salesman..." minChars={0} />
      </div>
      {loading && <Loader full />}
      {data && !loading && (
        <>
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">{data.salesman?.name} — Target vs Achieved</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.results.map(r => ({ name: `${MONTHS[r.month-1].slice(0,3)} ${r.year}`, Target: r.target, Achieved: r.done }))}>
                  <XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Legend />
                  <Bar dataKey="Target" fill="#94a3b8" radius={[4,4,0,0]} />
                  <Bar dataKey="Achieved" fill="#2563eb" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="table-container">
            <table className="table">
              <thead><tr><th className="th">Month</th><th className="th">Target</th><th className="th">Done</th><th className="th">%</th><th className="th">Dealers Visited</th></tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {data.results.map((r,i) => <tr key={i}><td className="td">{MONTHS[r.month-1]} {r.year}</td><td className="td">{r.target}</td><td className="td">{r.done}</td><td className="td">{r.pct}%</td><td className="td">{r.uniqueDealers}</td></tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function MonthlySummaryReport() {
  const { month: curM, year: curY } = currentMonthYear();
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/reports/monthly-summary', { params: { month, year } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [month, year]);

  const exportExcel = () => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    window.open(`${base}/reports/export/excel?type=monthly-summary&month=${month}&year=${year}&token=${localStorage.getItem('token')}`, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap gap-3 items-end justify-between">
        <div className="flex gap-3">
          <div><label className="label">Month</label><select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}</select></div>
          <div><label className="label">Year</label><select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[curY, curY-1].map(y => <option key={y} value={y}>{y}</option>)}</select></div>
        </div>
        <button onClick={exportExcel} className="btn-secondary text-xs">📥 Export Excel</button>
      </div>
      {loading ? <Loader full /> : (
        <>
          <div className="stat-card w-fit"><span className="text-xs text-gray-500 uppercase">BM Visits This Month</span><span className="text-3xl font-bold text-amber-600">{data?.bmVisits}</span></div>
          <div className="table-container">
            <table className="table">
              <thead><tr><th className="th">Salesman</th><th className="th">Target</th><th className="th">Visits</th><th className="th">%</th><th className="th">Dealers Covered</th></tr></thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {data?.salesmen.map(s => <tr key={s.id}><td className="td font-medium">{s.name}</td><td className="td">{s.target}</td><td className="td">{s.done}</td><td className="td">{s.pct}%</td><td className="td">{s.dealersCovered}</td></tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function DealerCoverageReport() {
  const { month: curM, year: curY } = currentMonthYear();
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOnlyGaps, setShowOnlyGaps] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get('/reports/dealer-coverage', { params: { month, year } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [month, year]);

  const filtered = showOnlyGaps ? data.filter(d => d.needsAttention) : data;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap gap-3 items-end">
        <div><label className="label">Month</label><select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}</select></div>
        <div><label className="label">Year</label><select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[curY, curY-1].map(y => <option key={y} value={y}>{y}</option>)}</select></div>
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer pb-2.5">
          <input type="checkbox" checked={showOnlyGaps} onChange={(e) => setShowOnlyGaps(e.target.checked)} /> Show only dealers needing attention (30+ days)
        </label>
      </div>
      {loading ? <Loader full /> : (
        <div className="table-container">
          <table className="table">
            <thead><tr><th className="th">Dealer</th><th className="th">City</th><th className="th">Category</th><th className="th">Visits This Month</th><th className="th">Last Visited</th></tr></thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.map(d => (
                <tr key={d.id} className={d.needsAttention ? 'bg-red-50' : ''}>
                  <td className="td font-medium">{d.name}</td>
                  <td className="td text-gray-500">{d.city}</td>
                  <td className="td"><span className={categoryBadge(d.category)}>{d.category}</span></td>
                  <td className="td">{d.visitsThisMonth}</td>
                  <td className="td"><span className={d.needsAttention ? 'text-red-600 font-medium' : 'text-gray-500'}>{timeAgoLabel(d.lastVisited)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PurposeAnalysisReport() {
  const { month: curM, year: curY } = currentMonthYear();
  const [month, setMonth] = useState(curM);
  const [year, setYear] = useState(curY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/reports/purpose-analysis', { params: { month, year } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [month, year]);

  return (
    <div className="space-y-4">
      <div className="card flex gap-3">
        <div><label className="label">Month</label><select className="input" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m,i) => <option key={i} value={i+1}>{m}</option>)}</select></div>
        <div><label className="label">Year</label><select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[curY, curY-1].map(y => <option key={y} value={y}>{y}</option>)}</select></div>
      </div>
      {loading ? <Loader full /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Visit Purpose Breakdown</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.breakdown} dataKey="count" nameKey="purpose" cx="50%" cy="50%" outerRadius={90} label={(d) => `${d.pct}%`}>
                    {data?.breakdown.map((d, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Details (Total: {data?.total})</h3>
            <table className="table">
              <thead><tr><th className="th">Purpose</th><th className="th">Count</th><th className="th">%</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {data?.breakdown.map((b, i) => <tr key={i}><td className="td">{purposeLabel(b.purpose)}</td><td className="td">{b.count}</td><td className="td">{b.pct}%</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function DateRangeReport() {
  const now = new Date();
  const firstDay = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
  const today = now.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(firstDay);
  const [toDate, setToDate] = useState(today);
  const [salesman, setSalesman] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchSalesmen = useCallback(async (q) => {
    const { data } = await api.get('/salesmen');
    return data.filter(s => s.name.toLowerCase().includes(q.toLowerCase()));
  }, []);

  const run = async () => {
    setLoading(true);
    try {
      const params = { fromDate, toDate };
      if (salesman) params.salesmanId = salesman.id;
      const { data } = await api.get('/reports/salesman-date-range', { params });
      setData(data);
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = () => {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    const smParam = salesman ? `&salesmanId=${salesman.id}` : '';
    window.open(`${base}/reports/export/excel?type=date-range&fromDate=${fromDate}&toDate=${toDate}${smParam}&token=${localStorage.getItem('token')}`, '_blank');
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">From Date</label>
          <input type="date" className="input" value={fromDate} max={toDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <label className="label">To Date</label>
          <input type="date" className="input" value={toDate} min={fromDate} max={today} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div className="flex-1 min-w-[220px]">
          <label className="label">Salesman (optional — leave blank for all)</label>
          <SearchableDropdown value={salesman} onChange={setSalesman} fetchOptions={fetchSalesmen} placeholder="All salesmen..." minChars={0} />
        </div>
        <button onClick={run} disabled={loading} className="btn-primary">
          {loading ? 'Loading...' : '🔍 Run Report'}
        </button>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="stat-card"><span className="text-xs text-gray-500 uppercase">Total Visits</span><span className="text-3xl font-bold text-blue-600">{data.summary.total}</span><span className="text-xs text-gray-400">{formatDate(data.summary.fromDate)} → {formatDate(data.summary.toDate)}</span></div>
            {data.summary.byVisitor.map((v, i) => (
              <div key={i} className="stat-card">
                <span className="text-xs text-gray-500 uppercase">{v.name} ({v.role})</span>
                <span className="text-3xl font-bold text-green-600">{v.count}</span>
                <span className="text-xs text-gray-400">visits in range</span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-900">Visit Details ({data.visits.length})</h3>
              <button onClick={exportExcel} className="btn-secondary text-xs">📥 Export Excel</button>
            </div>
            <div className="table-container">
              <table className="table">
                <thead><tr>
                  <th className="th">Visit Date</th>
                  <th className="th">Uploaded At</th>
                  <th className="th">Visitor</th>
                  <th className="th">Role</th>
                  <th className="th">Dealer</th>
                  <th className="th">City</th>
                  <th className="th">Purpose</th>
                  <th className="th">Remarks</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {data.visits.map(v => (
                    <tr key={v.id}>
                      <td className="td">{formatDate(v.visitDate)}</td>
                      <td className="td text-xs text-gray-400">{formatDateTime(v.createdAt)}</td>
                      <td className="td font-medium">{v.visitor.name}</td>
                      <td className="td"><span className={v.visitorRole === 'BM' ? 'badge-amber' : 'badge-blue'}>{v.visitorRole}</span></td>
                      <td className="td">{v.dealer?.name}</td>
                      <td className="td text-gray-400">{v.dealer?.city}</td>
                      <td className="td">{purposeLabel(v.purpose)}</td>
                      <td className="td max-w-xs truncate text-gray-500">{v.remarks}</td>
                    </tr>
                  ))}
                  {data.visits.length === 0 && <tr><td colSpan={8} className="td text-center py-8 text-gray-400">No visits found in this date range</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function BMvsSalesmanReport() {
  const [dealer, setDealer] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchDealers = useCallback(async (q) => {
    const { data } = await api.get('/dealers', { params: { search: q, limit: 10 } });
    return data.dealers;
  }, []);

  useEffect(() => {
    if (!dealer) return;
    setLoading(true);
    api.get('/reports/bm-vs-salesman', { params: { dealerId: dealer.id } }).then(r => setData(r.data)).finally(() => setLoading(false));
  }, [dealer]);

  return (
    <div className="space-y-4">
      <div className="card">
        <label className="label">Select Dealer</label>
        <SearchableDropdown value={dealer} onChange={setDealer} fetchOptions={fetchDealers} placeholder="Search dealer..." renderOption={(d) => <div><p className="font-medium">{d.name}</p><p className="text-xs text-gray-400">{d.city}</p></div>} />
      </div>
      {loading && <Loader full />}
      {data && !loading && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">{data.dealer?.name} — Last 6 Months Comparison</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.data}>
                <XAxis dataKey="label" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Legend />
                <Bar dataKey="salesmanVisits" name="Salesman Visits" fill="#2563eb" radius={[4,4,0,0]} />
                <Bar dataKey="bmVisits" name="BM Visits" fill="#f59e0b" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
