import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { CharacterView } from "@/model/types";
import { useBridgeStore } from "@/stores/bridge";

/** Auswahleintrag der Charakterliste, die die App spiegelt. */
export interface CharacterOption {
  id: string;
  name: string;
}

/** Spiegel des offenen Charakters; bearbeitet wird nur über Aktionen. */
export const useCharacterStore = defineStore("character", () => {
  const view = ref<CharacterView | null>(null);
  /** Letzte angewandte Revision; ältere Snapshots werden verworfen. */
  const rev = ref(-1);
  /** Auswahl der bestehenden Charaktere aus der App. */
  const list = ref<CharacterOption[]>([]);
  /** Aktuell in der App geöffneter Charakter. */
  const currentId = ref("");

  const state = computed(() => view.value?.state ?? null);
  const derived = computed(() => view.value?.derived ?? null);
  const rolls = computed(() => view.value?.rolls ?? []);

  const setView = (next: CharacterView, nextRev: number) => {
    if (nextRev < rev.value) return;
    rev.value = nextRev;
    view.value = next;
  };

  const setList = (items: CharacterOption[], activeId: string) => {
    list.value = items;
    currentId.value = activeId;
  };

  const clear = () => {
    view.value = null;
    rev.value = -1;
  };

  /** Sendet eine Aktion an die App; die App validiert und spiegelt zurück. */
  const sendAction = (action: string, args: Record<string, unknown>) => {
    useBridgeStore().send({ type: "character-action", action, args });
  };

  /** Bittet die App, einen anderen bestehenden Charakter zu öffnen. */
  const openCharacter = (id: string) => {
    if (id && id !== currentId.value)
      useBridgeStore().send({ type: "open-character", characterId: id });
  };

  return {
    view,
    rev,
    list,
    currentId,
    state,
    derived,
    rolls,
    setView,
    setList,
    clear,
    sendAction,
    openCharacter
  };
});
