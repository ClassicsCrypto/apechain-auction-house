# ApeChain NFT Auction House

A full-stack decentralized NFT auction platform built on ApeChain, featuring deposit-based bidding and secure smart contracts.

## Features

### Smart Contract (AuctionHouse.sol)
- **Deposit-Based Bidding**: Bidders only pay a 5% deposit upfront (minimum 0.01 APE)
- **Escrow System**: NFTs are held securely in the contract during auctions
- **Winner Purchase Window**: 48-hour window for winners to complete purchase
- **Deposit Withdrawal**: Losing bidders can withdraw their deposits after auction ends
- **Penalty System**: Winners forfeit deposits if they don't complete purchase within 48 hours
- **Admin Controls**: Configurable deposit percentage and minimum deposit
- **Pause Functionality**: Emergency pause capability

### Frontend (Next.js 14)
- **Browse Auctions**: Grid view with filtering (Active/Ended/All)
- **Real-time Countdown**: Live auction timers
- **Wallet Connection**: wagmi + viem integration for ApeChain
- **Auction Details**: Full auction info with bidding interface
- **Responsive Design**: Mobile-friendly TailwindCSS styling
- **Transaction Management**: Clear feedback on transaction states

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, TailwindCSS
- **Smart Contracts**: Solidity ^0.8.24, OpenZeppelin
- **Blockchain**: ApeChain (Chain ID: 33139)
- **Web3**: wagmi v2, viem v2
- **State Management**: @tanstack/react-query
- **Testing**: Hardhat, Ethers v6
- **Development**: TypeScript, ESLint

## Project Structure

```
auction-site/
├── contracts/              # Solidity smart contracts
│   ├── AuctionHouse.sol   # Main auction contract
│   └── MockNFT.sol        # Test NFT contract
├── test/                   # Contract tests
│   └── AuctionHouse.test.ts
├── scripts/               # Deployment scripts
│   └── deploy.ts
├── app/                   # Next.js app directory
│   ├── auction/[id]/      # Auction detail page
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   └── providers.tsx      # Web3 providers
├── components/            # React components
│   ├── auction-card.tsx
│   ├── countdown-timer.tsx
│   └── header.tsx
├── lib/                   # Utilities and configs
│   ├── contracts/         # Contract ABIs
│   ├── hooks/             # Custom React hooks
│   ├── services/          # API services
│   ├── types.ts           # TypeScript types
│   ├── utils.ts           # Helper functions
│   └── wagmi.config.ts    # wagmi configuration
└── hardhat.config.ts      # Hardhat configuration
```

## Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd auction-site
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` and add:
- `PRIVATE_KEY`: Your deployment wallet private key (without 0x)
- `NEXT_PUBLIC_APECHAIN_RPC_URL`: ApeChain RPC URL
- `NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS`: Deployed contract address
- `NEXT_PUBLIC_SEQUENCE_WALLET_CONNECT_ID`: WalletConnect project ID

## Smart Contract Development

### Compile contracts
```bash
npx hardhat compile
```

### Run tests
```bash
npx hardhat test
```

Test coverage includes:
- ✅ Auction creation
- ✅ Deposit-based bidding
- ✅ Auction ending
- ✅ Winner purchase flow
- ✅ NFT reclaim (forfeit)
- ✅ Deposit withdrawal
- ✅ Admin functions
- ✅ Edge cases and security

### Deploy to ApeChain
```bash
npx hardhat run scripts/deploy.ts --network apechain
```

### Deploy to localhost (for testing)
```bash
# Terminal 1: Start local node
npx hardhat node

