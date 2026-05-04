# Token Distribution Diagram

```mermaid
flowchart LR
    A["Initial Supply: 1,000,000 BT2G"] --> B["40% Team Allocation<br/>400,000 BT2G"]
    A --> C["30% Treasury<br/>300,000 BT2G"]
    A --> D["20% Community Airdrop<br/>200,000 BT2G"]
    A --> E["10% Liquidity<br/>100,000 BT2G"]
    B --> F["TokenVesting Contract<br/>12-month linear release"]
    C --> G["Treasury Contract<br/>Owned by Timelock"]
```

## Notes
- The deployment script mints the full supply to the deployer first.
- The deployer then distributes the supply to the vesting contract, treasury contract, community
  wallet, and liquidity wallet.
- This approach keeps the allocation easy to explain and easy to verify during deployment.
