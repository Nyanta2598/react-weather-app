export function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  size = 'md',
}) {
  return (
    <div
      className={`segmented-housing segmented-${size} ${className}`.trim()}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={`segmented-option ${selected ? 'is-selected' : ''}`}
            onClick={() => onChange(option.value)}
            aria-pressed={selected}
            aria-label={option.ariaLabel || option.label}
            title={option.title}
          >
            {option.icon && (
              <span className="segmented-icon" aria-hidden="true">
                {option.icon}
              </span>
            )}
            <span className="segmented-label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
