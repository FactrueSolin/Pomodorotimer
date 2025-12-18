import React from "react";

interface NumberStepperProps {
  id?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  className?: string;
}

const NumberStepper: React.FC<NumberStepperProps> = ({
  id,
  value,
  min,
  max,
  step = 1,
  disabled,
  onChange,
  className,
}) => {
  const clamp = (val: number) => {
    let next = val;
    if (typeof min === "number") {
      next = Math.max(min, next);
    }
    if (typeof max === "number") {
      next = Math.min(max, next);
    }
    return next;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Number(e.target.value);
    if (Number.isNaN(raw)) return;
    const next = clamp(raw);
    if (next !== value) {
      onChange(next);
    }
  };

  const handleStep = (delta: number) => {
    const base = Number.isFinite(value) ? value : 0;
    const next = clamp(base + delta * step);
    if (next !== value) {
      onChange(next);
    }
  };

  const containerClassName = ["number-stepper", className].filter(Boolean).join(" ");

  return (
    <div className={containerClassName}>
      <button
        type="button"
        className="number-stepper__button number-stepper__button--decrement"
        onClick={() => handleStep(-1)}
        disabled={disabled || (typeof min === "number" && value <= min)}
        aria-label="减少"
      >
        -
      </button>
      <input
        id={id}
        type="number"
        className="number-stepper__input"
        value={value}
        onChange={handleInputChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
      />
      <button
        type="button"
        className="number-stepper__button number-stepper__button--increment"
        onClick={() => handleStep(1)}
        disabled={disabled || (typeof max === "number" && value >= max)}
        aria-label="增加"
      >
        +
      </button>
    </div>
  );
};

export default NumberStepper;
