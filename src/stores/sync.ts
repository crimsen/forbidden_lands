import { defineStore } from "pinia";
import { ref } from "vue";
import { Notify } from "quasar";
import type {
  SyncConflict,
  SyncDecision,
  SyncReport,
  SyncRepository
} from "@/model/sync";
import { useCharactersStore } from "@/stores/characters";

/** Repositories kommen aus dem Boot — der Store kennt keine Infrastruktur. */
export interface SyncDependencies {
  sync: SyncRepository;
}

export const useSyncStore = defineStore("sync", () => {
  const characters = useCharactersStore();

  const configured = ref(false);
  const url = ref("");
  const busy = ref(false);
  const error = ref("");
  const conflicts = ref<SyncConflict[]>([]);
  const lastPulled = ref(0);
  const lastPushed = ref(0);

  let deps: SyncDependencies | null = null;

  const refreshStatus = async () => {
    if (!deps) return;
    try {
      const status = await deps.sync.status();
      configured.value = status.configured;
      url.value = status.url;
    } catch (cause) {
      error.value = String(cause);
    }
  };

  const init = (dependencies: SyncDependencies) => {
    deps = dependencies;
    // Ist der Sync eingerichtet, gleicht die App beim Start automatisch ab.
    void refreshStatus().then(() => {
      if (configured.value) void now();
    });
  };

  /** Speichert Adresse und Secret; das Secret wird nicht zurückgelesen. */
  const configure = async (nextUrl: string, secret: string) => {
    if (!deps) return;
    error.value = "";
    await deps.sync.configure(nextUrl, secret);
    await refreshStatus();
  };

  /** Übernimmt das Ergebnis und lädt bei Änderungen die Liste neu. */
  const applyReport = async (report: SyncReport) => {
    conflicts.value = report.conflicts;
    lastPulled.value = report.pulled;
    lastPushed.value = report.pushed;
    if (report.conflicts.length > 0) {
      Notify.create({
        message:
          "Cloud-Sync: Konflikte gefunden — in den Einstellungen vergleichen und entscheiden.",
        color: "orange-9",
        icon: "mdi-alert"
      });
    }
    if (report.pulled > 0) {
      const before = new Set(characters.items.map(entry => entry.id));
      await characters.refresh();
      const added = characters.items.filter(entry => !before.has(entry.id));
      const first = added[0];
      if (first) {
        Notify.create({
          message:
            added.length === 1
              ? `Charakter „${first.name}“ aus der Cloud übernommen`
              : `${added.length} Charaktere aus der Cloud übernommen`,
          color: "primary",
          icon: "mdi-cloud-download"
        });
      }
      // Der offene Bogen könnte betroffen sein; aus der Datenbank neu laden.
      if (characters.currentId) await characters.open(characters.currentId);
    }
  };

  const now = async () => {
    if (!deps) return;
    busy.value = true;
    error.value = "";
    try {
      await applyReport(await deps.sync.now());
    } catch (cause) {
      error.value = String(cause);
    } finally {
      busy.value = false;
    }
  };

  const resolve = async (characterId: string, decision: SyncDecision) => {
    if (!deps) return;
    busy.value = true;
    error.value = "";
    try {
      await applyReport(await deps.sync.resolve(characterId, decision));
      // Danach den Gesamtabgleich erneut versuchen.
      await applyReport(await deps.sync.now());
    } catch (cause) {
      error.value = String(cause);
    } finally {
      busy.value = false;
    }
  };

  return {
    configured,
    url,
    busy,
    error,
    conflicts,
    lastPulled,
    lastPushed,
    init,
    configure,
    now,
    resolve,
    refreshStatus
  };
});
