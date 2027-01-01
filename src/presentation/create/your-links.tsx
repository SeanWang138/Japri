import Link from "next/link";
import { useEffect } from "react";
import { formatUsd } from "@/domain/handoff";
import type { Vault } from "@/domain/vault";
import { Panel } from "@/presentation/app-shell/boxes";
import { Moment } from "@/presentation/app-shell/moment";
import { divider, numeric, textAction, title } from "@/presentation/app-shell/styles";
import { VaultStatusBadge } from "@/presentation/app-shell/vault-status";
import { usePaths } from "@/presentation/app-shell/workspace";
import { useCreate } from "@/presentation/create/use-create";

const MAX_ROWS = 6;

const LinkRow = ({ vault }: { vault: Vault }) => {
  const amount = formatUsd(vault.netCents);
  const { recover } = usePaths();

  return (
    <li className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-1 py-2.5">
      <span className={`${numeric} w-16`}>{amount}</span>
      <span className="w-36">
        <VaultStatusBadge status={vault.status} />
      </span>
      <span className="grow basis-44 text-sm">
        {vault.createdAt !== null && <Moment at={vault.createdAt} />}
        {vault.question && <span className="text-mist">, locked</span>}
      </span>
      {vault.status === "active" && (
        <Link href={recover} className={textAction}>
          Take back
          <span className="sr-only">the {amount} link</span>
        </Link>
      )}
    </li>
  );
};

const LinkList = ({ links }: { links: Vault[] }) => {
  const { recover } = usePaths();

  return links.length === 0 ? (
    <p className="mt-4 text-mist">Links you send from this browser show up here.</p>
  ) : (
    <>
      <ul className={`${divider} mt-4 divide-y divide-line`}>
        {links.slice(0, MAX_ROWS).map((vault) => (
          <LinkRow key={vault.address} vault={vault} />
        ))}
      </ul>
      {links.length > MAX_ROWS && (
        <Link href={recover} className={`${textAction} mt-2`}>
          See all in Recover
        </Link>
      )}
    </>
  );
};

export const YourLinks = () => {
  const links = useCreate((state) => state.links);
  const failed = useCreate((state) => state.linksFailed);
  const loadLinks = useCreate((state) => state.loadLinks);
  const unclaimedCents = (links ?? [])
    .filter(({ status }) => status === "active")
    .reduce((total, { netCents }) => total + netCents, 0);

  useEffect(() => {
    const reload = () => {
      if (!document.hidden) void loadLinks();
    };
    reload();
    document.addEventListener("visibilitychange", reload);
    return () => document.removeEventListener("visibilitychange", reload);
  }, [loadLinks]);

  return (
    <Panel className="rise-in">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={title}>Your links</h2>
        {unclaimedCents > 0 && (
          <p className={`${numeric} text-mist`}>{formatUsd(unclaimedCents)} unclaimed</p>
        )}
      </div>
      {failed && (
        <div className="mt-4">
          <p role="alert" className="text-signal-text">
            Your links did not load.
          </p>
          <button type="button" onClick={loadLinks} className={textAction}>
            Try again
          </button>
        </div>
      )}
      {!links && !failed && (
        <p role="status" className="mt-4 text-mist">
          Loading your links
        </p>
      )}
      {links && <LinkList links={links} />}
    </Panel>
  );
};
