const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const { ethers } = hre;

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

function pickAbi(abi, allowedNames) {
  return abi.filter((item) => item.type === "function" && allowedNames.includes(item.name));
}

async function main() {
  const [deployer, fallbackTeam, fallbackCommunity, fallbackLiquidity] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  const block = await ethers.provider.getBlock("latest");

  const teamBeneficiary = process.env.TEAM_BENEFICIARY || fallbackTeam.address;
  const communityReceiver =
    process.env.COMMUNITY_AIRDROP_RECEIVER || fallbackCommunity.address;
  const liquidityReceiver = process.env.LIQUIDITY_RECEIVER || fallbackLiquidity.address;

  console.log("Deploying with account:", deployer.address);
  console.log("Network chainId:", network.chainId.toString());

  const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
  const token = await GovernanceToken.deploy(deployer.address, TOTAL_SUPPLY);
  await token.waitForDeployment();

  const TokenVesting = await ethers.getContractFactory("TokenVesting");
  const vesting = await TokenVesting.deploy(
    token.target,
    teamBeneficiary,
    BigInt(block.timestamp + VESTING_START_OFFSET),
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

  // Distribution plan:
  // 40% goes into TokenVesting for the team.
  // 30% goes into the Treasury contract controlled by the timelock.
  // 20% goes to the community airdrop wallet.
  // 10% goes to the liquidity wallet.
  await (await token.transfer(vesting.target, TEAM_ALLOCATION)).wait();
  await (await token.transfer(treasury.target, TREASURY_ALLOCATION)).wait();
  await (await token.transfer(communityReceiver, COMMUNITY_ALLOCATION)).wait();
  await (await token.transfer(liquidityReceiver, LIQUIDITY_ALLOCATION)).wait();

  const tokenArtifact = await hre.artifacts.readArtifact("GovernanceToken");
  const governorArtifact = await hre.artifacts.readArtifact("MyGovernor");
  const treasuryArtifact = await hre.artifacts.readArtifact("Treasury");

  const frontendContracts = {
    network: {
      name: hre.network.name,
      chainId: Number(network.chainId)
    },
    deployedAtBlock: await ethers.provider.getBlockNumber(),
    addresses: {
      governanceToken: token.target,
      tokenVesting: vesting.target,
      timelock: timelock.target,
      governor: governor.target,
      treasury: treasury.target,
      box: box.target
    },
    allocations: {
      totalSupply: TOTAL_SUPPLY.toString(),
      team: TEAM_ALLOCATION.toString(),
      treasury: TREASURY_ALLOCATION.toString(),
      community: COMMUNITY_ALLOCATION.toString(),
      liquidity: LIQUIDITY_ALLOCATION.toString()
    },
    abi: {
      governanceToken: pickAbi(tokenArtifact.abi, [
        "name",
        "symbol",
        "decimals",
        "balanceOf",
        "getVotes",
        "delegates",
        "delegate"
      ]),
      governor: pickAbi(governorArtifact.abi, [
        "name",
        "state",
        "proposalVotes",
        "proposalSnapshot",
        "proposalDeadline",
        "castVote"
      ]),
      treasury: pickAbi(treasuryArtifact.abi, ["maxSingleTransfer"])
    }
  };

  const outputPath = path.join(__dirname, "..", "frontend", "contracts.json");
  fs.writeFileSync(outputPath, JSON.stringify(frontendContracts, null, 2));

  console.log("GovernanceToken:", token.target);
  console.log("TokenVesting:", vesting.target);
  console.log("TimelockController:", timelock.target);
  console.log("MyGovernor:", governor.target);
  console.log("Treasury:", treasury.target);
  console.log("Box:", box.target);
  console.log("Team beneficiary:", teamBeneficiary);
  console.log("Community receiver:", communityReceiver);
  console.log("Liquidity receiver:", liquidityReceiver);
  console.log("frontend/contracts.json updated");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
