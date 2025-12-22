import React from "react";
import type { Settings } from "../../types";
import NumberStepper from "./NumberStepper";

interface SettingsFormProps {
  settings: Settings;
  loading: boolean;
  saving: boolean;
  error: string | null;
  onChange: (partial: Partial<Settings>) => void;
  onSave: () => void;
}

const SettingsForm: React.FC<SettingsFormProps> = ({
  settings,
  loading,
  saving,
  error,
  onChange,
  onSave,
}) => {
  const [successMessage, setSuccessMessage] = React.useState<string | null>(
    null,
  );
  const previousSavingRef = React.useRef(saving);

  React.useEffect(() => {
    const previousSaving = previousSavingRef.current;

    if (previousSaving && !saving) {
      if (!error) {
        setSuccessMessage("保存成功");
      } else {
        setSuccessMessage(null);
      }
    }

    previousSavingRef.current = saving;
  }, [saving, error]);

  React.useEffect(() => {
    if (!successMessage) return;

    const timer = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const handleNumberChange = (key: keyof Settings) => (value: number) => {
    if (Number.isNaN(value)) return;
    onChange({ [key]: value } as Partial<Settings>);
  };

  const handleCheckboxChange = (key: keyof Settings) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange({ [key]: e.target.checked } as Partial<Settings>);
    };

  return (
    <form
      className="settings-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <div className="settings-form__grid">
        <div className="settings-form__group">
          <label className="settings-form__label" htmlFor="focusDuration">
            专注时间（分钟）
          </label>
          <NumberStepper
            id="focusDuration"
            min={1}
            max={60}
            step={5}
            value={settings.focusDuration}
            onChange={handleNumberChange("focusDuration")}
          />
        </div>
        <div className="settings-form__group">
          <label className="settings-form__label" htmlFor="shortBreakDuration">
            短休息（分钟）
          </label>
          <NumberStepper
            id="shortBreakDuration"
            min={1}
            max={30}
            step={1}
            value={settings.shortBreakDuration}
            onChange={handleNumberChange("shortBreakDuration")}
          />
        </div>
        <div className="settings-form__group">
          <label className="settings-form__label" htmlFor="longBreakDuration">
            长休息（分钟）
          </label>
          <NumberStepper
            id="longBreakDuration"
            min={1}
            max={60}
            step={5}
            value={settings.longBreakDuration}
            onChange={handleNumberChange("longBreakDuration")}
          />
        </div>
        <div className="settings-form__group">
          <label className="settings-form__label" htmlFor="roundsBeforeLongBreak">
            长休息前轮次数
          </label>
          <NumberStepper
            id="roundsBeforeLongBreak"
            min={1}
            max={10}
            step={1}
            value={settings.roundsBeforeLongBreak}
            onChange={handleNumberChange("roundsBeforeLongBreak")}
          />
        </div>
      </div>

      <div className="settings-form__toggles">
        <label className="settings-form__toggle">
          <input
            type="checkbox"
            checked={settings.autoStartBreaks}
            onChange={handleCheckboxChange("autoStartBreaks")}
          />
          <span>专注结束后自动开始休息</span>
        </label>
        <label className="settings-form__toggle">
          <input
            type="checkbox"
            checked={settings.autoStartFocus}
            onChange={handleCheckboxChange("autoStartFocus")}
          />
          <span>休息结束后自动开始下一轮专注</span>
        </label>
        <label className="settings-form__toggle">
          <input
            type="checkbox"
            checked={settings.notificationEnabled}
            onChange={handleCheckboxChange("notificationEnabled")}
          />
          <span>启用系统通知</span>
        </label>
      </div>

      {error && <div className="page-error">{error}</div>}
      {successMessage && !error && (
        <div
          className="settings-form__success"
          style={{ marginTop: 8, color: "#16a34a", fontSize: 14 }}
        >
          {successMessage}
        </div>
      )}

      <div className="settings-form__actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || saving}
        >
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
    </form>
  );
};

export default SettingsForm;