# Terminal 2: Deploy
npx hardhat run scripts/deploy.ts --network localhost
```

## Frontend Development

### Run development server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Build for production
```bash
npm run build
npm start
```

## Smart Contract Interface

### Key Functions

**For Sellers:**
```solidity
createAuction(address nftContract, uint256 tokenId, uint256 startingBid, uint256 durationDays)
reclaimNFT(uint256 auctionId)  // After 48h if winner doesn't pay
```

**For Bidders:**
```solidity
placeBid(uint256 auctionId, uint256 bidAmount) payable  // Send deposit as msg.value
purchaseNFT(uint256 auctionId) payable  // Winner pays remaining amount
withdrawDeposit(uint256 auctionId)  // Losers get deposit back
```

**For Anyone:**
```solidity
endAuction(uint256 auctionId)  // Call after duration expires
getAuction(uint256 auctionId) view returns (Auction memory)
getTotalAuctions() view returns (uint256)
```

### Events

```solidity
event AuctionCreated(uint256 indexed auctionId, address indexed seller, address indexed nftContract, uint256 tokenId, uint256 startingBid, uint256 endTime)
event BidPlaced(uint256 indexed auctionId, address indexed bidder, uint256 bidAmount, uint256 depositAmount)
event AuctionEnded(uint256 indexed auctionId, address indexed winner, uint256 finalBid)
event NFTPurchased(uint256 indexed auctionId, address indexed buyer, uint256 amount)
event NFTReclaimed(uint256 indexed auctionId, address indexed seller)
event DepositWithdrawn(uint256 indexed auctionId, address indexed bidder, uint256 amount)
```

## How It Works

### 1. Creating an Auction
1. Seller approves NFT transfer to AuctionHouse contract
2. Calls `createAuction()` with NFT details, starting bid, and duration
3. NFT is transferred to contract and held in escrow

### 2. Bidding
1. Bidder calls `placeBid(auctionId, bidAmount)` with deposit as msg.value
2. Deposit must be ≥ 5% of bid amount (minimum 0.01 APE)
3. Bid must be higher than current highest bid
4. Previous highest bidder can withdraw their deposit

### 3. Auction End
1. Anyone calls `endAuction(auctionId)` after duration expires
2. Auction is marked as ended
3. 48-hour purchase window begins

### 4. Winner Purchase
1. Winner calls `purchaseNFT(auctionId)` within 48 hours
2. Sends remaining amount (highestBid - deposit already paid)
3. NFT is transferred to winner
4. Total payment sent to seller

### 5. Forfeit / Reclaim
1. If winner doesn't purchase within 48 hours:
   - Seller can call `reclaimNFT(auctionId)`
   - NFT returned to seller
   - Winner's deposit kept as penalty (sent to seller)

### 6. Deposit Withdrawal
1. Losing bidders call `withdrawDeposit(auctionId)` after auction ends
2. Full deposit amount returned

## Security Features

- ✅ OpenZeppelin contracts for battle-tested security
- ✅ ReentrancyGuard on all state-changing functions
- ✅ Ownable for admin functions
- ✅ Pausable for emergency situations
- ✅ Input validation on all parameters
- ✅ Safe transfer patterns for ETH/APE
- ✅ Comprehensive test coverage

## Configuration

### ApeChain Network
- **Chain ID**: 33139
- **RPC URL**: https://apechain.calderachain.xyz/http
- **Currency**: APE (ApeCoin)
- **Explorer**: https://apechain.caldera.xyz

### Contract Settings (Configurable by Owner)
- **Deposit Percentage**: 500 basis points (5%) - adjustable via `setDepositBasisPoints()`
- **Minimum Deposit**: 0.01 APE - adjustable via `setMinimumDeposit()`
- **Purchase Window**: 48 hours (2880 minutes) - hardcoded constant

## Frontend Pages

### Home (`/`)
- Grid of all auctions
- Filter by Active/Ended/All
- Real-time countdown timers
- Quick auction preview cards

### Auction Detail (`/auction/[id]`)
- Full NFT display and metadata
- Current highest bid and bidder
- Live countdown timer
- Bidding interface (for active auctions)
- Purchase interface (for winners)
- Deposit withdrawal (for losers)
- NFT reclaim (for sellers after 48h)

## Wallet Integration

The dApp uses wagmi v2 with support for:
- **Injected Wallets** (MetaMask, etc.)
- **WalletConnect v2** (for mobile wallets)
- Extensible for additional connectors

## Testing the dApp

### Using Local Network

1. Start Hardhat node:
```bash
npx hardhat node
```

2. Deploy contracts:
```bash
npx hardhat run scripts/deploy.ts --network localhost
```

3. Deploy MockNFT for testing:
```bash
# Add to scripts/deploy.ts or create separate script
```

4. Update `.env` with local contract addresses

5. Run frontend:
```bash
npm run dev
```

6. Connect MetaMask to localhost:8545 and import test account

## Troubleshooting

### "Cannot read properties of undefined"
- Ensure contract is deployed and address is set in `.env`
- Check that you're connected to the correct network

### "Execution reverted"
- Check that NFT is approved for transfer before creating auction
- Ensure bid amount is higher than current highest bid
- Verify sufficient deposit amount sent

### "User rejected transaction"
- Make sure wallet is unlocked
- Check that you have sufficient APE for gas + deposit

## Future Enhancements

- [ ] Event-based bid history display
- [ ] NFT metadata fetching from contract
- [ ] IPFS integration for NFT images
- [ ] Reserve price option
- [ ] Auction extension on last-minute bids
- [ ] Bulk auction creation
- [ ] Notification system for bid updates
- [ ] Mobile app (React Native)
- [ ] Auction analytics dashboard

## License

MIT

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Smart contracts powered by [OpenZeppelin](https://openzeppelin.com/)
- Deployed on [ApeChain](https://apechain.com/)
- Web3 integration via [wagmi](https://wagmi.sh/)
