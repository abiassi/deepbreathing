"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { createRuntimePhraseResolver, type RuntimePhraseBundle } from "./runtime-phrases";

const RuntimePhrasesContext = createContext<RuntimePhraseBundle | undefined>(undefined);

export function RuntimePhrasesProvider({
  bundle,
  children,
}: {
  bundle?: RuntimePhraseBundle;
  children: ReactNode;
}) {
  return (
    <RuntimePhrasesContext.Provider value={bundle}>
      {children}
    </RuntimePhrasesContext.Provider>
  );
}

export function useRuntimePhraseBundle() {
  return useContext(RuntimePhrasesContext);
}

export function useRuntimePhraseResolver(locale: string) {
  const bundle = useRuntimePhraseBundle();
  return useMemo(() => createRuntimePhraseResolver(locale, bundle), [locale, bundle]);
}
