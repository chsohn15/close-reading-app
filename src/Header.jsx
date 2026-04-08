const LENSES = [
  { id: 'tone', label: 'Tone' },
  { id: 'device', label: 'Devices' },
  { id: 'theme', label: 'Themes' },
  { id: 'none', label: 'None' },
];

export default function Header({ activeLens, onLensChange, mode, onHome, onNewPassage }) {
  return (
    <div className="cr-header">
      <button className="cr-logo-btn" onClick={onHome}>
        Close Reader <span>beta</span>
      </button>
      {mode === 'reading' && (
        <div className="cr-header-right">
          <button className="cr-new-passage-btn" onClick={onNewPassage}>
            + New passage
          </button>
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
      )}
    </div>
  );
}
