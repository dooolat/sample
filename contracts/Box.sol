// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Box
/// @notice Simple controlled contract that can only be changed through governance.
contract Box is Ownable {
    uint256 private storedValue;

    event ValueStored(uint256 newValue);

    constructor(address initialOwner) Ownable(initialOwner) {
        require(initialOwner != address(0), "Owner is zero");
    }

    function store(uint256 newValue) external onlyOwner {
        storedValue = newValue;
        emit ValueStored(newValue);
    }

    function retrieve() external view returns (uint256) {
        return storedValue;
    }
}
