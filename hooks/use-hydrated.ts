import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * false on the server and during hydration, true afterwards.
 *
 * React Query hands cached data to the very first client render, so a query that another
 * component already resolved (e.g. the sidebar's project list) would make the client HTML
 * differ from the server HTML. Gating data-driven UI on this hook keeps hydration stable.
 */
export const useHydrated = () =>
    useSyncExternalStore(
        subscribe,
        () => true,
        () => false
    );
