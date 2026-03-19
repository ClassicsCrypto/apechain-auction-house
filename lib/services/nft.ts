import { NFTMetadata } from "../types";

export async function fetchNFTMetadata(tokenURI: string): Promise<NFTMetadata | null> {
  try {
    // Handle IPFS URIs
    let url = tokenURI;
    if (tokenURI.startsWith("ipfs://")) {
      url = `https://ipfs.io/ipfs/${tokenURI.replace("ipfs://", "")}`;
    }

    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch metadata");

    const metadata = await response.json();
    return {
      name: metadata.name || "Unknown NFT",
      description: metadata.description || "",
      image: metadata.image?.startsWith("ipfs://")
        ? `https://ipfs.io/ipfs/${metadata.image.replace("ipfs://", "")}`
        : metadata.image || "/placeholder-nft.png",
      attributes: metadata.attributes || [],
    };
  } catch (error) {
    console.error("Error fetching NFT metadata:", error);
    return null;
  }
}

export async function fetchTokenURI(
  nftContract: `0x${string}`,
  tokenId: bigint
): Promise<string | null> {
  try {
    // This would need to be implemented with a contract read call
    // For now, return a placeholder
    return null;
  } catch (error) {
    console.error("Error fetching token URI:", error);
    return null;
  }
}
