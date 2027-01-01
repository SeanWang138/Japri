// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {JapriSweeperImpl} from "./JapriSweeperImpl.sol";

contract JapriVaultFactory is EIP712, ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Claim {
        address cancelSigner;
        address token;
        address claimSigner;
        uint256 minClaimAmount;
        uint64 expiresAt;
        address recipient;
        uint256 exactUsdtFee;
        uint256 exactBnbAmount;
        uint64 deadline;
    }

    struct Cancel {
        address cancelSigner;
        address token;
        bool isFallback;
        address recipient;
        uint256 exactUsdtFee;
        uint64 deadline;
    }

    enum Outcome {
        None,
        Claimed,
        Cancelled
    }

    struct Settlement {
        address recipient;
        uint64 settledAt;
        Outcome outcome;
        uint256 amount;
    }

    bytes32 public constant CLAIM_DELEGATION_TYPEHASH = keccak256(
        "ClaimDelegation(address vault,address claimSigner,uint256 minClaimAmount,uint64 expiresAt)"
    );
    bytes32 public constant CLAIM_INTENT_TYPEHASH = keccak256(
        "ClaimIntent(address vault,address recipient,uint256 nonce,uint256 exactUsdtFee,uint256 exactBnbAmount,uint64 deadline)"
    );
    bytes32 public constant CANCEL_INTENT_TYPEHASH = keccak256(
        "CancelIntent(address vault,address recipient,uint256 nonce,uint256 exactUsdtFee,uint64 deadline)"
    );
    uint256 public constant BNB_GAS_CAP = 50_000;

    address public immutable SWEEPER_IMPL;

    mapping(address vault => uint256) public nonces;
    mapping(address recipient => uint256) public claimableBnb;
    mapping(address vault => Settlement) public settlements;

    event Claimed(address indexed vault, address indexed recipient, uint256 amount, uint256 fee, uint256 bnb);
    event Cancelled(address indexed vault, address indexed recipient, uint256 amount, uint256 fee);
    event BnbParked(address indexed recipient, uint256 amount);

    error Expired();
    error WrongBnbAmount();
    error InvalidSignature();
    error InvalidRecipient();
    error BelowMinimum();
    error FeeExceedsBalance();
    error NothingToWithdraw();
    error BnbTransferFailed();

    constructor() EIP712("JapriVaultFactory", "1") {
        SWEEPER_IMPL = address(new JapriSweeperImpl(address(this)));
    }

    function vaultOf(address cancelSigner, address token, bool isFallback) public view returns (address) {
        return Clones.predictDeterministicAddress(SWEEPER_IMPL, _salt(cancelSigner, token, isFallback));
    }

    function deployAndClaim(Claim calldata claim, bytes calldata delegationSig, bytes calldata claimSig)
        external
        payable
        nonReentrant
    {
        if (block.timestamp > claim.deadline || block.timestamp > claim.expiresAt) revert Expired();
        if (msg.value != claim.exactBnbAmount) revert WrongBnbAmount();

        address vault = vaultOf(claim.cancelSigner, claim.token, false);
        _requireDestination(claim.recipient, vault);
        _requireSigner(
            claim.cancelSigner,
            keccak256(
                abi.encode(
                    CLAIM_DELEGATION_TYPEHASH, vault, claim.claimSigner, claim.minClaimAmount, claim.expiresAt
                )
            ),
            delegationSig
        );
        _requireSigner(
            claim.claimSigner,
            keccak256(
                abi.encode(
                    CLAIM_INTENT_TYPEHASH,
                    vault,
                    claim.recipient,
                    nonces[vault]++,
                    claim.exactUsdtFee,
                    claim.exactBnbAmount,
                    claim.deadline
                )
            ),
            claimSig
        );

        uint256 swept = _sweep(vault, _salt(claim.cancelSigner, claim.token, false), claim.token);
        if (swept < claim.minClaimAmount) revert BelowMinimum();
        uint256 paid = _payOut(claim.token, claim.recipient, swept, claim.exactUsdtFee);
        settlements[vault] = Settlement(claim.recipient, uint64(block.timestamp), Outcome.Claimed, paid);
        emit Claimed(vault, claim.recipient, paid, claim.exactUsdtFee, claim.exactBnbAmount);

        _sendBnb(claim.recipient, claim.exactBnbAmount);
    }

    function deployAndCancel(Cancel calldata cancel, bytes calldata cancelSig) external nonReentrant {
        if (block.timestamp > cancel.deadline) revert Expired();

        address vault = vaultOf(cancel.cancelSigner, cancel.token, cancel.isFallback);
        _requireDestination(cancel.recipient, vault);
        _requireSigner(
            cancel.cancelSigner,
            keccak256(
                abi.encode(
                    CANCEL_INTENT_TYPEHASH,
                    vault,
                    cancel.recipient,
                    nonces[vault]++,
                    cancel.exactUsdtFee,
                    cancel.deadline
                )
            ),
            cancelSig
        );

        uint256 swept = _sweep(vault, _salt(cancel.cancelSigner, cancel.token, cancel.isFallback), cancel.token);
        uint256 paid = _payOut(cancel.token, cancel.recipient, swept, cancel.exactUsdtFee);
        settlements[vault] = Settlement(cancel.recipient, uint64(block.timestamp), Outcome.Cancelled, paid);
        emit Cancelled(vault, cancel.recipient, paid, cancel.exactUsdtFee);
    }

    function withdrawClaimableBnb() external nonReentrant {
        uint256 amount = claimableBnb[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        claimableBnb[msg.sender] = 0;
        (bool sent,) = msg.sender.call{value: amount}("");
        if (!sent) revert BnbTransferFailed();
    }

    function _salt(address cancelSigner, address token, bool isFallback) private pure returns (bytes32) {
        return keccak256(abi.encode(cancelSigner, token, isFallback));
    }

    function _requireDestination(address recipient, address vault) private view {
        if (recipient == address(0) || recipient == address(this) || recipient == vault) revert InvalidRecipient();
    }

    function _requireSigner(address expected, bytes32 structHash, bytes calldata signature) private view {
        (address signer, ECDSA.RecoverError problem,) =
            ECDSA.tryRecover(_hashTypedDataV4(structHash), signature);
        if (problem != ECDSA.RecoverError.NoError || signer != expected) revert InvalidSignature();
    }

    function _sweep(address vault, bytes32 salt, address token) private returns (uint256) {
        if (vault.code.length == 0) Clones.cloneDeterministic(SWEEPER_IMPL, salt);
        uint256 held = IERC20(token).balanceOf(address(this));
        JapriSweeperImpl(vault).sweep(token, address(this));
        return IERC20(token).balanceOf(address(this)) - held;
    }

    function _payOut(address token, address recipient, uint256 swept, uint256 fee) private returns (uint256 paid) {
        if (swept <= fee) revert FeeExceedsBalance();
        paid = swept - fee;
        IERC20(token).safeTransfer(recipient, paid);
        if (fee > 0) IERC20(token).safeTransfer(msg.sender, fee);
    }

    function _sendBnb(address recipient, uint256 amount) private {
        if (amount == 0) return;
        uint256 gasCap = BNB_GAS_CAP;
        bool sent;
        assembly ("memory-safe") {
            sent := call(gasCap, recipient, amount, 0, 0, 0, 0)
        }
        if (sent) return;
        claimableBnb[recipient] += amount;
        emit BnbParked(recipient, amount);
    }
}
