import hre from "hardhat";

const ethers = hre.ethers;

async function main() {
  console.log("Deploying AuctionHouse to ApeChain...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "APE");

  // Deploy AuctionHouse
  const AuctionHouseFactory = await ethers.getContractFactory("AuctionHouse");
  const auctionHouse = await AuctionHouseFactory.deploy();
  await auctionHouse.waitForDeployment();

  const address = await auctionHouse.getAddress();
  console.log("AuctionHouse deployed to:", address);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    auctionHouse: address,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
  };

  console.log("\nDeployment Info:", JSON.stringify(deploymentInfo, null, 2));

  // Wait for a few confirmations if on ApeChain
  if (hre.network.name === "apechain") {
    console.log("\nWaiting for block confirmations...");
    await auctionHouse.deploymentTransaction()?.wait(5);
    console.log("Confirmed!");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
