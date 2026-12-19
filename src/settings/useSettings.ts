import { useState, useEffect } from 'react';
import { SettingsService } from './service';
import { TeacherSettings } from './types';

export function useSettings(): TeacherSettings {
  const [settings, setSettings] = useState<TeacherSettings>(() => SettingsService.getSettings());

  useEffect(() => {
    const handleUpdate = (e: any) => {
      if (e.detail) {
        setSettings(e.detail);
      }
    };

    window.addEventListener('mathteacher_settings_updated', handleUpdate);
    return () => {
      window.removeEventListener('mathteacher_settings_updated', handleUpdate);
    };
  }, []);

  return settings;
}
