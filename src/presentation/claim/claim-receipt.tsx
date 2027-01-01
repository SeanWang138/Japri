import { shorten } from "@/domain/vault";
import { Moment } from "@/presentation/app-shell/moment";
import { code, note, title } from "@/presentation/app-shell/styles";
import { ClaimAmount } from "@/presentation/claim/claim-amount";
import { ClaimFacts } from "@/presentation/claim/claim-facts";
import { PocketKeyActions } from "@/presentation/claim/pocket-backup";
import { useClaim } from "@/presentation/claim/use-claim";

export const ClaimReceipt = () => {
  const { vault, pocket } = useClaim();
  if (!vault?.claim) return null;

  const { recipient, at } = vault.claim;

  return (
    <div className="rise-in space-y-6">
      <h1 className={title}>The money is yours</h1>
      <ClaimAmount netCents={vault.netCents} caption="You received, in" />
      <ClaimFacts
        facts={[
          { term: "Sent to", value: <span className={code}>{shorten(recipient)}</span> },
          { term: "Arrived", value: <Moment at={at} /> },
        ]}
      />
      {pocket?.address === recipient && (
        <div>
          <p className={note}>
            Check that your wallet key is saved before you close this page. It is the only way to
            reach this money.
          </p>
          <PocketKeyActions pocket={pocket} />
        </div>
      )}
    </div>
  );
};
