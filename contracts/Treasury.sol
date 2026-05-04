// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title Treasury
/// @notice Holds DAO funds and only allows the timelock owner to move them.
contract Treasury is Ownable {
    using SafeERC20 for IERC20;

    uint256 public maxSingleTransfer;

    event EthReceived(address indexed sender, uint256 amount);
    event TokenTransferred(address indexed token, address indexed to, uint256 amount);
    event EthTransferred(address indexed to, uint256 amount);
    event MaxSingleTransferUpdated(uint256 previousValue, uint256 newValue);

    constructor(address initialOwner, uint256 initialMaxSingleTransfer)
        Ownable(initialOwner)
    {
        require(initialOwner != address(0), "Owner is zero");
        require(initialMaxSingleTransfer > 0, "Max transfer is zero");

        maxSingleTransfer = initialMaxSingleTransfer;
    }

    receive() external payable {
        emit EthReceived(msg.sender, msg.value);
    }

    function setMaxSingleTransfer(uint256 newLimit) external onlyOwner {
        require(newLimit > 0, "New limit is zero");

        emit MaxSingleTransferUpdated(maxSingleTransfer, newLimit);
        maxSingleTransfer = newLimit;
    }

    function transferERC20(address token, address to, uint256 amount) external onlyOwner {
        require(token != address(0), "Token is zero");
        require(to != address(0), "Recipient is zero");
        require(amount <= maxSingleTransfer, "Amount exceeds limit");

        IERC20(token).safeTransfer(to, amount);
        emit TokenTransferred(token, to, amount);
    }

    function transferETH(address payable to, uint256 amount) external onlyOwner {
        require(to != address(0), "Recipient is zero");
        require(amount <= maxSingleTransfer, "Amount exceeds limit");
        require(address(this).balance >= amount, "Insufficient ETH");

        (bool success, ) = to.call{value: amount}("");
        require(success, "ETH transfer failed");

        emit EthTransferred(to, amount);
    }
}
