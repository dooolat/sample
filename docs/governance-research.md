# DAO Governance Research

## Introduction
Decentralized autonomous organizations, or DAOs, try to replace traditional management with
transparent rules and on-chain voting. This model is attractive because members can propose ideas,
vote, and verify the final execution on a public blockchain. At the same time, DAO governance is not
automatically fair or secure. The design of the voting system, the distribution of tokens, the legal
status of the organization, and the quality of the execution process all matter.

This document compares major governance models, reviews real DAO examples, and studies two famous
governance failures. It also discusses legal questions around Wyoming DAO LLCs and the European
Union’s MiCA framework, then ends with future trends such as optimistic governance, veToken models,
and time-weighted voting.

## 1. Governance Models

### 1.1 Token-weighted voting
Token-weighted voting is the most common DAO model. In this system, one token usually equals one
vote. Protocols like Uniswap, Aave, and Compound use this approach or a close variation of it. The
main advantage is simplicity. It is easy to understand, easy to implement on-chain, and easy to
audit. It also aligns voting power with economic exposure: people with more capital at risk have more
influence.

However, token-weighted voting has clear weaknesses. Large holders can dominate outcomes. Small
holders often feel that their vote does not matter, which lowers participation. This model can also
lead to governance capture if a few whales, funds, or aligned delegates control enough voting power.
So token-weighted governance is simple and efficient, but it can become politically unequal.

### 1.2 Quadratic voting
Quadratic voting tries to reduce whale dominance by making additional voting power more expensive.
Instead of paying linearly, a voter pays according to the square of the influence they want. This
means broad support from many users can matter more than a small number of very large holders. In
theory, quadratic voting can better measure intensity of preference and encourage more balanced
decisions.

The main problem is implementation. A pure quadratic model is vulnerable if one person can split
their holdings across many wallets. This is called a Sybil attack. For this reason, quadratic voting
often works best when there is some identity layer or reputation layer, but identity systems are hard
to build in a permissionless environment. As a result, quadratic voting is attractive in theory but
more complex in practice.

### 1.3 Conviction voting
Conviction voting gives more weight to support that stays strong over time. Instead of a short voting
window with a fixed snapshot, conviction voting accumulates support gradually. This is useful for
treasury allocation, grants, and long-term budgeting, because it rewards persistent preference rather
than sudden mobilization.

Its advantage is that it can reduce governance drama and better fit ongoing resource allocation.
Still, conviction voting is harder to explain and harder to model than simple token-weighted voting.
It may also be too slow for urgent protocol upgrades or emergency actions.

### 1.4 Comparison
Token-weighted voting is best for simple execution and broad ecosystem compatibility. Quadratic voting
is better for fairness, but it needs stronger anti-Sybil protections. Conviction voting is useful for
slow treasury decisions, but not always for urgent technical governance. In practice, many DAOs may
use a hybrid approach: token-weighted voting for protocol upgrades, and more experimental methods for
grants or signaling.

## 2. Real-World DAO Analysis

### 2.1 Uniswap DAO
Uniswap’s governance process uses discussion, off-chain sentiment checks, and on-chain execution. The
official Uniswap governance docs describe a three-phase process: Request for Comment, Temperature
Check, and Onchain Vote. One useful example is the 2025 forum proposal **Treasury Delegation Round
2**. The idea was to allocate up to 15 million UNI from the treasury as delegated voting power to
selected delegates, with expiration dates and evaluation rules. The motivation was not just treasury
management. It was also to keep quorum healthy and reduce the risk that too few active delegates
could defend governance.

This example is important because it shows that governance is not only about changing code. It is
also about keeping the social system healthy. The proposal aimed to support under-represented but
active delegates, introduce 12-month expirations, and add performance review standards such as 80%
participation. The official forum post states that a Snapshot vote had passed earlier, though the
process was described as contentious and later revised before final on-chain ratification.

Verified turnout figure: `[insert verified turnout here]`

Outcome: the proposal demonstrates how Uniswap uses governance not only for protocol upgrades, but
also for shaping representation, delegate quality, and quorum resilience.

### 2.2 Aave DAO
Aave governance provides a clearer on-chain example with published voting results. Proposal 222,
**Risk Parameter Updates Aave V3 Polygon**, proposed changes to nine risk parameters across four
assets, including Loan-to-Value, Liquidation Threshold, and Liquidation Bonus settings. The proposal
was executed on **May 15, 2023** according to Aave’s governance portal.

The Aave proposal page shows 478,206 AAVE voting in favor, 0 against, a quorum requirement of
320,000 AAVE, and a total voting power base of 16,000,000 AAVE. This is a strong example of a DAO
using governance to tune risk settings rather than only approve large treasury spending. It shows a
practical governance pattern: specialist teams model the risk, the community reviews it, and on-chain
governance approves execution.

Outcome: the proposal passed, reached quorum, and was executed. This suggests that in mature DeFi
systems, governance often acts as a risk management layer rather than only a political layer.

## 3. Governance Attacks

### 3.1 Beanstalk governance attack
The Beanstalk attack is one of the clearest examples of governance design failure. In its official
postmortem, Beanstalk explains that on **April 17, 2022**, the protocol was attacked through its
governance mechanism and about **$77 million** in non-Bean assets were stolen. The attacker used a
flash loan to gain temporary voting power, push through a malicious proposal, and transfer assets to
their own address.

