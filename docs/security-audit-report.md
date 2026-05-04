# Security Audit Report

## Scope
This report reviews the following contracts:

- `contracts/GovernanceToken.sol`
- `contracts/TokenVesting.sol`
- `contracts/MyGovernor.sol`
- `contracts/Treasury.sol`
- `contracts/Box.sol`

## Slither Command
Run these commands after `npm install` and `npx hardhat compile`:

```bash
slither . --hardhat-ignore-compile
```

If Slither is not installed yet, install it separately with Python tooling on your machine.

## Slither Findings Placeholder
Paste your local Slither output here before submission:

```text
[Insert Slither findings here]
```

## Architecture Summary
The DAO uses an `ERC20Votes` governance token, a `Governor` contract, and a `TimelockController`.
The timelock owns the treasury and the `Box` contract, so successful proposals do not execute
immediately. This creates a review window after voting and before execution.

## Manual Review Findings

### 1. Centralization Risks
- Token-weighted voting means large holders still have significant influence.
- The initial distribution gives the treasury 30% and the vesting wallet 40%, so practical power
  depends on whether those tokens are delegated.
- During deployment, the deployer temporarily holds the timelock admin role only for setup. The
  deployer then renounces that role to reduce post-deployment privilege.
- The Governor is granted the proposer, executor, and canceller roles for the timelock flow in this
  project. In production, the team should review whether executor should remain Governor-only or be
  opened to `address(0)` for public execution.

### 2. Whale Governance Risk
- Yes, a whale with more than 50% of delegated voting power can usually pass proposals if quorum is
  reached and there is no stronger opposing coalition.
- The current safeguards are procedural rather than absolute:
  - vote delegation is explicit,
  - proposal threshold limits spam,
  - quorum enforces minimum participation,
  - the timelock delay gives users time to react before execution.
- These safeguards do not fully stop a majority holder. They mainly slow down malicious actions and
  make them visible.

### 3. Flash Loan Governance Risk
- Flash loan attacks become dangerous when voting power is measured only from the current balance at
  vote time.
- In this project, `ERC20Votes` uses checkpoints and `GovernorVotes` reads historical balances from
  the proposal snapshot block.
- Because the vote weight comes from a past block, an attacker cannot borrow tokens inside the same
  transaction and immediately use them to gain permanent voting power for that proposal.
- This does not remove every governance risk, but it blocks the classic same-transaction flash-loan
  voting pattern described in the Beanstalk case.

## Why Snapshots Matter
OpenZeppelin’s governance documentation explains that `ERC20Votes` stores historical balances and
that voting power is read from past snapshots rather than current balances. In practice, this means:

- proposal power is checked from prior voting checkpoints,
- votes are counted from the proposal snapshot block,
- later transfers do not rewrite old vote balances.

This is one of the most important protections in the system because governance decisions depend on
who had voting power at the correct historical moment, not who temporarily borrowed tokens later.

## Contract-by-Contract Notes

### GovernanceToken
- Uses `ERC20Votes` and `ERC20Permit`, which are standard and well-audited OpenZeppelin modules.
- No custom minting after deployment, so supply inflation through an owner function is not present.

### TokenVesting
- Uses linear vesting with a future start timestamp and a fixed duration.
- Release logic is simple and uses `SafeERC20`.
- The contract is not upgradeable, which reduces governance complexity.

### MyGovernor
- Uses OpenZeppelin Governor modules instead of custom vote accounting.
- Quorum is supply-based and historical, which is safer than current-balance checks.

### Treasury
- Only the owner can transfer funds or update the single-transfer limit.
- Ownership is assigned to the timelock, so successful proposals are required for sensitive actions.

### Box
- Very small attack surface.
- Ownership is assigned to the timelock, making it a good example of controlled governance action.

## Recommendations
- Consider a larger quorum or a higher proposal threshold if token concentration becomes severe.
- Consider public timelock execution (`EXECUTOR_ROLE` to `address(0)`) for liveness if the Governor
  should not be the only execution path.
- Add off-chain monitoring and alerting for `ProposalCreated`, `VoteCast`, `CallScheduled`, and
  treasury transfer events.
- Publish a delegate policy that defines expected participation and disclosure standards.
- For production, add a formal multisig emergency process only if the DAO clearly documents its
  powers and limitations.

## Conclusion
For a university assignment, the design is strong because it uses standard OpenZeppelin governance
components and avoids unnecessary custom logic. The biggest remaining risk is not low-level code
error but governance capture through token concentration or low participation. That is normal for
many DAO systems and should be explained clearly in the final presentation.
