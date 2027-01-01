import * as React from "react";
import { useMsal } from "@azure/msal-react";
import { isMsalConfigured } from "@/lib/msal";
import {
  can,
  devFullAccess,
  resolveAccessFromRow,
  type AccessProfile,
  type Permission,
} from "@/access";
import {
  getAccessState,
  loadAccessRow,
  lookupUpn,
  subscribeAccess,
  type AccessStatus,
} from "@/access/accessStore";
import { definitionsVersion, subscribeDefinitions } from "@/freight/lib/definitions/definitionsState";
import {
  getDefinitionsLoaderState,
  subscribeDefinitionsLoader,
  type DefinitionsStatus,
} from "@/freight/lib/definitions/definitionsStatus";

const loader = () => import("@/freight/lib/definitions/definitionsLoader");

function useIdentity(): { identity: string | null; name: string | null; devNoAuth: boolean } {
  const { accounts, instance } = useMsal();
  const account = accounts[0] ?? instance.getActiveAccount() ?? null;
  return {
    identity: account?.username ?? null,
    name: account?.name ?? null,
    devNoAuth: !isMsalConfigured && import.meta.env.DEV,
  };
}

function useOwnRowState(identity: string | null, devNoAuth: boolean) {
  const state = React.useSyncExternalStore(subscribeAccess, getAccessState);
  React.useEffect(() => {
    if (identity && !devNoAuth) loadAccessRow(identity);
  }, [identity, devNoAuth]);
  const mine = !!identity && state.upn === lookupUpn(identity);
  return { state, mine };
}

export function useAccess(): AccessProfile {
  const { identity, name, devNoAuth } = useIdentity();
  const { state, mine } = useOwnRowState(identity, devNoAuth);
  const row = mine ? state.row : null;
  const defs = React.useSyncExternalStore(subscribeDefinitions, definitionsVersion);
  return React.useMemo(
    () => (devNoAuth ? devFullAccess(identity) : resolveAccessFromRow(identity, row, name)),
    [identity, name, devNoAuth, row, defs],
  );
}

export function useDefinitionsStatus(): { status: DefinitionsStatus; error: Error | null; retry: () => void } {
  const { identity, devNoAuth } = useIdentity();
  const state = React.useSyncExternalStore(subscribeDefinitionsLoader, getDefinitionsLoaderState);
  React.useEffect(() => {
    if (import.meta.env.DEV && devNoAuth) void import("@/freight/lib/definitions/definitionsDevLoader").then((m) => m.loadDevDefinitions());
    else if (identity && !devNoAuth) void loader().then((m) => m.loadDefinitions());
  }, [identity, devNoAuth]);
  const retry = React.useCallback(() => void loader().then((m) => m.loadDefinitions(true)), []);
  return { status: state.status, error: state.error, retry };
}

export function useAccessStatus(): { status: AccessStatus; error: Error | null; retry: () => void } {
  const { identity, devNoAuth } = useIdentity();
  const { state, mine } = useOwnRowState(identity, devNoAuth);
  const retry = React.useCallback(() => loadAccessRow(identity, true), [identity]);
  if (devNoAuth) return { status: "ready", error: null, retry };
  return { status: mine ? state.status : "loading", error: mine ? state.error : null, retry };
}

export function usePermission(permission: Permission): boolean {
  const profile = useAccess();
  return can(profile, permission);
}
