import React from "react";
import { useSettings } from "../../hooks/useSettings";
import SettingsForm from "./SettingsForm";

const SettingsPage: React.FC = () => {
  const { settings, loading, saving, error, updateLocal, save } = useSettings();

  const handleSave = () => {
    void save();
  };

  return (
    <div className="page settings-page">
      <h2 className="page__title">设置</h2>
      <SettingsForm
        settings={settings}
        loading={loading}
        saving={saving}
        error={error}
        onChange={updateLocal}
        onSave={handleSave}
      />
    </div>
  );
};

export default SettingsPage;
