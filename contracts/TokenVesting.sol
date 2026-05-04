// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title TokenVesting
/// @notice Holds the team allocation and releases it linearly over 12 months.
contract TokenVesting is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public immutable beneficiary;
    uint64 public immutable startTimestamp;
    uint64 public immutable duration;

    uint256 public released;

    event TokensReleased(address indexed beneficiary, uint256 amount);

    constructor(
        address tokenAddress,
        address beneficiaryAddress,
        uint64 startTimestamp_,
        uint64 duration_
    ) {
        require(tokenAddress != address(0), "Token is zero");
        require(beneficiaryAddress != address(0), "Beneficiary is zero");
        require(duration_ > 0, "Duration is zero");

        token = IERC20(tokenAddress);
        beneficiary = beneficiaryAddress;
        startTimestamp = startTimestamp_;
        duration = duration_;
    }

    function totalAllocation() public view returns (uint256) {
        return token.balanceOf(address(this)) + released;
    }

    function vestedAmount(uint64 timestamp) public view returns (uint256) {
        uint256 allocation = totalAllocation();

        if (timestamp <= startTimestamp) {
            return 0;
        }

        uint64 finish = startTimestamp + duration;
        if (timestamp >= finish) {
            return allocation;
        }

        uint256 elapsed = timestamp - startTimestamp;
        return (allocation * elapsed) / duration;
    }

    function releasable() public view returns (uint256) {
        return vestedAmount(uint64(block.timestamp)) - released;
    }

    function release() external nonReentrant {
        uint256 amount = releasable();
        require(amount > 0, "No tokens available");

        released += amount;
        token.safeTransfer(beneficiary, amount);

        emit TokensReleased(beneficiary, amount);
    }
}
