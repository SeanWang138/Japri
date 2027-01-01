type SegmentedProps<Value extends string> = {
  name: string;
  legend: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
};

export const Segmented = <Value extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled = false,
}: SegmentedProps<Value>) => (
  <fieldset disabled={disabled} className="flex rounded-lg bg-line p-1">
    <legend className="sr-only">{legend}</legend>
    {options.map((option) => (
      <label
        key={option.value}
        className="flex min-h-9 items-center rounded-md px-4 text-mist transition-colors has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-beam"
      >
        <input
          type="radio"
          name={name}
          value={option.value}
          checked={value === option.value}
          onChange={() => onChange(option.value)}
          className="sr-only"
        />
        {option.label}
      </label>
    ))}
  </fieldset>
);
