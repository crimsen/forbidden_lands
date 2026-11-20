import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useSettingsStore } from "./settings";
import { createMemorySettingsRepository } from "@/infrastructure/memory";
import { defaultLayout, LAYOUT_SETTING_KEY } from "@/model/layout";

describe("settings store", () => {
  beforeEach(() => setActivePinia(createPinia()));

  const setup = () => {
    const repo = createMemorySettingsRepository();
    const store = useSettingsStore();
    store.init({ settings: repo });
    return { store, repo };
  };

  it("starts with the default layout", async () => {
    const { store } = setup();
    await store.load();
    expect(store.layout).toEqual(defaultLayout());
  });

  it("persists a changed order and width", async () => {
    const { store, repo } = setup();
    await store.setLayout([
      { id: "notes", span: 6 },
      ...defaultLayout().filter(entry => entry.id !== "notes")
    ]);

    const raw = await repo.load(LAYOUT_SETTING_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as { id: string; span: number }[])
      : [];
    expect(parsed[0]).toEqual({ id: "notes", span: 6 });

    setActivePinia(createPinia());
    const second = useSettingsStore();
    second.init({ settings: repo });
    await second.load();

    expect(second.layout[0]).toEqual({ id: "notes", span: 6 });
  });

  it("falls back to the default on broken JSON", async () => {
    const { store, repo } = setup();
    await repo.save(LAYOUT_SETTING_KEY, "{kaputt");

    await store.load();

    expect(store.layout).toEqual(defaultLayout());
  });

  it("resets to the default layout", async () => {
    const { store } = setup();
    await store.setLayout([{ id: "notes", span: 6 }]);

    await store.resetLayout();

    expect(store.layout).toEqual(defaultLayout());
  });
});
