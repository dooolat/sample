# Deployment Checklist

## Before Deployment
- Confirm `hardhat.config.js` uses the correct RPC URL and private key.
- Confirm the Governor settings:
  - voting delay = 7200 blocks
  - voting period = 50400 blocks
  - proposal threshold = 1% of total supply
  - quorum = 4% of total supply
- Confirm the Timelock delay is `172800` seconds (2 days).
- Confirm the token allocation addresses are correct in `.env`.

## Deployment Order
1. Deploy `GovernanceToken`.
2. Deploy `TokenVesting`.
3. Deploy `TimelockController`.
4. Deploy `MyGovernor`.
5. Deploy `Treasury`.
6. Deploy `Box`.
7. Grant Governor roles on the Timelock.
8. Renounce the deployer admin role.
9. Transfer token allocations to vesting, treasury, community, and liquidity wallets.
10. Write `frontend/contracts.json`.

## Post-Deployment Verification
- Check Governor address in `frontend/contracts.json`.
- Check Timelock role assignments with `scripts/checkRoles.js`.
- Confirm Treasury owner is the Timelock address.
- Confirm Box owner is the Timelock address.
- Confirm the vesting contract holds 40% of supply.
- Confirm the treasury contract holds 30% of supply.
- Confirm community and liquidity wallets received 20% and 10%.
- Confirm contracts are verified on Etherscan if deploying to Sepolia.

## Governance Sanity Checks
- Self-delegate or delegate tokens to activate voting power.
- Create a small test proposal.
- Wait through voting delay.
- Cast at least one vote.
- Wait through voting period.
- Queue the successful proposal.
- Wait through the timelock delay.
- Execute the proposal.
- Confirm the target contract state changed.

## Submission Notes
- Save deployed addresses.
- Save Etherscan verification links.
- Save screenshots for compile, tests, deployment, delegation, voting, queue, execution, and UI.
