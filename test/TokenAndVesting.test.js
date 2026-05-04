const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, mine, time } = require("@nomicfoundation/hardhat-network-helpers");

const {
  COMMUNITY_ALLOCATION,
  TEAM_ALLOCATION,
  VESTING_DURATION,
  deployDaoFixture
} = require("./helpers/daoFixture");

describe("GovernanceToken and TokenVesting", function () {
  it("deploys the token with the expected initial supply", async function () {
    const { token, constants } = await loadFixture(deployDaoFixture);

    expect(await token.totalSupply()).to.equal(constants.TOTAL_SUPPLY);
    expect(await token.initialSupply()).to.equal(constants.TOTAL_SUPPLY);
  });

  it("distributes tokens to vesting, treasury, community, and liquidity", async function () {
    const { token, vesting, treasury, community, liquidity, deployer, constants } =
      await loadFixture(deployDaoFixture);

    expect(await token.balanceOf(vesting.target)).to.equal(constants.TEAM_ALLOCATION);
    expect(await token.balanceOf(treasury.target)).to.equal(constants.TREASURY_ALLOCATION);
    expect(await token.balanceOf(community.address)).to.equal(constants.COMMUNITY_ALLOCATION);
    expect(await token.balanceOf(liquidity.address)).to.equal(constants.LIQUIDITY_ALLOCATION);
    expect(await token.balanceOf(deployer.address)).to.equal(0);
  });

  it("supports vote delegation", async function () {
    const { token, community } = await loadFixture(deployDaoFixture);

    await token.connect(community).delegate(community.address);

    expect(await token.delegates(community.address)).to.equal(community.address);
    expect(await token.getVotes(community.address)).to.equal(COMMUNITY_ALLOCATION);
  });

  it("keeps voting power snapshots for past blocks", async function () {
    const { token, community, liquidity } = await loadFixture(deployDaoFixture);

    const delegateTx = await token.connect(community).delegate(community.address);
    const delegateReceipt = await delegateTx.wait();
    const delegationBlock = delegateReceipt.blockNumber;

    await mine(1);

    expect(await token.getPastVotes(community.address, delegationBlock - 1)).to.equal(0);
    expect(await token.getPastVotes(community.address, delegationBlock)).to.equal(COMMUNITY_ALLOCATION);

    const transferAmount = ethers.parseEther("1000");
    await token.connect(community).transfer(liquidity.address, transferAmount);

    expect(await token.getVotes(community.address)).to.equal(COMMUNITY_ALLOCATION - transferAmount);
    expect(await token.getPastVotes(community.address, delegationBlock)).to.equal(COMMUNITY_ALLOCATION);
  });

  it("supports permit signatures for gasless approvals", async function () {
    const { token, community, liquidity } = await loadFixture(deployDaoFixture);

    const permitAmount = ethers.parseEther("250");
    const nonce = await token.nonces(community.address);
    const deadline = BigInt((await time.latest()) + 3600);
    const network = await ethers.provider.getNetwork();

    const domain = {
      name: "BT2 Governance Token",
      version: "1",
      chainId: Number(network.chainId),
      verifyingContract: token.target
    };

    const types = {
      Permit: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" }
      ]
    };

    const values = {
      owner: community.address,
      spender: liquidity.address,
      value: permitAmount,
      nonce,
      deadline
    };

    const signature = await community.signTypedData(domain, types, values);
    const { v, r, s } = ethers.Signature.from(signature);

    await token.permit(
      community.address,
      liquidity.address,
      permitAmount,
      deadline,
      v,
      r,
      s
    );

    expect(await token.allowance(community.address, liquidity.address)).to.equal(permitAmount);
  });

  it("does not release team tokens before vesting starts", async function () {
    const { vesting } = await loadFixture(deployDaoFixture);

    expect(await vesting.releasable()).to.equal(0);
    await expect(vesting.release()).to.be.revertedWith("No tokens available");
  });

  it("releases part of the team allocation after time passes", async function () {
    const { token, vesting, teamBeneficiary, startTimestamp } = await loadFixture(deployDaoFixture);
    const tolerance = ethers.parseEther("0.1");

    await time.increaseTo(Number(startTimestamp) + VESTING_DURATION / 2);

    expect(await vesting.releasable()).to.be.closeTo(TEAM_ALLOCATION / 2n, tolerance);

    await vesting.release();

    expect(await token.balanceOf(teamBeneficiary.address)).to.be.closeTo(
      TEAM_ALLOCATION / 2n,
      tolerance
    );
    expect(await vesting.released()).to.be.closeTo(TEAM_ALLOCATION / 2n, tolerance);
  });

  it("releases all remaining team tokens after 12 months", async function () {
    const { token, vesting, teamBeneficiary, startTimestamp } = await loadFixture(deployDaoFixture);

    await time.increaseTo(Number(startTimestamp) + VESTING_DURATION + 1);
    await vesting.release();

    expect(await token.balanceOf(teamBeneficiary.address)).to.equal(TEAM_ALLOCATION);
    expect(await token.balanceOf(vesting.target)).to.equal(0);
    expect(await vesting.released()).to.equal(TEAM_ALLOCATION);
  });
});
