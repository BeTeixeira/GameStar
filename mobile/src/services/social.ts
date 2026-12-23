import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api } from "./api";

// ============================================================
// LISTAS DAS SEÇÕES SOCIAIS (amigos jogando, em alta, sugestões).
// - Recarrega sempre que a tela aparece; enquanto recarrega, mantém o que já mostrava.
// - path null = não busca (ex.: conta especialista, site em tela larga).
// - null = ainda carregando; erro ou API antiga sem a rota = lista vazia, e a seção some.
// `map` precisa ser uma função fixa (os mapApi* de src/types).
// ============================================================
export function useSocialList<A, T>(path: string | null, map: (item: A) => T): { items: T[] | null; reload: () => Promise<void> } {
  const [items, setItems] = useState<T[] | null>(null);
  const generation = useRef(0);

  // outra conta ou outra rota: não mostra o resultado anterior
  useEffect(() => setItems(null), [path]);

  const reload = useCallback(async () => {
    const mine = ++generation.current;
    let next: T[] = [];
    if (path) {
      try {
        next = (await api.get<A[]>(path)).map(map);
      } catch {
        // a seção some em vez de quebrar a tela
      }
    }
    if (mine === generation.current) setItems(next);
  }, [path, map]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { items, reload };
}
