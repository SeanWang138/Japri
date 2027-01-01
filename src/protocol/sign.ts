import type { Address, Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CANCEL_FEE, CLAIM_FEE, GAS_BNB, type CancelRequest, type ClaimRequest } from "./relay.ts";
import {
  cancelData,
  claimData,
  delegationData,
  vaultAddress,
  type Delegation,
  type Deployment,
} from "./vault.ts";

type DelegationTerms = Omit<Delegation, "vault" | "claimSigner">;

export const signerOf = (key: Hex): Address => privateKeyToAccount(key).address;

export const signDelegation = (
  deployment: Deployment,
  cancel: Hex,
  claimSigner: Address,
  terms: DelegationTerms,
): Promise<Hex> => {
  const account = privateKeyToAccount(cancel);
  const vault = vaultAddress(deployment, account.address);
  return account.signTypedData(delegationData(deployment, { vault, claimSigner, ...terms }));
};

export type ClaimTerms = DelegationTerms & {
  cancelSigner: Address;
  delegationSig: Hex;
  recipient: Address;
  nonce: bigint;
  deadline: bigint;
};

export const signClaim = async (
  deployment: Deployment,
  claim: Hex,
  { cancelSigner, delegationSig, minClaimAmount, expiresAt, recipient, nonce, deadline }: ClaimTerms,
): Promise<ClaimRequest> => {
  const account = privateKeyToAccount(claim);
  const claimSig = await account.signTypedData(
    claimData(deployment, {
      vault: vaultAddress(deployment, cancelSigner),
      recipient,
      nonce,
      exactUsdtFee: CLAIM_FEE,
      exactBnbAmount: GAS_BNB,
      deadline,
    }),
  );
  return {
    kind: "claim",
    cancelSigner,
    claimSigner: account.address,
    minClaimAmount: minClaimAmount.toString(),
    expiresAt: Number(expiresAt),
    recipient,
    deadline: Number(deadline),
    delegationSig,
    claimSig,
  };
};

export const signCancel = async (
  deployment: Deployment,
  cancel: Hex,
  { recipient, nonce, deadline, isFallback = false }: {
    recipient: Address;
    nonce: bigint;
    deadline: bigint;
    isFallback?: boolean;
  },
): Promise<CancelRequest> => {
  const account = privateKeyToAccount(cancel);
  const cancelSig = await account.signTypedData(
    cancelData(deployment, {
      vault: vaultAddress(deployment, account.address, isFallback),
      recipient,
      nonce,
      exactUsdtFee: CANCEL_FEE,
      deadline,
    }),
  );
  return {
    kind: "cancel",
    cancelSigner: account.address,
    isFallback,
    recipient,
    deadline: Number(deadline),
    cancelSig,
  };
};
