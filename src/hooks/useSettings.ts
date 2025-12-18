import { useCallback, useEffect, useState } from "react";
import { DEFAULT_SETTINGS, Settings } from "../types";
import { settingsGet, settingsSave } from "../services/tauri";

interface UseSettingsResult {
  settings: Settings;
  loading: boolean;
  saving: boolean;
  error: string | null;
  load: () => Promise<void>;
  updateLocal: (partial: Partial<Settings>) => void;
  save: () => Promise<void>;
}

export function useSettings(): UseSettingsResult {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const remote = await settingsGet();
      setSettings(remote);
    } catch (e) {
      setError((e as Error).message ?? "加载设置失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateLocal = useCallback((partial: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      await settingsSave(settings);
    } catch (e) {
      setError((e as Error).message ?? "保存设置失败");
    } finally {
      setSaving(false);
    }
  }, [settings]);

  return {
    settings,
    loading,
    saving,
    error,
    load,
    updateLocal,
    save,
  };
}
