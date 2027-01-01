import {
  encodeAbiParameters,
  getContractAddress,
  keccak256,
  type Address,
  type Hex,
} from "viem";

export type Deployment = {
  chainId: number;
  factory: Address;
  token: Address;
  zec: Address;
};

export type Delegation = {
  vault: Address;
  claimSigner: Address;
  minClaimAmount: bigint;
  expiresAt: bigint;
};

export type ClaimIntent = {
  vault: Address;
  recipient: Address;
  nonce: bigint;
  exactUsdtFee: bigint;
  exactBnbAmount: bigint;
  deadline: bigint;
};

export type CancelIntent = Omit<ClaimIntent, "exactBnbAmount">;

const CENT = BigInt("10000000000000000");

const types = {
  ClaimDelegation: [
    { name: "vault", type: "address" },
    { name: "claimSigner", type: "address" },
    { name: "minClaimAmount", type: "uint256" },
    { name: "expiresAt", type: "uint64" },
  ],
  ClaimIntent: [
    { name: "vault", type: "address" },
    { name: "recipient", type: "address" },
    { name: "nonce", type: "uint256" },
    { name: "exactUsdtFee", type: "uint256" },
    { name: "exactBnbAmount", type: "uint256" },
    { name: "deadline", type: "uint64" },
  ],
  CancelIntent: [
    { name: "vault", type: "address" },
    { name: "recipient", type: "address" },
    { name: "nonce", type: "uint256" },
    { name: "exactUsdtFee", type: "uint256" },
    { name: "deadline", type: "uint64" },
  ],
} as const;

export const toTokenUnits = (cents: number): bigint => BigInt(cents) * CENT;

export const toCents = (units: bigint): number => Number(units / CENT);

export const toSeconds = (milliseconds: number): bigint =>
  BigInt(Math.floor(milliseconds / 1000));

export const vaultAddress = (
  { factory, token }: Deployment,
  cancelSigner: Address,
  isFallback = false,
): Address => {
  const sweeper = getContractAddress({ from: factory, nonce: BigInt(1) });
  const salt = keccak256(
    encodeAbiParameters(
      [{ type: "address" }, { type: "address" }, { type: "bool" }],
      [cancelSigner, token, isFallback],
    ),
  );
  const bytecode: Hex = `0x3d602d80600a3d3981f3363d3d373d3d3d363d73${sweeper
    .slice(2)
    .toLowerCase()}5af43d82803e903d91602b57fd5bf3`;
  return getContractAddress({ opcode: "CREATE2", from: factory, salt, bytecode });
};

const domain = ({ chainId, factory }: Deployment) => ({
  name: "JapriVaultFactory",
  version: "1",
  chainId,
  verifyingContract: factory,
});

export const delegationData = (deployment: Deployment, message: Delegation) =>
  ({
    domain: domain(deployment),
    types: { ClaimDelegation: types.ClaimDelegation },
    primaryType: "ClaimDelegation",
    message,
  }) as const;

export const claimData = (deployment: Deployment, message: ClaimIntent) =>
  ({
    domain: domain(deployment),
    types: { ClaimIntent: types.ClaimIntent },
    primaryType: "ClaimIntent",
    message,
  }) as const;

export const cancelData = (deployment: Deployment, message: CancelIntent) =>
  ({
    domain: domain(deployment),
    types: { CancelIntent: types.CancelIntent },
    primaryType: "CancelIntent",
    message,
  }) as const;
