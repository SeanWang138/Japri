// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {JapriSweeperImpl} from "../src/JapriSweeperImpl.sol";
import {JapriVaultFactory} from "../src/JapriVaultFactory.sol";
import {TestUsdt} from "../src/TestUsdt.sol";

contract ReturnBomb {
    receive() external payable {
        assembly {
            revert(0, 1000000)
        }
    }
}

contract GasBurner {
    receive() external payable {
        while (true) {}
    }
}

contract Picky {
    bool public open;

    function setOpen(bool value) external {
        open = value;
    }

    function pull(JapriVaultFactory factory) external {
        factory.withdrawClaimableBnb();
    }

    receive() external payable {
        require(open);
    }
}

contract ReentrantPuller {
    JapriVaultFactory private immutable factory;

    constructor(JapriVaultFactory target) {
        factory = target;
    }

    function pull() external {
        factory.withdrawClaimableBnb();
    }

    receive() external payable {
        factory.withdrawClaimableBnb();
    }
}

contract SilentToken {
    mapping(address => uint256) public balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address to, uint256 amount) external {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
    }
}

contract ReentrantToken is ERC20 {
    JapriVaultFactory private factory;
    bytes private payload;
    bytes4 public seen;

    constructor() ERC20("Re", "RE") {}

    function arm(JapriVaultFactory target, bytes calldata data) external {
        factory = target;
        payload = data;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (payload.length == 0 || from == address(0)) return;
        (bool ok, bytes memory reason) = address(factory).call(payload);
        if (!ok) seen = bytes4(reason);
    }
}

