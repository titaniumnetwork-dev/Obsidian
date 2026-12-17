import { createContext } from "svelte";

export const [getStoreSearch, setStoreSearch] = createContext<() => string>();
