import { defineStore } from "pinia";
import { ref } from "vue";
import {
  defaultLayout,
  LAYOUT_SETTING_KEY,
  normalizeLayout,
  type PanelLayout
} from "@/model/layout";
import type { SettingsRepository } from "@/model/settings";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface SettingsDependencies {
  settings: SettingsRepository;
}

export const useSettingsStore = defineStore("settings", () => {
  const layout = ref<PanelLayout>(defaultLayout());

  let deps: SettingsDependencies | null = null;

  const init = (dependencies: SettingsDependencies) => {
    deps = dependencies;
  };

  const save = async () => {
    if (!deps) return;
    await deps.settings.save(LAYOUT_SETTING_KEY, JSON.stringify(layout.value));
  };

  const load = async () => {
    if (!deps) return;
    const stored = await deps.settings.load(LAYOUT_SETTING_KEY);
    if (stored === null) return;

    try {
      layout.value = normalizeLayout(JSON.parse(stored));
    } catch {
      layout.value = defaultLayout();
    }
  };

  const setLayout = async (next: PanelLayout) => {
    layout.value = normalizeLayout(next);
    await save();
  };

  const resetLayout = async () => {
    layout.value = defaultLayout();
    await save();
  };

  return { layout, init, load, save, setLayout, resetLayout };
});
