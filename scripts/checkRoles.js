const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const { ethers } = hre;

async function main() {
  const contractsPath = path.join(__dirname, "..", "frontend", "contracts.json");

  if (!fs.existsSync(contractsPath)) {
    throw new Error("frontend/contracts.json not found. Run the deploy script first.");
  }

  const contracts = JSON.parse(fs.readFileSync(contractsPath, "utf8"));
  const timelock = await ethers.getContractAt("TimelockController", contracts.addresses.timelock);
  const treasury = await ethers.getContractAt("Treasury", contracts.addresses.treasury);
  const box = await ethers.getContractAt("Box", contracts.addresses.box);

  const proposerRole = await timelock.PROPOSER_ROLE();
  const executorRole = await timelock.EXECUTOR_ROLE();
  const cancellerRole = await timelock.CANCELLER_ROLE();
  const adminRole = await timelock.DEFAULT_ADMIN_ROLE();

  console.log("Governor has proposer role:", await timelock.hasRole(proposerRole, contracts.addresses.governor));
  console.log("Governor has executor role:", await timelock.hasRole(executorRole, contracts.addresses.governor));
  console.log("Governor has canceller role:", await timelock.hasRole(cancellerRole, contracts.addresses.governor));
  console.log("Treasury owner:", await treasury.owner());
  console.log("Box owner:", await box.owner());
  console.log("Timelock admin self-managed:", await timelock.hasRole(adminRole, contracts.addresses.timelock));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
