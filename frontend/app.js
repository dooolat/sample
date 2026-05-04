const stateLabels = [
  "Pending",
  "Active",
  "Canceled",
  "Defeated",
  "Succeeded",
  "Queued",
  "Expired",
  "Executed"
];

const ui = {
  connectButton: document.getElementById("connectButton"),
  refreshButton: document.getElementById("refreshButton"),
  walletStatus: document.getElementById("walletStatus"),
  networkStatus: document.getElementById("networkStatus"),
  accountAddress: document.getElementById("accountAddress"),
  governorAddress: document.getElementById("governorAddress"),
  tokenBalance: document.getElementById("tokenBalance"),
  votingPower: document.getElementById("votingPower"),
  delegateAddress: document.getElementById("delegateAddress"),
  treasuryLimit: document.getElementById("treasuryLimit"),
  delegateForm: document.getElementById("delegateForm"),
  delegateInput: document.getElementById("delegateInput"),
  delegateTxHash: document.getElementById("delegateTxHash"),
  proposalForm: document.getElementById("proposalForm"),
  proposalIdInput: document.getElementById("proposalIdInput"),
  proposalState: document.getElementById("proposalState"),
  proposalSnapshot: document.getElementById("proposalSnapshot"),
  proposalDeadline: document.getElementById("proposalDeadline"),
  againstVotes: document.getElementById("againstVotes"),
  forVotes: document.getElementById("forVotes"),
  abstainVotes: document.getElementById("abstainVotes"),
  voteButtons: document.querySelectorAll(".vote-button"),
  voteTxHash: document.getElementById("voteTxHash"),
  statusMessage: document.getElementById("statusMessage")
};

const appState = {
  contractsConfig: null,
  provider: null,
  signer: null,
  account: null,
  token: null,
  governor: null,
  treasury: null,
  currentProposalId: null
};

function setStatus(message) {
  ui.statusMessage.textContent = message;
}

function formatAddress(value) {
  if (!value || value === ethers.ZeroAddress) {
    return "No delegate set";
  }

  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function formatTokenAmount(value) {
  return `${Number(ethers.formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: 4
  })} BT2G`;
}

function formatVotes(value) {
  return Number(ethers.formatEther(value)).toLocaleString(undefined, {
    maximumFractionDigits: 4
  });
}

function ensureContractsConfigured() {
  if (!appState.contractsConfig || !appState.contractsConfig.addresses?.governor) {
    throw new Error("Contracts are not configured yet. Run the deployment script first.");
  }
}

async function loadContractsConfig() {
  const response = await fetch("./contracts.json");
  if (!response.ok) {
    throw new Error("Unable to load frontend/contracts.json");
  }

  appState.contractsConfig = await response.json();
  ui.governorAddress.textContent =
    appState.contractsConfig.addresses.governor || "Run deploy script first";
}

async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not available in this browser.");
  }

  ensureContractsConfigured();

  appState.provider = new ethers.BrowserProvider(window.ethereum);
  await appState.provider.send("eth_requestAccounts", []);

  appState.signer = await appState.provider.getSigner();
  appState.account = await appState.signer.getAddress();

  const network = await appState.provider.getNetwork();
  ui.walletStatus.textContent = "Connected";
  ui.accountAddress.textContent = appState.account;
  ui.networkStatus.textContent = `${appState.contractsConfig.network.name} / chainId ${network.chainId}`;

  appState.token = new ethers.Contract(
    appState.contractsConfig.addresses.governanceToken,
    appState.contractsConfig.abi.governanceToken,
    appState.signer
  );

  appState.governor = new ethers.Contract(
    appState.contractsConfig.addresses.governor,
    appState.contractsConfig.abi.governor,
    appState.signer
  );

  appState.treasury = new ethers.Contract(
    appState.contractsConfig.addresses.treasury,
    appState.contractsConfig.abi.treasury,
    appState.signer
  );

  ui.delegateInput.placeholder = appState.account;
  setStatus("Wallet connected. You can refresh token data or load a proposal by ID.");

  await refreshWalletData();
}

