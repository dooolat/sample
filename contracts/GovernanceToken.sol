// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";

/// @title GovernanceToken
/// @notice ERC20Votes token used by the DAO Governor for delegation and vote snapshots.
contract GovernanceToken is ERC20, ERC20Permit, ERC20Votes {
    uint256 public immutable initialSupply;

    constructor(address initialHolder, uint256 initialSupply_)
        ERC20("BT2 Governance Token", "BT2G")
        ERC20Permit("BT2 Governance Token")
    {
        require(initialHolder != address(0), "Initial holder is zero");
        require(initialSupply_ > 0, "Initial supply is zero");

        initialSupply = initialSupply_;
        _mint(initialHolder, initialSupply_);
    }

    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Votes)
    {
        super._update(from, to, value);
    }

    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}
