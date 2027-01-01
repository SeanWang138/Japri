import {
  encodeAbiParameters,
  hexToBytes,
  keccak256,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import type { CancelRequest, ReturnRequest } from "./relay.ts";
import { vaultAddress, type Deployment } from "./vault.ts";

const ZATS_PER_CENT = BigInt(1_000);
const ZATS_PER_ZEC = BigInt(100_000_000);

export const testZecAbi = parseAbi([
  "struct Cancel { address cancelSigner; address token; bool isFallback; address recipient; uint256 exactUsdtFee; uint64 deadline; }",
  "function balanceOf(address owner) view returns (uint256)",
  "function payNonces(address owner) view returns (uint256)",
  "function payMessage(address vault, uint256 zats, uint256 nonce, uint64 deadline) view returns (string)",
  "function mint(address to, uint256 zats)",
  "function pay(address owner, address vault, uint256 zats, uint64 deadline, bytes signature)",
  "function returnToZec(Cancel cancel, bytes cancelSig, address payout, bytes payoutSig)",
  "error Expired()",
  "error InvalidAmount()",
  "error InvalidSignature()",
  "error InvalidReturn()",
  "error FeeExceedsBalance()",
  "error InvalidRecipient()",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
]);

export const toZats = (cents: number): bigint => BigInt(cents) * ZATS_PER_CENT;

export const zatsToCents = (zats: bigint): number => Number(zats / ZATS_PER_CENT);

export const payMessage = (
  { chainId, zec }: Deployment,
  { vault, zats, nonce, deadline }: { vault: Address; zats: bigint; nonce: bigint; deadline: bigint },
): string => {
  const fraction = (zats % ZATS_PER_ZEC).toString().padStart(8, "0");
  return [
    "Japri testnet payment",
    "",
    `Pay: ${zats / ZATS_PER_ZEC}.${fraction} test ZEC (no value)`,
    `To link: ${vault.toLowerCase()}`,
    "",
    `Network: ${chainId}`,
    `Contract: ${zec.toLowerCase()}`,
    `Number: ${nonce}`,
    `Valid until: ${deadline}`,
  ].join("\n");
};

export const signReturn = async (
  deployment: Deployment,
  cancel: Hex,
  request: CancelRequest,
  payout: Address,
): Promise<ReturnRequest> => {
  const account = privateKeyToAccount(cancel);
  const digest = keccak256(
    encodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "address" }, { type: "address" }],
      [
        BigInt(deployment.chainId),
        deployment.zec,
        vaultAddress(deployment, account.address, request.isFallback),
        payout,
      ],
    ),
  );
  const payoutSig = await account.signMessage({ message: { raw: hexToBytes(digest) } });
  return { ...request, kind: "return", payout, payoutSig };
};
