export default function StatCard({ label, value, sublabel, color = 'blue', icon }) {
  const colors = {
    blue: 'text-blue-600 bg-blue-50',
    green: 'text-green-600 bg-green-50',
    amber: 'text-amber-600 bg-amber-50',
    red: 'text-red-600 bg-red-50',
    gray: 'text-gray-600 bg-gray-50',
  };
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</span>
        {icon && <span className={`text-lg w-8 h-8 flex items-center justify-center rounded-lg ${colors[color]}`}>{icon}</span>}
      </div>
      <span className={`text-3xl font-bold mt-1 ${colors[color].split(' ')[0]}`}>{value}</span>
      {sublabel && <span className="text-xs text-gray-400 mt-1">{sublabel}</span>}
    </div>
  );
}
