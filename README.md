# 🌿 On-Chain Registry for Invasive Species Control

Welcome to a decentralized solution for tackling one of the planet's biggest environmental threats: invasive species! This project uses the Stacks blockchain and Clarity smart contracts to create a global registry that coordinates reporting, verification, and control efforts. By leveraging blockchain, we enable transparent tracking, community-driven bounties, and automated payouts to incentivize real-world action against invasive plants, animals, and pests.

## ✨ Features

🌍 Global registry of invasive species sightings and control actions  
📍 Location-based reporting with geohash integration for precise mapping  
🔍 Community verification of reports to ensure accuracy  
💰 Automated bounty payouts in STX or custom tokens upon successful control verification  
🏆 Token rewards for reporters, verifiers, and controllers to encourage participation  
🛡️ Immutable audit trails for all actions to build trust and enable research  
🤝 Governance tools for community proposals on new species or bounty adjustments  
🚫 Anti-fraud mechanisms to prevent duplicate or false claims  

## 🛠 How It Works

This system involves 8 interconnected Clarity smart contracts that handle everything from species registration to payout automation. It's designed to solve real-world problems like fragmented global data on invasive species, lack of incentives for local action, and inefficient coordination between governments, NGOs, and citizens.

### Core Smart Contracts
Here's a breakdown of the 8 smart contracts that power the registry:

1. **SpeciesRegistryContract**: Manages the on-chain database of invasive species. Allows admins or governance to add species details (name, description, threat level) and prevents duplicates.  
2. **UserRegistryContract**: Handles user profiles and registrations. Users must register to report, verify, or claim bounties, with reputation scores based on past contributions.  
3. **ReportSubmissionContract**: Enables users to submit sightings with details like species ID, geohash location, timestamp, and proof (e.g., IPFS hash for photos). Emits events for verification.  
4. **VerificationContract**: Coordinates community or expert verification of reports. Requires a quorum of verifiers to approve; updates report status and rewards verifiers with small tokens.  
5. **BountyPoolContract**: Manages bounty funds. Allows donors (e.g., governments or orgs) to deposit STX/tokens tied to specific species or regions; sets payout amounts based on control difficulty.  
6. **ControlActionContract**: Tracks user-submitted control actions (e.g., removal proof via before/after photos). Links to verified reports and triggers bounty claims.  
7. **PayoutAutomationContract**: Automates reward distribution. Upon verified control action, it checks conditions and transfers bounties from the pool to the claimant's wallet.  
8. **GovernanceContract**: Enables token holders to vote on updates, like adding new species, adjusting bounty rates, or blacklisting fraudulent users. Uses quadratic voting for fairness.

### For Reporters (Citizens/Field Workers)
- Register your profile via UserRegistryContract.  
- Spot an invasive species? Call ReportSubmissionContract with the species ID, location (geohash), description, and proof hash.  
- Earn reputation tokens if your report gets verified—helping you access higher bounties later!

### For Verifiers (Experts/Community Members)
- Browse pending reports using ReportSubmissionContract queries.  
- Submit your verification vote through VerificationContract.  
- If the report reaches quorum approval, you get a small token reward from the bounty pool.

### For Controllers (Those Taking Action)
- Find verified reports in high-bounty areas via queries on ReportSubmissionContract and BountyPoolContract.  
- Perform the control (e.g., remove the species) and submit proof to ControlActionContract.  
- Once verified, PayoutAutomationContract automatically sends your bounty—boom, get paid for saving the ecosystem!

### For Donors/Funders (Governments/NGOs)
- Deposit funds into BountyPoolContract, specifying species, regions, or global pools.  
- Propose changes via GovernanceContract to direct efforts where they're needed most.

### For Researchers/Auditors
- Query any contract for immutable data: Get species details, report histories, or payout logs.  
- Use the audit trails from all contracts to analyze global trends and effectiveness.

This setup ensures decentralized coordination without central authorities, reducing bureaucracy while incentivizing boots-on-the-ground action. Deploy on Stacks for low-cost, Bitcoin-secured transactions. Let's eradicate invasives, one block at a time! 🚀