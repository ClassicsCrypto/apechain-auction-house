# Deployment Guide for ApeChain NFT Auction House

## Prerequisites

1. **Node.js** v18+ and npm
2. **Wallet** with APE tokens for:
   - Contract deployment (gas fees)
   - Testing the dApp
3. **Environment Setup** (see below)

## Step 1: Environment Configuration

Create a `.env` file in the root directory:

```bash
# Copy the example file
cp .env.example .env
```

Fill in the following values:

### For Smart Contract Deployment
```
PRIVATE_KEY=your_private_key_without_0x_prefix
```

### For Frontend
```
NEXT_PUBLIC_APECHAIN_RPC_URL=https://apechain.calderachain.xyz/http
NEXT_PUBLIC_APECHAIN_CHAIN_ID=33139
NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS=<will be filled after deployment>
NEXT_PUBLIC_SEQUENCE_WALLET_CONNECT_ID=<your_walletconnect_project_id>
```

## Step 2: Deploy Smart Contracts to ApeChain

### 1. Compile Contracts
```bash
npx hardhat compile
```

### 2. Run Tests (Optional but Recommended)
```bash
npx hardhat test
```

Expected output: ✅ 31 passing tests

### 3. Deploy to ApeChain
```bash
npx hardhat run scripts/deploy.ts --network apechain
```

**Save the deployed contract address!** You'll see output like:
```
AuctionHouse deployed to: 0x1234567890123456789012345678901234567890
```

### 4. Update Environment Variables
Copy the deployed address to your `.env`:
```
NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS=0x1234567890123456789012345678901234567890
```

### 5. Verify Contract (Optional)
If ApeChain supports contract verification:
```bash
npx hardhat verify --network apechain DEPLOYED_CONTRACT_ADDRESS
```

## Step 3: Deploy Frontend

### Option A: Deploy to Vercel (Recommended)

1. **Push to GitHub**
```bash
git add .
git commit -m "Initial commit"
git push origin main
```

2. **Import to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Add environment variables:
     - `NEXT_PUBLIC_APECHAIN_RPC_URL`
     - `NEXT_PUBLIC_APECHAIN_CHAIN_ID`
     - `NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS`
     - `NEXT_PUBLIC_SEQUENCE_WALLET_CONNECT_ID`
   - Click "Deploy"

3. **Your dApp is live!**
   - Access at: `https://your-project.vercel.app`

### Option B: Self-Host with PM2

1. **Build the application**
```bash
npm run build
```

2. **Install PM2**
```bash
npm install -g pm2
```

3. **Start the application**
```bash
pm2 start npm --name "auction-house" -- start
pm2 save
pm2 startup
```

4. **Configure Nginx (if using reverse proxy)**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option C: Deploy to Netlify

1. **Build command**: `npm run build`
2. **Publish directory**: `.next`
3. **Environment variables**: Same as Vercel

## Step 4: Configure Wallet Connect (Optional)

1. Go to [WalletConnect Cloud](https://cloud.walletconnect.com/)
2. Create a new project
3. Copy the Project ID
4. Add to `.env`:
```
NEXT_PUBLIC_SEQUENCE_WALLET_CONNECT_ID=your_project_id
```

## Step 5: Test the Deployment

### 1. Access the dApp
Navigate to your deployed URL

### 2. Connect Wallet
- Click "Connect Wallet"
- Ensure you're on ApeChain network (Chain ID: 33139)
- If not, add ApeChain to MetaMask:
  - **Network Name**: ApeChain
  - **RPC URL**: https://apechain.calderachain.xyz/http
  - **Chain ID**: 33139
  - **Currency Symbol**: APE
  - **Block Explorer**: https://apechain.caldera.xyz

### 3. Test NFT Auction Flow

**As a Seller:**
1. Mint or own an NFT on ApeChain
2. Approve the AuctionHouse contract to transfer your NFT:
   ```solidity
   // From your NFT contract
   approve(AUCTION_HOUSE_ADDRESS, tokenId)
   ```
3. Create an auction via contract interaction or build a UI for it

**As a Bidder:**
1. Navigate to active auction
2. Enter bid amount (must be > current highest or starting bid)
3. See required deposit (5% minimum)
4. Click "Place Bid"
5. Approve transaction in wallet

**As a Winner:**
1. After auction ends, view auction detail page
2. See remaining amount to pay
3. Click "Complete Purchase"
4. NFT is transferred to you

**As a Losing Bidder:**
1. After auction ends
2. Click "Withdraw Deposit"
3. Your deposit is returned

## Troubleshooting

### Contract Deployment Fails
- **Check balance**: Ensure wallet has sufficient APE for gas
- **Check RPC**: Verify ApeChain RPC is accessible
- **Network**: Confirm hardhat.config.ts has correct chain ID

### Frontend Build Fails
- Run `npm install` to ensure all dependencies are installed
- Check TypeScript errors: `npm run build`
- Verify all environment variables are set

### Wallet Won't Connect
- Ensure ApeChain is added to MetaMask
- Check that contract address is correct in `.env`
- Try clearing browser cache and reconnecting

### Transactions Fail
- **Insufficient funds**: Need APE for gas + deposit
- **NFT not approved**: Must approve AuctionHouse to transfer NFT first
- **Bid too low**: Bid must exceed current highest bid
- **Auction ended**: Cannot bid on ended auctions

## Post-Deployment Checklist

- [ ] Smart contract deployed successfully
- [ ] Contract address added to `.env`
- [ ] Frontend deployed and accessible
- [ ] Wallet connection works
- [ ] Can view auctions (even if none exist yet)
- [ ] Test create auction flow (need NFT)
- [ ] Test bidding flow
- [ ] Test purchase flow
- [ ] Test deposit withdrawal

## Security Considerations

### Before Mainnet Launch:
1. **Audit the smart contract** (recommended for production)
2. **Set appropriate contract parameters**:
   - Review `depositBasisPoints` (default 500 = 5%)
   - Review `minimumDeposit` (default 0.01 APE)
3. **Test extensively** on testnet first
4. **Consider insurance** for high-value NFTs
5. **Monitor** contract activity post-launch
6. **Have emergency plan** (pause functionality exists)

### Admin Controls:
The contract owner can:
- Adjust deposit percentage (max 10%)
- Adjust minimum deposit
- Pause contract in emergency
- Emergency withdraw (use responsibly)

## Monitoring

### View Contract Activity:
- **Block Explorer**: https://apechain.caldera.xyz/address/YOUR_CONTRACT_ADDRESS
- **Events**: Monitor `AuctionCreated`, `BidPlaced`, etc.

### Frontend Monitoring:
- Set up error tracking (Sentry, LogRocket, etc.)
- Monitor user feedback
- Track transaction success rates

## Maintenance

### Updating Smart Contract:
- Smart contracts are immutable
- Deploy new version if changes needed
- Update `NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS`

### Updating Frontend:
- Push changes to GitHub
- Vercel/Netlify auto-deploys
- Or rebuild and redeploy manually

## Support Resources

- **Hardhat Docs**: https://hardhat.org/docs
- **Next.js Docs**: https://nextjs.org/docs
- **wagmi Docs**: https://wagmi.sh/
- **ApeChain Docs**: https://docs.apechain.com/

## Contact

For issues or questions:
- GitHub Issues: [Your Repo]
- Email: [Your Email]
- Discord: [Your Server]

---

**Version**: 1.0.0
**Last Updated**: March 2026
