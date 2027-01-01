// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract JapriSweeperImpl {
    using SafeERC20 for IERC20;

    address public immutable FACTORY;

    error OnlyFactory();

    constructor(address factory) {
        FACTORY = factory;
    }

    function sweep(address token, address to) external {
        if (msg.sender != FACTORY) revert OnlyFactory();
        IERC20(token).safeTransfer(to, IERC20(token).balanceOf(address(this)));
    }
}
