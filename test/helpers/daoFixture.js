const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

const BLOCKS_PER_DAY = 7200;
const VOTING_DELAY = BLOCKS_PER_DAY;
const VOTING_PERIOD = BLOCKS_PER_DAY * 7;
const TIMELOCK_DELAY = 2 * 24 * 60 * 60;
const VESTING_START_OFFSET = 24 * 60 * 60;
const VESTING_DURATION = 365 * 24 * 60 * 60;

const TOTAL_SUPPLY = ethers.parseEther("1000000");
const TEAM_ALLOCATION = (TOTAL_SUPPLY * 40n) / 100n;
const TREASURY_ALLOCATION = (TOTAL_SUPPLY * 30n) / 100n;
const COMMUNITY_ALLOCATION = (TOTAL_SUPPLY * 20n) / 100n;
const LIQUIDITY_ALLOCATION = (TOTAL_SUPPLY * 10n) / 100n;
const PROPOSAL_THRESHOLD = TOTAL_SUPPLY / 100n;
const QUORUM_PERCENTAGE = 4;

const ProposalState = {
  Pending: 0n,
  Active: 1n,
  Canceled: 2n,
  Defeated: 3n,
  Succeeded: 4n,
  Queued: 5n,
  Expired: 6n,
  Executed: 7n
};

async function deployDaoFixture() {
  const [
    deployer,
    teamBeneficiary,
    community,
    liquidity,
    delegatee,
    recipient,
    proposer,
    againstVoter
  ] = await ethers.getSigners();

  const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
  const token = await GovernanceToken.deploy(deployer.address, TOTAL_SUPPLY);
  await token.waitForDeployment();

  const startTimestamp = BigInt((await time.latest()) + VESTING_START_OFFSET);

  const TokenVesting = await ethers.getContractFactory("TokenVesting");
  const vesting = await TokenVesting.deploy(
    token.target,
    teamBeneficiary.address,
    startTimestamp,
    VESTING_DURATION
  );
  await vesting.waitForDeployment();

  const TimelockController = await ethers.getContractFactory("TimelockController");
  const timelock = await TimelockController.deploy(TIMELOCK_DELAY, [], [], deployer.address);
  await timelock.waitForDeployment();

  const MyGovernor = await ethers.getContractFactory("MyGovernor");
  const governor = await MyGovernor.deploy(
    token.target,
    timelock.target,
    VOTING_DELAY,
    VOTING_PERIOD,
    PROPOSAL_THRESHOLD,
    QUORUM_PERCENTAGE
  );
  await governor.waitForDeployment();

  const Treasury = await ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(timelock.target, TOTAL_SUPPLY);
  await treasury.waitForDeployment();

  const Box = await ethers.getContractFactory("Box");
  const box = await Box.deploy(timelock.target);
  await box.waitForDeployment();

  const proposerRole = await timelock.PROPOSER_ROLE();
  const executorRole = await timelock.EXECUTOR_ROLE();
  const cancellerRole = await timelock.CANCELLER_ROLE();
  const adminRole = await timelock.DEFAULT_ADMIN_ROLE();

  await (await timelock.grantRole(proposerRole, governor.target)).wait();
  await (await timelock.grantRole(executorRole, governor.target)).wait();
  await (await timelock.grantRole(cancellerRole, governor.target)).wait();
  await (await timelock.renounceRole(adminRole, deployer.address)).wait();

  await (await token.transfer(vesting.target, TEAM_ALLOCATION)).wait();
  await (await token.transfer(treasury.target, TREASURY_ALLOCATION)).wait();
  await (await token.transfer(community.address, COMMUNITY_ALLOCATION)).wait();
  await (await token.transfer(liquidity.address, LIQUIDITY_ALLOCATION)).wait();

  return {
    token,
    vesting,
    timelock,
    governor,
    treasury,
    box,
    deployer,
    teamBeneficiary,
    community,
    liquidity,
    delegatee,
    recipient,
    proposer,
    againstVoter,
    startTimestamp,
    constants: {
      BLOCKS_PER_DAY,
      VOTING_DELAY,
      VOTING_PERIOD,
      TIMELOCK_DELAY,
      VESTING_DURATION,
      TOTAL_SUPPLY,
      TEAM_ALLOCATION,
      TREASURY_ALLOCATION,
      COMMUNITY_ALLOCATION,
      LIQUIDITY_ALLOCATION,
      PROPOSAL_THRESHOLD,
      QUORUM_PERCENTAGE
    }
  };
}

function buildProposal(target, value, calldata, description) {
  return {
    targets: [target],
    values: [value],
    calldatas: [calldata],
    description,
    descriptionHash: ethers.id(description)
  };
}

async function getProposalId(governor, proposal) {
  return governor.hashProposal(
    proposal.targets,
    proposal.values,
    proposal.calldatas,
    proposal.descriptionHash
  );
}

module.exports = {
  BLOCKS_PER_DAY,
  VOTING_DELAY,
  VOTING_PERIOD,
  TIMELOCK_DELAY,
  VESTING_DURATION,
  VESTING_START_OFFSET,
  TOTAL_SUPPLY,
  TEAM_ALLOCATION,
  TREASURY_ALLOCATION,
  COMMUNITY_ALLOCATION,
  LIQUIDITY_ALLOCATION,
  PROPOSAL_THRESHOLD,
  QUORUM_PERCENTAGE,
  ProposalState,
  buildProposal,
  deployDaoFixture,
  getProposalId
};
