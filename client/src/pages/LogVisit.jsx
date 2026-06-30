import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import SearchableDropdown from '../components/common/SearchableDropdown';

const PURPOSES = [
  { value: 'FOLLOW_UP', label: 'Follow Up' },
  { value: 'NEW_BUSINESS', label: 'New Business' },
  { value: 'COMPLAINT', label: 'Complaint' },
  { value: 'DEMO', label: 'Demo' },
  { value: 'PAYMENT_COLLECTION', label: 'Payment Collection' },
  { value: 'RELATIONSHIP_VISIT', label: 'Relationship Visit' },
  { value: 'OTHER', label: 'Other' },
];

export default function LogVisit() {
  const navigate = useNavigate();
  const [dealer, setDealer] = useState(null);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [visitTime, setVisitTime] = useState(new Date().toTimeString().slice(0, 5));
  const [purpose, setPurpose] = useState('FOLLOW_UP');
  const [remarks, setRemarks] = useState('');
  const [outcome, setOutcome] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [status, setStatus] = useState('COMPLETED');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [gps, setGps] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const fetchDealers = useCallback(async (q) => {
    const { data } = await api.get('/dealers', { params: { search: q, limit: 10 } });
    return data.dealers;
  }, []);

  const captureGPS = () => {
    if (!navigator.geolocation) return toast.error('GPS not supported on this device');
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGpsLoading(false); toast.success('Location captured'); },
      () => { setGpsLoading(false); toast.error('Could not get location'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dealer) return toast.error('Please select a dealer');
    if (remarks.trim().length < 20) return toast.error('Remarks must be at least 20 characters');

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('dealerId', dealer.id);
      formData.append('visitDate', visitDate);
      formData.append('visitTime', visitTime);
      formData.append('purpose', purpose);
      formData.append('remarks', remarks);
      formData.append('outcome', outcome);
      formData.append('nextAction', nextAction);
      formData.append('status', status);
      if (gps) { formData.append('checkInLat', gps.lat); formData.append('checkInLng', gps.lng); }
      if (photo) formData.append('photo', photo);

      await api.post('/visits', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Visit logged successfully!');
      navigate('/my-visits');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log visit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-1">Log a Visit</h1>
      <p className="text-sm text-gray-500 mb-6">Record details of your dealer visit</p>

      <form onSubmit={handleSubmit} className="card space-y-5">
        <div>
          <label className="label">Select Dealer *</label>
          <SearchableDropdown
            value={dealer}
            onChange={setDealer}
            fetchOptions={fetchDealers}
            placeholder="Search dealer by name, shop or code..."
            renderOption={(d) => (
              <div>
                <p className="font-medium text-gray-800">{d.name}</p>
                <p className="text-xs text-gray-400">{d.shopName} • {d.city} • {d.dealerCode}</p>
              </div>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Visit Date *</label>
            <input type="date" required className="input" value={visitDate} max={new Date().toISOString().split('T')[0]} onChange={(e) => setVisitDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Visit Time</label>
            <input type="time" className="input" value={visitTime} onChange={(e) => setVisitTime(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Purpose *</label>
            <select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
              {PURPOSES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="COMPLETED">Completed</option>
              <option value="PLANNED">Planned</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Remarks * <span className="text-gray-400 font-normal">(min 20 characters)</span></label>
          <textarea required rows={3} className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="What was discussed during the visit..." />
          <p className="text-xs text-gray-400 mt-1">{remarks.length}/20 minimum</p>
        </div>

        <div>
          <label className="label">Outcome</label>
          <textarea rows={2} className="input" value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="What was achieved..." />
        </div>

        <div>
          <label className="label">Next Action</label>
          <textarea rows={2} className="input" value={nextAction} onChange={(e) => setNextAction(e.target.value)} placeholder="What needs to be done next..." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Photo Proof</label>
            <input type="file" ref={fileRef} accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
            <button type="button" onClick={() => fileRef.current.click()} className="btn-secondary w-full">
              📷 {photo ? 'Change Photo' : 'Capture / Upload'}
            </button>
            {photoPreview && <img src={photoPreview} alt="preview" className="mt-2 rounded-lg w-full h-32 object-cover" />}
          </div>
          <div>
            <label className="label">GPS Location</label>
            <button type="button" onClick={captureGPS} disabled={gpsLoading} className="btn-secondary w-full">
              {gpsLoading ? 'Getting location...' : gps ? '✅ Location Captured' : '📍 Capture Location'}
            </button>
            {gps && <p className="text-xs text-gray-400 mt-2">{gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}</p>}
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
          {submitting ? 'Saving...' : '✅ Submit Visit'}
        </button>
      </form>
    </div>
  );
}
