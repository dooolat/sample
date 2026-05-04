const { expect } = require("chai");
const { loadFixture, mine, time } = require("@nomicfoundation/hardhat-network-helpers");

const {
  ProposalState,
  TIMELOCK_DELAY,
  VOTING_DELAY,
  VOTING_PERIOD,
  buildProposal,
  deployDaoFixture,
  getProposalId
} = require("./helpers/daoFixture");

describe("End-to-end DAO workflow", function () {
  it("stores 42 in Box after a full governance lifecycle", async function () {
    const { token, governor, timelock, treasury, box, community } = await loadFixture(deployDaoFixture);

    expect(await treasury.owner()).to.equal(timelock.target);
    expect(await box.owner()).to.equal(timelock.target);

    await token.connect(community).delegate(community.address);

    const proposal = buildProposal(
      box.target,
      0,
      box.interface.encodeFunctionData("store", [42]),
      "Store 42 in Box through governance"
    );

    await governor
      .connect(community)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await mine(VOTING_DELAY + 1);
    expect(await governor.state(proposalId)).to.equal(ProposalState.Active);

    await governor.connect(community).castVote(proposalId, 1);
    await mine(VOTING_PERIOD + 1);

    expect(await governor.state(proposalId)).to.equal(ProposalState.Succeeded);

    await governor.queue(
      proposal.targets,
      proposal.values,
      proposal.calldatas,
      proposal.descriptionHash
    );

    expect(await governor.state(proposalId)).to.equal(ProposalState.Queued);

    await time.increase(TIMELOCK_DELAY + 1);

    await governor.execute(
      proposal.targets,
      proposal.values,
      proposal.calldatas,
      proposal.descriptionHash
    );

    expect(await governor.state(proposalId)).to.equal(ProposalState.Executed);
    expect(await box.retrieve()).to.equal(42);
  });
});
