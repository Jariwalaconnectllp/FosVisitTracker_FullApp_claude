export function getAchievementColor(pct) {
  if (pct >= 100) return { bar: 'bg-green-500', text: 'text-green-600', badge: 'badge-green' };
  if (pct >= 50) return { bar: 'bg-amber-500', text: 'text-amber-600', badge: 'badge-amber' };
  return { bar: 'bg-red-500', text: 'text-red-600', badge: 'badge-red' };
}

export default function VisitProgressBar({ done, target, showLabel = true }) {
  const pct = target > 0 ? Math.min(Math.round((done / target) * 100), 100) : 0;
  const colors = getAchievementColor(target > 0 ? Math.round((done / target) * 100) : 0);
  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{done} / {target} visits</span>
          <span className={colors.text}>{target > 0 ? Math.round((done / target) * 100) : 0}%</span>
        </div>
      )}
      <div className="progress-bar">
        <div className={`progress-fill ${colors.bar}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
