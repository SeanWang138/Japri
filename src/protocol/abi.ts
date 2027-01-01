import { parseAbi } from "viem";

export const factoryAbi = parseAbi([
  "struct Claim { address cancelSigner; address token; address claimSigner; uint256 minClaimAmount; uint64 expiresAt; address recipient; uint256 exactUsdtFee; uint256 exactBnbAmount; uint64 deadline; }",
  "struct Cancel { address cancelSigner; address token; bool isFallback; address recipient; uint256 exactUsdtFee; uint64 deadline; }",
  "function deployAndClaim(Claim claim, bytes delegationSig, bytes claimSig) payable",
  "function deployAndCancel(Cancel cancel, bytes cancelSig)",
  "function vaultOf(address cancelSigner, address token, bool isFallback) view returns (address)",
  "function nonces(address vault) view returns (uint256)",
  "function claimableBnb(address recipient) view returns (uint256)",
  "function settlements(address vault) view returns (address recipient, uint64 settledAt, uint8 outcome, uint256 amount)",
  "event Claimed(address indexed vault, address indexed recipient, uint256 amount, uint256 fee, uint256 bnb)",
  "event Cancelled(address indexed vault, address indexed recipient, uint256 amount, uint256 fee)",
  "error Expired()",
  "error WrongBnbAmount()",
  "error InvalidSignature()",
  "error InvalidRecipient()",
  "error BelowMinimum()",
  "error FeeExceedsBalance()",
]);

export const tokenAbi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function mint(address to, uint256 amount)",
]);