async function refreshWalletData() {
  if (!appState.token || !appState.account) {
    return;
  }

  const [balance, votes, delegate, maxTransfer] = await Promise.all([
    appState.token.balanceOf(appState.account),
    appState.token.getVotes(appState.account),
    appState.token.delegates(appState.account),
    appState.treasury.maxSingleTransfer()
  ]);

  ui.tokenBalance.textContent = formatTokenAmount(balance);
  ui.votingPower.textContent = `${formatVotes(votes)} votes`;
  ui.delegateAddress.textContent = formatAddress(delegate);
  ui.treasuryLimit.textContent = formatTokenAmount(maxTransfer);
}

async function handleDelegation(event) {
  event.preventDefault();

  if (!appState.token || !appState.account) {
    setStatus("Connect MetaMask before delegating votes.");
    return;
  }

  const delegatee = ui.delegateInput.value.trim() || appState.account;

  try {
    setStatus("Submitting delegation transaction...");
    const tx = await appState.token.delegate(delegatee);
    ui.delegateTxHash.textContent = tx.hash;
    await tx.wait();
    setStatus("Delegation confirmed.");
    await refreshWalletData();
  } catch (error) {
    setStatus(`Delegation failed: ${error.shortMessage || error.message}`);
  }
}

async function loadProposal(event) {
  event.preventDefault();

  if (!appState.governor) {
    setStatus("Connect MetaMask before loading proposal data.");
    return;
  }

  const proposalId = ui.proposalIdInput.value.trim();
  if (!proposalId) {
    setStatus("Enter a proposal ID first.");
    return;
  }

  try {
    const [proposalState, snapshot, deadline, tally] = await Promise.all([
      appState.governor.state(proposalId),
      appState.governor.proposalSnapshot(proposalId),
      appState.governor.proposalDeadline(proposalId),
      appState.governor.proposalVotes(proposalId)
    ]);

    appState.currentProposalId = proposalId;
    ui.proposalState.textContent = stateLabels[Number(proposalState)] || "Unknown";
    ui.proposalSnapshot.textContent = snapshot.toString();
    ui.proposalDeadline.textContent = deadline.toString();
    ui.againstVotes.textContent = formatVotes(tally.againstVotes);
    ui.forVotes.textContent = formatVotes(tally.forVotes);
    ui.abstainVotes.textContent = formatVotes(tally.abstainVotes);

    setStatus("Proposal data loaded.");
  } catch (error) {
    setStatus(`Could not load proposal: ${error.shortMessage || error.message}`);
  }
}

async function castVote(support) {
  if (!appState.governor || !appState.currentProposalId) {
    setStatus("Load a proposal before casting a vote.");
    return;
  }

  try {
    setStatus("Submitting vote transaction...");
    const tx = await appState.governor.castVote(appState.currentProposalId, support);
    ui.voteTxHash.textContent = tx.hash;
    await tx.wait();
    setStatus("Vote confirmed.");
    await loadProposal(new Event("submit"));
    await refreshWalletData();
  } catch (error) {
    setStatus(`Vote failed: ${error.shortMessage || error.message}`);
  }
}

async function bootstrap() {
  try {
    await loadContractsConfig();
  } catch (error) {
    setStatus(`${error.message}. Serve the frontend with npm run frontend after deployment.`);
  }
}

ui.connectButton.addEventListener("click", async () => {
  try {
    await connectWallet();
  } catch (error) {
    setStatus(error.message || "Failed to connect wallet.");
  }
});

ui.refreshButton.addEventListener("click", async () => {
  try {
    await refreshWalletData();
    if (appState.currentProposalId) {
      await loadProposal(new Event("submit"));
    }
    setStatus("Latest contract data loaded.");
  } catch (error) {
    setStatus(`Refresh failed: ${error.shortMessage || error.message}`);
  }
});

ui.delegateForm.addEventListener("submit", handleDelegation);
ui.proposalForm.addEventListener("submit", loadProposal);

ui.voteButtons.forEach((button) => {
  button.addEventListener("click", async (event) => {
    event.preventDefault();
    await castVote(Number(button.dataset.support));
  });
});

if (window.ethereum) {
  window.ethereum.on("accountsChanged", () => window.location.reload());
  window.ethereum.on("chainChanged", () => window.location.reload());
}

bootstrap();
