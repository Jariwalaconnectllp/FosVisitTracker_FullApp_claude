export function purposeLabel(p) {
  const map = {
    FOLLOW_UP: 'Follow Up',
    NEW_BUSINESS: 'New Business',
    COMPLAINT: 'Complaint',
    DEMO: 'Demo',
    PAYMENT_COLLECTION: 'Payment Collection',
    RELATIONSHIP_VISIT: 'Relationship Visit',
    OTHER: 'Other',
  };
  return map[p] || p;
}

export function statusBadge(status) {
  const map = { COMPLETED: 'badge-green', PLANNED: 'badge-blue', CANCELLED: 'badge-red' };
  return map[status] || 'badge-gray';
}

export function categoryBadge(cat) {
  const map = { PLATINUM: 'badge-blue', GOLD: 'badge-amber', SILVER: 'badge-gray', GENERAL: 'badge-gray' };
  return map[cat] || 'badge-gray';
}
