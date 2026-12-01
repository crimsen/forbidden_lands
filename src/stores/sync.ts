import { defineStore } from "pinia";
import { ref } from "vue";
import { Notify } from "quasar";
import {
  DEFAULT_AUTO_SYNC_MINUTES,
  type SyncConflict,
  type SyncDecision,
  type SyncReport,
  type SyncRepository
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
  /** Intervall des laufenden Abgleichs in Minuten (0 = aus). */
  const intervalMinutes = ref(DEFAULT_AUTO_SYNC_MINUTES);

  let deps: SyncDependencies | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  /** Zuletzt gemeldete Konflikte, damit der laufende Abgleich nicht mehrfach meldet. */
  let notifiedConflicts = "";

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

  /** Startet den laufenden Abgleich gemäß Intervall (0 = aus). */
  const scheduleAuto = () => {
    if (timer) clearInterval(timer);
    timer = undefined;
    if (intervalMinutes.value <= 0) return;
    timer = setInterval(() => {
      if (configured.value && !busy.value) void now();
    }, intervalMinutes.value * 60_000);
  };

  const init = (dependencies: SyncDependencies) => {
    deps = dependencies;
    void refreshStatus().then(async () => {
      if (!deps) return;
      intervalMinutes.value = await deps.sync
        .autoSyncMinutes()
        .catch(() => DEFAULT_AUTO_SYNC_MINUTES);
      // Ist der Sync eingerichtet, gleicht die App beim Start automatisch ab.
      if (configured.value) void now();
      scheduleAuto();
    });
  };

  /** Ändert das Intervall des laufenden Abgleichs (0 = aus). */
  const setAutoSyncMinutes = async (minutes: number) => {
    intervalMinutes.value = Math.max(0, Math.trunc(minutes));
    if (deps) await deps.sync.setAutoSyncMinutes(intervalMinutes.value);
    scheduleAuto();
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
    // Nur neue Konflikte melden — sonst meldet der laufende Abgleich jedes Mal.
    const signature = report.conflicts
      .map(conflict => conflict.characterId)
      .sort()
      .join(",");
    if (signature && signature !== notifiedConflicts) {
      notifiedConflicts = signature;
      Notify.create({
        message:
          "Cloud-Sync: Konflikte gefunden — in den Einstellungen vergleichen und entscheiden.",
        color: "orange-9",
        icon: "mdi-alert"
      });
    } else if (!signature) {
      notifiedConflicts = "";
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

  /** Holt beide Stände eines Charakters für den Vergleich (nur lesend). */
  const compare = async (characterId: string): Promise<SyncConflict | null> => {
    if (!deps) return null;
    try {
      return await deps.sync.compare(characterId);
    } catch (cause) {
      error.value = String(cause);
      return null;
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
    intervalMinutes,
    init,
    configure,
    now,
    resolve,
    compare,
    setAutoSyncMinutes,
    refreshStatus
  };
});
