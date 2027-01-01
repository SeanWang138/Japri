// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {JapriVaultFactory} from "../src/JapriVaultFactory.sol";
import {TestUsdt} from "../src/TestUsdt.sol";
import {TestZec} from "../src/TestZec.sol";

contract TestZecTest is Test {
    uint256 private constant OWNER_KEY = 0xA11CE;
    uint256 private constant CANCEL_KEY = 0xCA11;
    uint256 private constant FEE = 0.08 ether;

    JapriVaultFactory private factory;
    TestUsdt private usdt;
    TestZec private zec;
    address private owner;
    address private vault;
    address private relayer = makeAddr("relayer");
    uint64 private deadline;

    function setUp() public {
        vm.warp(1_800_000_000);
        factory = new JapriVaultFactory();
        usdt = new TestUsdt();
        zec = new TestZec(usdt, factory);
        owner = vm.addr(OWNER_KEY);
        vault = factory.vaultOf(vm.addr(CANCEL_KEY), address(usdt), false);
        deadline = uint64(block.timestamp + 60);
        zec.mint(owner, 0.05e8);
    }

    function _sign(uint256 key, bytes32 digest) private pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, digest);
        return abi.encodePacked(r, s, v);
    }

    function _paySig(uint256 key, address to, uint256 zats) private view returns (bytes memory) {
        string memory message = zec.payMessage(to, zats, zec.payNonces(owner), deadline);
        return _sign(key, MessageHashUtils.toEthSignedMessageHash(bytes(message)));
    }

    function _cancel(address recipient) private view returns (JapriVaultFactory.Cancel memory, bytes memory) {
        JapriVaultFactory.Cancel memory c =
            JapriVaultFactory.Cancel(vm.addr(CANCEL_KEY), address(usdt), false, recipient, FEE, deadline);
        bytes32 domain = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256("JapriVaultFactory"),
                keccak256("1"),
                block.chainid,
                address(factory)
            )
        );
        bytes32 body = keccak256(
            abi.encode(
                factory.CANCEL_INTENT_TYPEHASH(), vault, recipient, factory.nonces(vault), FEE, deadline
            )
        );
        return (c, _sign(CANCEL_KEY, MessageHashUtils.toTypedDataHash(domain, body)));
    }

    function _payoutSig(uint256 key, address payout) private view returns (bytes memory) {
        bytes32 digest = keccak256(abi.encode(block.chainid, address(zec), vault, payout));
        return _sign(key, MessageHashUtils.toEthSignedMessageHash(digest));
    }

    function _pay(uint256 zats) private {
        bytes memory sig = _paySig(OWNER_KEY, vault, zats);
        vm.prank(relayer);
        zec.pay(owner, vault, zats, deadline, sig);
    }

    function test_paySwapsZecForUsdtInTheVault() public {
        _pay(0.0104e8);
        assertEq(zec.balanceOf(owner), 0.0396e8);
        assertEq(usdt.balanceOf(vault), 10.4 ether);
    }

    function test_messageIsReadable() public {
        string memory message = zec.payMessage(vault, 0.0104e8, 0, deadline);
        assertTrue(vm.contains(message, "Pay: 0.01040000 test ZEC (no value)"));
        assertTrue(vm.contains(zec.payMessage(vault, 12e8 + 1, 0, deadline), "Pay: 12.00000001 test ZEC"));
    }

    function test_payCannotBeReplayedRedirectedOrForged() public {
        bytes memory sig = _paySig(OWNER_KEY, vault, 0.0104e8);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.pay(owner, relayer, 0.0104e8, deadline, sig);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.pay(owner, vault, 0.02e8, deadline, sig);
        bytes memory forged = _paySig(CANCEL_KEY, vault, 0.0104e8);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.pay(owner, vault, 0.0104e8, deadline, forged);
        zec.pay(owner, vault, 0.0104e8, deadline, sig);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.pay(owner, vault, 0.0104e8, deadline, sig);
    }

    function test_payRejectsExpiredEmptyAndOverspend() public {
        bytes memory sig = _paySig(OWNER_KEY, vault, 0.06e8);
        vm.expectPartialRevert(bytes4(keccak256("ERC20InsufficientBalance(address,uint256,uint256)")));
        zec.pay(owner, vault, 0.06e8, deadline, sig);
        vm.expectRevert(TestZec.InvalidAmount.selector);
        zec.pay(owner, vault, 0, deadline, sig);
        vm.warp(deadline + 1);
        vm.expectRevert(TestZec.Expired.selector);
        zec.pay(owner, vault, 0.06e8, deadline, sig);
    }

    function test_takingBackReturnsZecMinusFee() public {
        _pay(0.0104e8);
        (JapriVaultFactory.Cancel memory c, bytes memory sig) = _cancel(address(zec));
        bytes memory payoutSig = _payoutSig(CANCEL_KEY, owner);
        vm.prank(relayer);
        zec.returnToZec(c, sig, owner, payoutSig);
        assertEq(zec.balanceOf(owner), 0.05e8 - 0.0104e8 + 0.01032e8);
        assertEq(usdt.balanceOf(relayer), FEE);
        assertEq(usdt.balanceOf(vault), 0);
    }

    function test_returnCannotBeRedirected() public {
        _pay(0.0104e8);
        (JapriVaultFactory.Cancel memory c, bytes memory sig) = _cancel(address(zec));
        bytes memory payoutSig = _payoutSig(CANCEL_KEY, owner);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.returnToZec(c, sig, relayer, payoutSig);
        bytes memory forged = _payoutSig(OWNER_KEY, relayer);
        vm.expectRevert(TestZec.InvalidSignature.selector);
        zec.returnToZec(c, sig, relayer, forged);
        (c, sig) = _cancel(owner);
        vm.expectRevert(TestZec.InvalidReturn.selector);
        zec.returnToZec(c, sig, owner, payoutSig);
    }

    function test_mintIsCappedAndHasEightDecimals() public {
        assertEq(zec.decimals(), 8);
        vm.expectRevert(TestZec.MintTooLarge.selector);
        zec.mint(owner, 0.1e8 + 1);
    }

    function testFuzz_moneyIsConserved(uint256 zats) public {
        zats = bound(zats, 10_000, 0.05e8);
        _pay(zats);
        (JapriVaultFactory.Cancel memory c, bytes memory sig) = _cancel(address(zec));
        bytes memory payoutSig = _payoutSig(CANCEL_KEY, owner);
        vm.prank(relayer);
        zec.returnToZec(c, sig, owner, payoutSig);
        assertEq(zec.balanceOf(owner), 0.05e8 - FEE / 1e13);
    }
}
