const LENSES = [
  { id: 'tone', label: 'Tone' },
  { id: 'device', label: 'Devices' },
  { id: 'theme', label: 'Themes' },
  { id: 'none', label: 'None' },
];

export default function Header({ activeLens, onLensChange }) {
  return (
    <div className="cr-header">
      <div className="cr-logo">
        Close Reader <span>beta</span>
      </div>
      <div className="cr-lens-group">
        {LENSES.map(lens => (
          <button
            key={lens.id}
            className={`cr-lens${activeLens === lens.id ? ' active' : ''}`}
            onClick={() => onLensChange(lens.id === activeLens ? null : lens.id)}
          >
            {lens.label}
          </button>
        ))}
      </div>
    </div>
  );
}
