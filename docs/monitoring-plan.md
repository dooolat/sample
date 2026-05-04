# Monitoring Plan

## Goal
Monitor the DAO so that governance activity, treasury movements, and role-sensitive actions are
visible as soon as they happen.

## Priority Events

### Governor
- `ProposalCreated`
- `VoteCast`
- `ProposalQueued`
- `ProposalExecuted`
- `ProposalCanceled`

### TimelockController
- `CallScheduled`
- `CallExecuted`
- `Cancelled`
- `MinDelayChange`

### Treasury
- `TokenTransferred`
- `EthTransferred`
- `MaxSingleTransferUpdated`
- `EthReceived`

### Governance Token
- `DelegateChanged`
- `DelegateVotesChanged`
- `Transfer`

### Box
- `ValueStored`

## Metrics To Track
- Number of proposals created per month
- Proposal success rate
- Total votes cast per proposal
- Average time from proposal creation to execution
- Number and value of treasury transfers
- Largest delegate voting power share
- Number of active delegates over time

## Alert Ideas
- Alert when a proposal is created with treasury transfer calldata.
- Alert when a proposal reaches the queue stage.
- Alert when a treasury transfer exceeds a chosen threshold.
- Alert when a single delegate controls an unusually large portion of votes.
- Alert when the timelock delay is changed.

## Suggested Monitoring Stack
- Etherscan event subscriptions for quick manual monitoring
- A simple backend listener using Ethers.js or viem
- Optional dashboard in Dune, Flipside, or The Graph for long-term analytics

## Operational Routine
- Review new proposals daily during active governance periods.
- Review treasury transfer logs weekly.
- Review delegate concentration monthly.
- Re-check timelock roles after every governance upgrade or ownership change.