contract JapriVaultFactoryTest is Test {
    uint256 private constant CANCEL_KEY = 0xCA11;
    uint256 private constant CLAIM_KEY = 0xC1A1;
    uint256 private constant STRANGER_KEY = 0xBAD;
    uint256 private constant FEE = 0.4 ether;
    uint256 private constant GAS_BNB = 0.0005 ether;

    JapriVaultFactory private factory;
    TestUsdt private usdt;
    address private cancelSigner;
    address private claimSigner;
    address private relayer = makeAddr("relayer");
    address private recipient = makeAddr("recipient");
    address private vault;

    function setUp() public {
        vm.warp(1_800_000_000);
        factory = new JapriVaultFactory();
        usdt = new TestUsdt();
        cancelSigner = vm.addr(CANCEL_KEY);
        claimSigner = vm.addr(CLAIM_KEY);
        vault = factory.vaultOf(cancelSigner, address(usdt), false);
        vm.deal(relayer, 1 ether);
    }

    function _domain() private view returns (bytes32) {
        return keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256("JapriVaultFactory"),
                keccak256("1"),
                block.chainid,
                address(factory)
            )
        );
    }

    function _sign(uint256 key, bytes32 structHash) private view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(key, keccak256(abi.encodePacked("\x19\x01", _domain(), structHash)));
        return abi.encodePacked(r, s, v);
    }

    function _claim(uint256 minimum) private view returns (JapriVaultFactory.Claim memory) {
        return JapriVaultFactory.Claim({
            cancelSigner: cancelSigner,
            token: address(usdt),
            claimSigner: claimSigner,
            minClaimAmount: minimum,
            expiresAt: uint64(block.timestamp + 1 days),
            recipient: recipient,
            exactUsdtFee: FEE,
            exactBnbAmount: GAS_BNB,
            deadline: uint64(block.timestamp + 1 minutes)
        });
    }

    function _delegate(uint256 key, JapriVaultFactory.Claim memory c) private view returns (bytes memory) {
        return _sign(
            key,
            keccak256(
                abi.encode(
                    factory.CLAIM_DELEGATION_TYPEHASH(),
                    factory.vaultOf(c.cancelSigner, c.token, false),
                    c.claimSigner,
                    c.minClaimAmount,
                    c.expiresAt
                )
            )
        );
    }

    function _intend(uint256 key, JapriVaultFactory.Claim memory c) private view returns (bytes memory) {
        address target = factory.vaultOf(c.cancelSigner, c.token, false);
        return _sign(
            key,
            keccak256(
                abi.encode(
                    factory.CLAIM_INTENT_TYPEHASH(),
                    target,
                    c.recipient,
                    factory.nonces(target),
                    c.exactUsdtFee,
                    c.exactBnbAmount,
                    c.deadline
                )
            )
        );
    }

    function _cancel(bool isFallback, uint256 fee) private view returns (JapriVaultFactory.Cancel memory) {
        return JapriVaultFactory.Cancel({
            cancelSigner: cancelSigner,
            token: address(usdt),
            isFallback: isFallback,
            recipient: recipient,
            exactUsdtFee: fee,
            deadline: uint64(block.timestamp + 1 minutes)
        });
    }

    function _signCancel(uint256 key, JapriVaultFactory.Cancel memory c) private view returns (bytes memory) {
        address target = factory.vaultOf(c.cancelSigner, c.token, c.isFallback);
        return _sign(
            key,
            keccak256(
                abi.encode(
                    factory.CANCEL_INTENT_TYPEHASH(),
                    target,
                    c.recipient,
                    factory.nonces(target),
                    c.exactUsdtFee,
                    c.deadline
                )
            )
        );
    }

    function _runClaim(JapriVaultFactory.Claim memory c, bytes4 problem) private {
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        if (problem != bytes4(0)) vm.expectRevert(problem);
        vm.prank(relayer);
        factory.deployAndClaim{value: GAS_BNB}(c, delegation, intent);
    }

    function _runCancel(JapriVaultFactory.Cancel memory c, bytes4 problem) private {
        bytes memory signature = _signCancel(CANCEL_KEY, c);
        if (problem != bytes4(0)) vm.expectRevert(problem);
        vm.prank(relayer);
        factory.deployAndCancel(c, signature);
    }

    function test_claimPaysNetUsdtGasAndFee() public {
        usdt.mint(vault, 10.4 ether);
        _runClaim(_claim(10.4 ether), 0);
        assertEq(usdt.balanceOf(recipient), 10 ether);
        assertEq(usdt.balanceOf(relayer), FEE);
        assertEq(recipient.balance, GAS_BNB);
        assertEq(usdt.balanceOf(vault), 0);
        assertEq(usdt.balanceOf(address(factory)), 0);
        assertEq(address(factory).balance, 0);
        assertEq(factory.nonces(vault), 1);
    }

    function test_settlementTellsClaimsFromCancels() public {
        _expectSettlement(address(0), 0, JapriVaultFactory.Outcome.None, 0);
        usdt.mint(vault, 10.4 ether);
        _runClaim(_claim(10 ether), 0);
        _expectSettlement(recipient, block.timestamp, JapriVaultFactory.Outcome.Claimed, 10 ether);
        vm.warp(block.timestamp + 1 hours);
        usdt.mint(vault, 5 ether);
        _runCancel(_cancel(false, 0.08 ether), 0);
        _expectSettlement(recipient, block.timestamp, JapriVaultFactory.Outcome.Cancelled, 4.92 ether);
    }

    function _expectSettlement(address to, uint256 at, JapriVaultFactory.Outcome outcome, uint256 amount) private view {
        (address paidTo, uint64 settledAt, JapriVaultFactory.Outcome how, uint256 paid) = factory.settlements(vault);
        assertEq(paidTo, to);
        assertEq(settledAt, at);
        assertEq(uint8(how), uint8(outcome));
        assertEq(paid, amount);
    }

    function test_claimRejectsBalanceBelowMinimum() public {
        usdt.mint(vault, 9.9 ether);
        _runClaim(_claim(10 ether), JapriVaultFactory.BelowMinimum.selector);
    }

    function test_claimRejectsWrongBnb() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        vm.startPrank(relayer);
        vm.expectRevert(JapriVaultFactory.WrongBnbAmount.selector);
        factory.deployAndClaim(c, delegation, intent);
        vm.expectRevert(JapriVaultFactory.WrongBnbAmount.selector);
        factory.deployAndClaim{value: GAS_BNB + 1}(c, delegation, intent);
    }

    function test_claimRejectsExpiredDelegationAndDeadline() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        c.expiresAt = uint64(block.timestamp - 1);
        _runClaim(c, JapriVaultFactory.Expired.selector);
        c = _claim(10 ether);
        c.deadline = uint64(block.timestamp - 1);
        _runClaim(c, JapriVaultFactory.Expired.selector);
    }

    function test_claimRejectsForeignSignatures() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        bytes memory badDelegation = _delegate(STRANGER_KEY, c);
        bytes memory badIntent = _intend(STRANGER_KEY, c);
        vm.startPrank(relayer);
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        factory.deployAndClaim{value: GAS_BNB}(c, badDelegation, intent);
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        factory.deployAndClaim{value: GAS_BNB}(c, delegation, badIntent);
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        factory.deployAndClaim{value: GAS_BNB}(c, delegation, "");
    }

    function test_relayerCannotChangeSignedTerms() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);

        c.recipient = relayer;
        _expectBadSignature(c, delegation, intent, GAS_BNB);
        c = _claim(10 ether);
        c.exactUsdtFee = 5 ether;
        _expectBadSignature(c, delegation, intent, GAS_BNB);
        c = _claim(10 ether);
        c.exactBnbAmount = 0;
        _expectBadSignature(c, delegation, intent, 0);
        c = _claim(0);
        _expectBadSignature(c, delegation, intent, GAS_BNB);
    }

    function _expectBadSignature(
        JapriVaultFactory.Claim memory c,
        bytes memory delegation,
        bytes memory intent,
        uint256 value
    ) private {
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        vm.prank(relayer);
        factory.deployAndClaim{value: value}(c, delegation, intent);
    }

    function test_claimSignatureCannotBeReplayed() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        vm.prank(relayer);
        factory.deployAndClaim{value: GAS_BNB}(c, delegation, intent);
        usdt.mint(vault, 10.4 ether);
        _expectBadSignature(c, delegation, intent, GAS_BNB);
    }

    function test_signatureIsBoundToChain() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        vm.chainId(56);
        _expectBadSignature(c, delegation, intent, GAS_BNB);
    }

    function test_cancelWorksBelowClaimMinimum() public {
        usdt.mint(vault, 1 ether);
        _runCancel(_cancel(false, 0.08 ether), 0);
        assertEq(usdt.balanceOf(recipient), 0.92 ether);
        assertEq(usdt.balanceOf(relayer), 0.08 ether);
    }

    function test_cancelWorksAfterLinkExpired() public {
        usdt.mint(vault, 10.4 ether);
        vm.warp(block.timestamp + 365 days);
        _runCancel(_cancel(false, 0.08 ether), 0);
        assertEq(usdt.balanceOf(recipient), 10.32 ether);
    }

    function test_cancelDrainsFallbackVault() public {
        address fallbackVault = factory.vaultOf(cancelSigner, address(usdt), true);
        assertNotEq(fallbackVault, vault);
        usdt.mint(fallbackVault, 5 ether);
        _runCancel(_cancel(true, 0.08 ether), 0);
        assertEq(usdt.balanceOf(recipient), 4.92 ether);
    }

    function test_cancelRejectsClaimSigner() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Cancel memory c = _cancel(false, 0.08 ether);
        bytes memory signature = _signCancel(CLAIM_KEY, c);
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        factory.deployAndCancel(c, signature);
    }

    function test_cancelRejectsExpiredDeadlineAndOversizedFee() public {
        usdt.mint(vault, 1 ether);
        JapriVaultFactory.Cancel memory c = _cancel(false, 0.08 ether);
        c.deadline = uint64(block.timestamp - 1);
        _runCancel(c, JapriVaultFactory.Expired.selector);
        _runCancel(_cancel(false, 1 ether), JapriVaultFactory.FeeExceedsBalance.selector);
    }

    function test_cancelInvalidatesPendingClaim() public {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        _runCancel(_cancel(false, 0.08 ether), 0);
        _expectBadSignature(c, delegation, intent, GAS_BNB);
    }

    function test_predeployedVaultDoesNotBlock() public {
        usdt.mint(vault, 1 ether);
        _runCancel(_cancel(false, 0.08 ether), 0);
        assertGt(vault.code.length, 0);
        usdt.mint(vault, 10.4 ether);
        _runClaim(_claim(10 ether), 0);
        usdt.mint(vault, 2 ether);
        _runCancel(_cancel(false, 0.08 ether), 0);
        assertEq(usdt.balanceOf(vault), 0);
    }

    function test_rejectsUnusableRecipients() public {
        usdt.mint(vault, 10.4 ether);
        address[3] memory bad = [address(0), address(factory), vault];
        for (uint256 i; i < bad.length; i++) {
            JapriVaultFactory.Claim memory c = _claim(10 ether);
            c.recipient = bad[i];
            _runClaim(c, JapriVaultFactory.InvalidRecipient.selector);
            JapriVaultFactory.Cancel memory k = _cancel(false, 0.08 ether);
            k.recipient = bad[i];
            _runCancel(k, JapriVaultFactory.InvalidRecipient.selector);
        }
    }

    function test_returnBombParksBnbAndStillPays() public {
        _claimToHostile(address(new ReturnBomb()));
    }

    function test_gasBurnerParksBnbAndStillPays() public {
        _claimToHostile(address(new GasBurner()));
    }

    function _claimToHostile(address hostile) private {
        usdt.mint(vault, 10.4 ether);
        JapriVaultFactory.Claim memory c = _claim(10 ether);
        c.recipient = hostile;
        uint256 before = gasleft();
        _runClaim(c, 0);
        assertLt(before - gasleft(), 500_000);
        assertEq(usdt.balanceOf(hostile), 10 ether);
        assertEq(factory.claimableBnb(hostile), GAS_BNB);
    }

    function test_parkedBnbCanBeWithdrawnOnce() public {
        Picky picky = new Picky();
        _claimToHostile(address(picky));
        vm.expectRevert(JapriVaultFactory.BnbTransferFailed.selector);
        picky.pull(factory);
        assertEq(factory.claimableBnb(address(picky)), GAS_BNB);
        picky.setOpen(true);
        picky.pull(factory);
        assertEq(address(picky).balance, GAS_BNB);
        vm.expectRevert(JapriVaultFactory.NothingToWithdraw.selector);
        picky.pull(factory);
    }

    function test_withdrawCannotReenter() public {
        ReentrantPuller puller = new ReentrantPuller(factory);
        _claimToHostile(address(puller));
        vm.deal(address(factory), 1 ether);
        vm.expectRevert(JapriVaultFactory.BnbTransferFailed.selector);
        puller.pull();
        assertEq(address(factory).balance, 1 ether);
    }

    function test_tokenCannotReenter() public {
        ReentrantToken token = new ReentrantToken();
        JapriVaultFactory.Cancel memory c = _cancel(false, 0.08 ether);
        c.token = address(token);
        token.mint(factory.vaultOf(cancelSigner, address(token), false), 5 ether);
        bytes memory signature = _signCancel(CANCEL_KEY, c);
        token.arm(factory, abi.encodeCall(factory.withdrawClaimableBnb, ()));
        factory.deployAndCancel(c, signature);
        assertEq(token.seen(), bytes4(keccak256("ReentrancyGuardReentrantCall()")));
    }

    function test_supportsTokenWithoutReturnValue() public {
        SilentToken token = new SilentToken();
        JapriVaultFactory.Cancel memory c = _cancel(false, 0.08 ether);
        c.token = address(token);
        token.mint(factory.vaultOf(cancelSigner, address(token), false), 5 ether);
        factory.deployAndCancel(c, _signCancel(CANCEL_KEY, c));
        assertEq(token.balanceOf(recipient), 4.92 ether);
    }

    function test_onlyFactoryCanSweep() public {
        usdt.mint(vault, 1 ether);
        _runCancel(_cancel(false, 0.08 ether), 0);
        assertEq(JapriSweeperImpl(vault).FACTORY(), address(factory));
        vm.expectRevert(JapriSweeperImpl.OnlyFactory.selector);
        JapriSweeperImpl(vault).sweep(address(usdt), relayer);
    }

    function test_testUsdtHas18DecimalsAndMintCap() public {
        assertEq(usdt.decimals(), 18);
        vm.expectRevert(TestUsdt.MintTooLarge.selector);
        usdt.mint(recipient, 1_000 ether + 1);
    }

    function testFuzz_vaultsAreUniquePerSigner(address a, address b) public view {
        vm.assume(a != b);
        assertNotEq(factory.vaultOf(a, address(usdt), false), factory.vaultOf(b, address(usdt), false));
    }

    function testFuzz_claimConservesMoney(uint256 balance, uint256 minimum, uint256 fee, uint256 bnb) public {
        balance = bound(balance, 2, 1_000 ether);
        minimum = bound(minimum, 0, balance);
        fee = bound(fee, 0, balance - 1);
        bnb = bound(bnb, 0, 1 ether);
        usdt.mint(vault, balance);
        JapriVaultFactory.Claim memory c = _claim(minimum);
        c.exactUsdtFee = fee;
        c.exactBnbAmount = bnb;
        bytes memory delegation = _delegate(CANCEL_KEY, c);
        bytes memory intent = _intend(CLAIM_KEY, c);
        vm.prank(relayer);
        factory.deployAndClaim{value: bnb}(c, delegation, intent);
        assertEq(usdt.balanceOf(recipient), balance - fee);
        assertEq(usdt.balanceOf(relayer), fee);
        assertEq(recipient.balance, bnb);
        assertEq(usdt.balanceOf(address(factory)) + usdt.balanceOf(vault), 0);
    }

    function testFuzz_claimBelowMinimumReverts(uint256 balance, uint256 minimum) public {
        balance = bound(balance, 1, 999 ether);
        minimum = bound(minimum, balance + 1, 1_000 ether);
        usdt.mint(vault, balance);
        _runClaim(_claim(minimum), JapriVaultFactory.BelowMinimum.selector);
    }

    function testFuzz_cancelConservesMoney(uint256 balance, uint256 fee, bool isFallback) public {
        balance = bound(balance, 1, 1_000 ether);
        fee = bound(fee, 0, balance - 1);
        usdt.mint(factory.vaultOf(cancelSigner, address(usdt), isFallback), balance);
        _runCancel(_cancel(isFallback, fee), 0);
        assertEq(usdt.balanceOf(recipient), balance - fee);
        assertEq(usdt.balanceOf(relayer), fee);
    }

    function testFuzz_strangerCannotCancel(uint256 key) public {
        key = bound(key, 1, type(uint128).max);
        vm.assume(key != CANCEL_KEY);
        usdt.mint(vault, 5 ether);
        JapriVaultFactory.Cancel memory c = _cancel(false, 0.08 ether);
        bytes memory signature = _signCancel(key, c);
        vm.expectRevert(JapriVaultFactory.InvalidSignature.selector);
        factory.deployAndCancel(c, signature);
    }
}
