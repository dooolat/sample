const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, mine, time } = require("@nomicfoundation/hardhat-network-helpers");

const {
  COMMUNITY_ALLOCATION,
  LIQUIDITY_ALLOCATION,
  ProposalState,
  TIMELOCK_DELAY,
  VOTING_DELAY,
  VOTING_PERIOD,
  buildProposal,
  deployDaoFixture,
  getProposalId
} = require("./helpers/daoFixture");

describe("Governor and Timelock flow", function () {
  async function moveToActiveProposal() {
    await mine(VOTING_DELAY + 1);
  }

  async function moveToFinishedVote() {
    await mine(VOTING_PERIOD + 1);
  }

  it("runs propose -> vote -> queue -> execute for a treasury token transfer", async function () {
    const { token, governor, treasury, community, recipient } = await loadFixture(deployDaoFixture);

    await token.connect(community).delegate(community.address);

    const amount = ethers.parseEther("1000");
    const proposal = buildProposal(
      treasury.target,
      0,
      treasury.interface.encodeFunctionData("transferERC20", [
        token.target,
        recipient.address,
        amount
      ]),
      "Transfer governance tokens from the treasury"
    );

    await governor
      .connect(community)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await moveToActiveProposal();

    expect(await governor.state(proposalId)).to.equal(ProposalState.Active);

    await governor.connect(community).castVote(proposalId, 1);
    await moveToFinishedVote();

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
    expect(await token.balanceOf(recipient.address)).to.equal(amount);
  });

  it("allows governance to change a treasury parameter through the timelock", async function () {
    const { token, governor, treasury, community } = await loadFixture(deployDaoFixture);

    await token.connect(community).delegate(community.address);

    const newLimit = ethers.parseEther("50000");
    const proposal = buildProposal(
      treasury.target,
      0,
      treasury.interface.encodeFunctionData("setMaxSingleTransfer", [newLimit]),
      "Lower the treasury single transfer limit"
    );

    await governor
      .connect(community)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await moveToActiveProposal();
    await governor.connect(community).castVote(proposalId, 1);
    await moveToFinishedVote();
    await governor.queue(
      proposal.targets,
      proposal.values,
      proposal.calldatas,
      proposal.descriptionHash
    );

    await time.increase(TIMELOCK_DELAY + 1);
    await governor.execute(
      proposal.targets,
      proposal.values,
      proposal.calldatas,
      proposal.descriptionHash
    );

    expect(await treasury.maxSingleTransfer()).to.equal(newLimit);
  });

  it("lets a delegatee vote with voting power delegated by another holder", async function () {
    const { token, governor, box, community, delegatee } = await loadFixture(deployDaoFixture);

    await token.connect(community).delegate(delegatee.address);

    const proposal = buildProposal(
      box.target,
      0,
      box.interface.encodeFunctionData("store", [7]),
      "Store a delegated vote value"
    );

    await governor
      .connect(delegatee)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await moveToActiveProposal();
    await governor.connect(delegatee).castVote(proposalId, 1);

    const tally = await governor.proposalVotes(proposalId);
    expect(tally.forVotes).to.equal(COMMUNITY_ALLOCATION);
  });

  it("fails when quorum is not met", async function () {
    const { token, governor, box, community, proposer } = await loadFixture(deployDaoFixture);

    const proposerAllocation = ethers.parseEther("20000");
    await token.connect(community).transfer(proposer.address, proposerAllocation);
    await token.connect(proposer).delegate(proposer.address);

    const proposal = buildProposal(
      box.target,
      0,
      box.interface.encodeFunctionData("store", [11]),
      "Proposal with too few votes for quorum"
    );

    await governor
      .connect(proposer)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await moveToActiveProposal();
    await governor.connect(proposer).castVote(proposalId, 1);
    await moveToFinishedVote();

    expect(await governor.state(proposalId)).to.equal(ProposalState.Defeated);
  });

  it("is defeated when more delegated votes are cast against it", async function () {
    const { token, governor, box, community, proposer, againstVoter } =
      await loadFixture(deployDaoFixture);

    const proposerAllocation = ethers.parseEther("15000");
    const againstAllocation = ethers.parseEther("50000");

    await token.connect(community).transfer(proposer.address, proposerAllocation);
    await token.connect(community).transfer(againstVoter.address, againstAllocation);

    await token.connect(proposer).delegate(proposer.address);
    await token.connect(againstVoter).delegate(againstVoter.address);

    const proposal = buildProposal(
      box.target,
      0,
      box.interface.encodeFunctionData("store", [99]),
      "Proposal that should be voted down"
    );

    await governor
      .connect(proposer)
      .propose(proposal.targets, proposal.values, proposal.calldatas, proposal.description);

    const proposalId = await getProposalId(governor, proposal);

    await moveToActiveProposal();
    await governor.connect(proposer).castVote(proposalId, 1);
    await governor.connect(againstVoter).castVote(proposalId, 0);
    await moveToFinishedVote();

    const tally = await governor.proposalVotes(proposalId);

    expect(tally.forVotes).to.equal(proposerAllocation);
    expect(tally.againstVotes).to.equal(againstAllocation);
    expect(await governor.state(proposalId)).to.equal(ProposalState.Defeated);
  });
});
