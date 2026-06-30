import { useState, useEffect, useRef, useCallback } from 'react';

export default function SearchableDropdown({ value, onChange, fetchOptions, placeholder = 'Search...', renderOption, getLabel, minChars = 0 }) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);
  const debounceRef = useRef(null);
  const cache = useRef({});

  useEffect(() => {
    if (value) setQuery(getLabel ? getLabel(value) : value.name);
  }, [value]);

  useEffect(() => {
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const search = useCallback((q) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (q.length < minChars) { setOptions([]); return; }
      if (cache.current[q]) { setOptions(cache.current[q]); return; }
      setLoading(true);
      try {
        const results = await fetchOptions(q);
        cache.current[q] = results;
        setOptions(results);
      } finally {
        setLoading(false);
      }
    }, 200); // fast debounce - 200ms
  }, [fetchOptions, minChars]);

  useEffect(() => { if (open) search(query); }, [query, open]);

  return (
    <div className="relative" ref={wrapRef}>
      <input
        className="input"
        placeholder={placeholder}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); onChange(null); setOpen(true); }}
        autoComplete="off"
      />
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {loading && <div className="px-4 py-3 text-sm text-gray-400">Searching...</div>}
          {!loading && options.length === 0 && <div className="px-4 py-3 text-sm text-gray-400">No results</div>}
          {!loading && options.map((opt) => (
            <div
              key={opt.id}
              className="px-4 py-2.5 text-sm hover:bg-blue-50 cursor-pointer border-b border-gray-50 last:border-0"
              onClick={() => { onChange(opt); setQuery(getLabel ? getLabel(opt) : opt.name); setOpen(false); }}
            >
              {renderOption ? renderOption(opt) : opt.name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
