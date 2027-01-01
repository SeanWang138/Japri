// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {JapriVaultFactory} from "./JapriVaultFactory.sol";
import {TestUsdt} from "./TestUsdt.sol";

contract TestZec is ERC20, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_MINT = 0.1e8;
    uint256 public constant USDT_PER_ZAT = 1e13;

    TestUsdt public immutable USDT;
    JapriVaultFactory public immutable FACTORY;

    mapping(address owner => uint256) public payNonces;

    event Paid(address indexed owner, address indexed vault, uint256 zats, uint256 usdt);
    event Returned(address indexed payout, uint256 usdt, uint256 zats);

    error MintTooLarge();
    error Expired();
    error InvalidAmount();
    error InvalidSignature();
    error InvalidReturn();

    constructor(TestUsdt usdt, JapriVaultFactory factory) ERC20("Japri Test ZEC (no value)", "tZEC") {
        USDT = usdt;
        FACTORY = factory;
    }

    function decimals() public pure override returns (uint8) {
        return 8;
    }

    function mint(address to, uint256 zats) external {
        if (zats > MAX_MINT) revert MintTooLarge();
        _mint(to, zats);
    }

    function pay(address owner, address vault, uint256 zats, uint64 deadline, bytes calldata signature) external {
        if (block.timestamp > deadline) revert Expired();
        if (zats == 0) revert InvalidAmount();
        string memory message = payMessage(vault, zats, payNonces[owner]++, deadline);
        _requireSigner(owner, MessageHashUtils.toEthSignedMessageHash(bytes(message)), signature);

        uint256 usdt = zats * USDT_PER_ZAT;
        _burn(owner, zats);
        USDT.mint(vault, usdt);
        emit Paid(owner, vault, zats, usdt);
    }

    function returnToZec(
        JapriVaultFactory.Cancel calldata cancel,
        bytes calldata cancelSig,
        address payout,
        bytes calldata payoutSig
    ) external nonReentrant {
        if (cancel.recipient != address(this) || cancel.token != address(USDT)) revert InvalidReturn();
        address vault = FACTORY.vaultOf(cancel.cancelSigner, cancel.token, cancel.isFallback);
        bytes32 digest = keccak256(abi.encode(block.chainid, address(this), vault, payout));
        _requireSigner(cancel.cancelSigner, MessageHashUtils.toEthSignedMessageHash(digest), payoutSig);

        uint256 held = USDT.balanceOf(address(this));
        FACTORY.deployAndCancel(cancel, cancelSig);
        uint256 usdt = USDT.balanceOf(address(this)) - held - cancel.exactUsdtFee;
        if (cancel.exactUsdtFee > 0) IERC20(USDT).safeTransfer(msg.sender, cancel.exactUsdtFee);

        uint256 zats = usdt / USDT_PER_ZAT;
        _mint(payout, zats);
        emit Returned(payout, usdt, zats);
    }

    function payMessage(address vault, uint256 zats, uint256 nonce, uint64 deadline)
        public
        view
        returns (string memory)
    {
        return string.concat(
            "Japri testnet payment\n\nPay: ",
            _formatZec(zats),
            " test ZEC (no value)\nTo link: ",
            Strings.toHexString(vault),
            "\n\nNetwork: ",
            Strings.toString(block.chainid),
            "\nContract: ",
            Strings.toHexString(address(this)),
            "\nNumber: ",
            Strings.toString(nonce),
            "\nValid until: ",
            Strings.toString(deadline)
        );
    }

    function _formatZec(uint256 zats) private pure returns (string memory) {
        bytes memory digits = new bytes(8);
        uint256 rest = zats % 1e8;
        for (uint256 i = 8; i > 0; i--) {
            digits[i - 1] = bytes1(uint8(48 + rest % 10));
            rest /= 10;
        }
        return string.concat(Strings.toString(zats / 1e8), ".", string(digits));
    }

    function _requireSigner(address expected, bytes32 digest, bytes calldata signature) private pure {
        (address signer, ECDSA.RecoverError problem,) = ECDSA.tryRecover(digest, signature);
        if (problem != ECDSA.RecoverError.NoError || signer != expected) revert InvalidSignature();
    }
}
