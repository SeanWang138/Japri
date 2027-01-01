// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract TestUsdt is ERC20 {
    uint256 public constant MAX_MINT = 1_000 ether;

    error MintTooLarge();

    constructor() ERC20("Japri Test USDT (no value)", "tUSDT") {}

    function mint(address to, uint256 amount) external {
        if (amount > MAX_MINT) revert MintTooLarge();
        _mint(to, amount);
    }
}