What went wrong?
- Voting power could be manipulated in a short time window.
- Governance and execution were too close together.
- There was not enough protection against temporary capital concentration.

How to reduce this risk?
- Use historical vote snapshots, as `ERC20Votes` does.
- Add a voting delay and a timelock.
- Avoid governance systems where very short-term balances can control execution.

After the attack, Beanstalk paused its old on-chain governance and moved to a different control
structure while it reworked the system. This shows that governance is part of protocol security, not
just protocol administration.

### 3.2 Build Finance hostile takeover
The Build Finance case is different. It was less about flash loans and more about governance capture.
Public reporting, quoting Build Finance’s own statements, describes a malicious proposal that handed
control of the token contract, minting keys, governance contract, and treasury to the attacker. The
project said the attacker had “full control” and the DAO no longer controlled key infrastructure.

This event shows another governance weakness: if turnout is low and safeguards are weak, a determined
holder can use normal governance rules to take over the system. In other words, the contracts may work
exactly as written, while the political outcome is still disastrous.

Lessons from Build Finance:
- Low participation can be as dangerous as buggy code.
- Treasury and minting permissions should be carefully isolated.
- Delegation and quorum design matter as much as proposal execution code.
- Good governance needs social monitoring, not just smart contracts.

## 4. Legal Considerations

### 4.1 Wyoming DAO LLC
Wyoming was the first U.S. state to create a DAO-specific legal framework. The Wyoming
Decentralized Autonomous Organization Supplement states that a DAO can be organized as a limited
liability company, must maintain a registered agent in Wyoming, and must include DAO-specific
statements in its formation documents. The Wyoming Secretary of State also provides DAO LLC filing
forms and FAQs.

This matters because many DAOs want limited liability, a legal wrapper for contracts, and a clearer
way to interact with banks, service providers, and courts. But a Wyoming DAO LLC does not solve every
problem. It mainly gives a state-law entity structure. It does not automatically solve securities,
tax, or cross-border compliance questions.

### 4.2 EU MiCA framework
The EU’s Markets in Crypto-Assets Regulation, or MiCA, is another major legal development. According
to EUR-Lex, Regulation (EU) 2023/1114 applies from **December 30, 2024**, while rules for
asset-referenced tokens and e-money tokens started applying from **June 30, 2024**.

MiCA was not written only for DAOs. It is a wider crypto-assets framework for the EU. Still, it
matters to DAOs because token issuance, public offers, listings, and service-provider activities can
fall inside its scope. For a DAO project, the practical lesson is simple: “decentralized” branding
does not remove legal responsibilities if there are identifiable operators, issuers, or service
providers.

## 5. Future of Governance

### 5.1 Optimistic governance
Optimistic governance assumes a proposal can pass more quickly unless someone challenges it. This can
reduce process friction and make operations faster. It may work well for routine changes, but it
requires good monitoring and a reliable veto or challenge path.

### 5.2 veToken models
Vote-escrow, or veToken, models reward users who lock tokens for longer periods. In return, those
users receive more governance power or better economic rewards. This can align long-term commitment
with voting influence, but it can also become complicated and may encourage governance markets,
bribes, and specialist intermediaries.

### 5.3 Time-weighted voting
Time-weighted voting tries to reward long-term alignment rather than short-term balance size. A voter
who holds or locks tokens for longer may receive more influence than a voter who arrives only for one
proposal. This can be a useful answer to short-term speculation, though it introduces more design and
auditing complexity.

## Conclusion
DAO governance is not one solved problem. It is a combination of economics, software engineering,
security design, and legal structure. Token-weighted voting remains the dominant model because it is
simple and widely supported, but it creates clear concentration risks. Quadratic and conviction voting
offer interesting alternatives, though both are harder to deploy safely.

Real systems such as Uniswap and Aave show that governance is now a normal operating layer for DeFi.
At the same time, Beanstalk and Build Finance show that governance itself can become the attack
surface. For that reason, a secure DAO should combine vote snapshots, timelocks, role separation,
clear monitoring, and active community participation. A DAO is strongest when its social process and
its smart contracts reinforce each other.

## References
1. Uniswap Docs, “Governance Process”: https://developers.uniswap.org/docs/ecosystem/governance/governance-process
2. Uniswap Governance Forum, “Treasury Delegation Round 2”: https://gov.uniswap.org/t/rfc-treasury-delegation-round-2/25355
3. Aave Governance Proposal 222, “Risk Parameter Updates Aave V3 Polygon”: https://governance-v2.aave.com/governance/proposal/222/
4. Beanstalk Farms, “Beanstalk Governance Exploit”: https://bean.money/blog/beanstalk-governance-exploit
5. Beanstalk Docs, “Disclosures”: https://docs.bean.money/almanac/disclosures
6. Wyoming Legislature, “Wyoming Decentralized Autonomous Organization Supplement”: https://wyoleg.gov/NXT/gateway.dll/Statutes/2021%20Titles/879/1045/1046
7. Wyoming Secretary of State, DAO LLC forms and FAQs: https://sos.wyo.gov/Forms/ and https://sos.wyo.gov/Business/Docs/DAOs_FAQs.pdf
8. EUR-Lex, Regulation (EU) 2023/1114 (MiCA): https://eur-lex.europa.eu/legal-content/EN/LSU/?uri=CELEX:32023R1114
9. Decrypt, “Build Finance DAO Falls to Governance Takeover”: https://decrypt.co/92970
