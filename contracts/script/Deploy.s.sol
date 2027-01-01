// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {JapriVaultFactory} from "../src/JapriVaultFactory.sol";
import {TestUsdt} from "../src/TestUsdt.sol";

contract Deploy is Script {
    error TestnetOnly();

    function run() external {
        if (block.chainid != 97) revert TestnetOnly();
        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        JapriVaultFactory factory = new JapriVaultFactory();
        TestUsdt usdt = new TestUsdt();
        vm.stopBroadcast();
        console.log("NEXT_PUBLIC_VAULT_FACTORY_ADDRESS=%s", address(factory));
        console.log("NEXT_PUBLIC_USDT_ADDRESS=%s", address(usdt));
    }
}
