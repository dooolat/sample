# Demo Script

## Target Length
10 to 15 minutes

## 1. Introduction (1 minute)
- State the assignment goal: build a DAO with token voting, timelock execution, treasury control,
  and a frontend.
- Show the contract list: GovernanceToken, TokenVesting, MyGovernor, TimelockController, Treasury,
  Box.

## 2. Token Deployment and Distribution (2 minutes)
- Run the deployment script.
- Point to the printed addresses.
- Explain the token distribution:
  - 40% team tokens go to `TokenVesting`
  - 30% go to `Treasury`
  - 20% go to the community wallet
  - 10% go to the liquidity wallet
- Show `frontend/contracts.json` as proof of generated deployment data.

## 3. Vote Delegation (2 minutes)
- Use one account to self-delegate and explain that `ERC20Votes` requires delegation to activate
  voting power.
- Use another account to delegate to a different delegatee.
- Show the transaction hash and the updated voting power.

## 4. Full Proposal Lifecycle (4 minutes)
- Show the proposal data for `Box.store(42)`.
- Explain proposal creation.
- Move through the states:
  - Pending
  - Active
  - Succeeded
  - Queued
  - Executed
- Show that `Box.retrieve()` returns `42` after execution.

## 5. Treasury Interaction (2 minutes)
- Show a second proposal that transfers governance tokens from the Treasury to another address.
- Explain why the Treasury is owned by the Timelock and not by a normal wallet.
- Highlight the Treasury transfer event.

## 6. Frontend Walkthrough (2 minutes)
- Open the frontend.
- Connect MetaMask.
- Show token balance, voting power, and delegate address.
- Load a proposal by proposal ID.
- Cast a vote and show the vote transaction hash.

## 7. Security Audit Summary (1 minute)
- Mention the main risks:
  - whale control
  - low participation
  - governance capture
  - flash-loan voting attempts
- Explain how vote snapshots, quorum, and the timelock reduce these risks.

## 8. Gas Cost Summary (1 minute)
- Show transaction receipts for:
  - delegation
  - proposal creation
  - vote
  - queue
  - execute
- Present them as a small table or screenshot during the video.

## Final Reminder
- End by showing that tests pass with `npx hardhat test`.
- Mention that `scripts/checkRoles.js` can be used after deployment to verify ownership and roles.
