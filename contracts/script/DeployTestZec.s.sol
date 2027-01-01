// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {JapriVaultFactory} from "../src/JapriVaultFactory.sol";
import {TestUsdt} from "../src/TestUsdt.sol";
import {TestZec} from "../src/TestZec.sol";

contract DeployTestZec is Script {
    error TestnetOnly();

    function run() external {
        if (block.chainid != 97) revert TestnetOnly();
        address usdt = vm.envAddress("NEXT_PUBLIC_USDT_ADDRESS");
        address factory = vm.envAddress("NEXT_PUBLIC_VAULT_FACTORY_ADDRESS");
        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        TestZec zec = new TestZec(TestUsdt(usdt), JapriVaultFactory(factory));
        vm.stopBroadcast();
        console.log("NEXT_PUBLIC_TEST_ZEC_ADDRESS=%s", address(zec));
    }
}
