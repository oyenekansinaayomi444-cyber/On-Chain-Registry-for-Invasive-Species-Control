import { describe, it, expect, beforeEach } from "vitest";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_BOUNTY_ID = 101;
const ERR_INVALID_ACTION_ID = 102;
const ERR_INVALID_VERIFICATION = 103;
const ERR_INSUFFICIENT_FUNDS = 104;
const ERR_PAYOUT_ALREADY_CLAIMED = 105;
const ERR_INVALID_CLAIMANT = 106;
const ERR_INVALID_TIMESTAMP = 107;
const ERR_BOUNTY_EXPIRED = 108;
const ERR_INVALID_AMOUNT = 109;
const ERR_NO_POOL_CONTRACT = 110;
const ERR_NO_VERIFICATION_CONTRACT = 111;
const ERR_NO_ACTION_CONTRACT = 112;
const ERR_TRANSFER_FAILED = 113;
const ERR_INVALID_STATUS = 114;
const ERR_MAX_PAYOUTS_EXCEEDED = 115;
const ERR_INVALID_REWARD_RATE = 116;
const ERR_INVALID_GRACE_PERIOD = 117;
const ERR_INVALID_LOCATION_HASH = 118;
const ERR_INVALID_PROOF_HASH = 119;
const ERR_INVALID_SPECIES_ID = 120;

interface Payout {
  bountyId: number;
  actionId: number;
  claimant: string;
  amount: number;
  timestamp: number;
  status: boolean;
  locationHash: Uint8Array;
  proofHash: Uint8Array;
  speciesId: number;
  rewardBonus: number;
}

interface PayoutUpdate {
  updateAmount: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

interface Verification {
  verified: boolean;
}

interface ActionDetails {
  claimant: string;
  timestamp: number;
}

interface BountyAmount {
  amount: number;
}

class PayoutAutomationMock {
  state: {
    nextPayoutId: number;
    maxPayouts: number;
    adminPrincipal: string;
    bountyPoolContract: string | null;
    verificationContract: string | null;
    controlActionContract: string | null;
    rewardRate: number;
    gracePeriod: number;
    paused: boolean;
    payouts: Map<number, Payout>;
    payoutsByBounty: Map<number, number>;
    payoutUpdates: Map<number, PayoutUpdate>;
  } = {
    nextPayoutId: 0,
    maxPayouts: 10000,
    adminPrincipal: "ST1ADMIN",
    bountyPoolContract: null,
    verificationContract: null,
    controlActionContract: null,
    rewardRate: 10,
    gracePeriod: 144,
    paused: false,
    payouts: new Map(),
    payoutsByBounty: new Map(),
    payoutUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  transfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextPayoutId: 0,
      maxPayouts: 10000,
      adminPrincipal: "ST1ADMIN",
      bountyPoolContract: null,
      verificationContract: null,
      controlActionContract: null,
      rewardRate: 10,
      gracePeriod: 144,
      paused: false,
      payouts: new Map(),
      payoutsByBounty: new Map(),
      payoutUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.transfers = [];
  }

  isAdmin(caller: string): boolean {
    return caller === this.state.adminPrincipal;
  }

  setBountyPoolContract(contract: string): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.bountyPoolContract = contract;
    return { ok: true, value: true };
  }

  setVerificationContract(contract: string): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.verificationContract = contract;
    return { ok: true, value: true };
  }

  setControlActionContract(contract: string): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.controlActionContract = contract;
    return { ok: true, value: true };
  }

  setRewardRate(rate: number): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (rate <= 0 || rate > 50) return { ok: false, value: ERR_INVALID_REWARD_RATE };
    this.state.rewardRate = rate;
    return { ok: true, value: true };
  }

  setGracePeriod(period: number): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (period <= 0 || period > 1000) return { ok: false, value: ERR_INVALID_GRACE_PERIOD };
    this.state.gracePeriod = period;
    return { ok: true, value: true };
  }

  togglePause(): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.paused = !this.state.paused;
    return { ok: true, value: this.state.paused };
  }

  mockGetVerification(actionId: number): Result<Verification | number> {
    return { ok: true, value: { verified: true } };
  }

  mockGetAction(actionId: number): Result<ActionDetails | number> {
    return { ok: true, value: { claimant: this.caller, timestamp: this.blockHeight - 100 } };
  }

  mockGetBountyAmount(bountyId: number): Result<BountyAmount | number> {
    return { ok: true, value: { amount: 1000 } };
  }

  mockTransfer(amount: number, from: string, to: string): Result<boolean | number> {
    this.transfers.push({ amount, from, to });
    return { ok: true, value: true };
  }

  claimPayout(
    bountyId: number,
    actionId: number,
    locationHash: Uint8Array,
    proofHash: Uint8Array,
    speciesId: number,
    rewardBonus: number
  ): Result<number> {
    if (this.state.paused) return { ok: false, value: ERR_INVALID_STATUS };
    if (this.state.nextPayoutId >= this.state.maxPayouts) return { ok: false, value: ERR_MAX_PAYOUTS_EXCEEDED };
    if (bountyId <= 0) return { ok: false, value: ERR_INVALID_BOUNTY_ID };
    if (actionId <= 0) return { ok: false, value: ERR_INVALID_ACTION_ID };
    if (locationHash.length !== 32) return { ok: false, value: ERR_INVALID_LOCATION_HASH };
    if (proofHash.length !== 32) return { ok: false, value: ERR_INVALID_PROOF_HASH };
    if (speciesId <= 0) return { ok: false, value: ERR_INVALID_SPECIES_ID };
    if (!this.state.bountyPoolContract) return { ok: false, value: ERR_NO_POOL_CONTRACT };
    if (!this.state.verificationContract) return { ok: false, value: ERR_NO_VERIFICATION_CONTRACT };
    if (!this.state.controlActionContract) return { ok: false, value: ERR_NO_ACTION_CONTRACT };

    const verifiedRes = this.mockGetVerification(actionId);
    if (!verifiedRes.ok) return verifiedRes;
    const verified = verifiedRes.value as Verification;
    if (!verified.verified) return { ok: false, value: ERR_INVALID_VERIFICATION };

    const actionRes = this.mockGetAction(actionId);
    if (!actionRes.ok) return actionRes;
    const actionDetails = actionRes.value as ActionDetails;
    if (actionDetails.claimant !== this.caller) return { ok: false, value: ERR_INVALID_CLAIMANT };
    if (actionDetails.timestamp + this.state.gracePeriod < this.blockHeight) return { ok: false, value: ERR_BOUNTY_EXPIRED };

    const bountyRes = this.mockGetBountyAmount(bountyId);
    if (!bountyRes.ok) return bountyRes;
    const bountyAmount = (bountyRes.value as BountyAmount).amount;
    const claimAmount = bountyAmount + (bountyAmount * rewardBonus * this.state.rewardRate) / 10000;

    const transferRes = this.mockTransfer(claimAmount, this.state.bountyPoolContract, this.caller);
    if (!transferRes.ok) return { ok: false, value: ERR_TRANSFER_FAILED };

    const id = this.state.nextPayoutId;
    const payout: Payout = {
      bountyId,
      actionId,
      claimant: this.caller,
      amount: claimAmount,
      timestamp: this.blockHeight,
      status: true,
      locationHash,
      proofHash,
      speciesId,
      rewardBonus,
    };
    this.state.payouts.set(id, payout);
    this.state.payoutsByBounty.set(bountyId, id);
    this.state.nextPayoutId++;
    return { ok: true, value: id };
  }

  getPayout(id: number): Payout | undefined {
    return this.state.payouts.get(id);
  }

  updatePayoutAmount(payoutId: number, newAmount: number): Result<boolean> {
    if (!this.isAdmin(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newAmount <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    const payout = this.state.payouts.get(payoutId);
    if (!payout) return { ok: false, value: ERR_PAYOUT_ALREADY_CLAIMED };
    const updated: Payout = { ...payout, amount: newAmount, timestamp: this.blockHeight };
    this.state.payouts.set(payoutId, updated);
    this.state.payoutUpdates.set(payoutId, {
      updateAmount: newAmount,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getPayoutCount(): Result<number> {
    return { ok: true, value: this.state.nextPayoutId };
  }

  isPayoutClaimed(bountyId: number): Result<boolean> {
    return { ok: true, value: this.state.payoutsByBounty.has(bountyId) };
  }
}

describe("PayoutAutomationContract", () => {
  let contract: PayoutAutomationMock;

  beforeEach(() => {
    contract = new PayoutAutomationMock();
    contract.reset();
    contract.caller = "ST1ADMIN";
    contract.setBountyPoolContract("STPOOL");
    contract.setVerificationContract("STVERIF");
    contract.setControlActionContract("STACTION");
    contract.caller = "ST1TEST";
  });

  it("claims payout successfully", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const payout = contract.getPayout(0);
    expect(payout?.bountyId).toBe(1);
    expect(payout?.actionId).toBe(1);
    expect(payout?.claimant).toBe("ST1TEST");
    expect(payout?.amount).toBe(1000 + (1000 * 5 * 10) / 10000);
    expect(payout?.speciesId).toBe(1);
    expect(payout?.rewardBonus).toBe(5);
    expect(contract.transfers).toEqual([{ amount: payout?.amount ?? 0, from: "STPOOL", to: "ST1TEST" }]);
  });

  it("rejects claim when paused", () => {
    contract.caller = "ST1ADMIN";
    contract.togglePause();
    contract.caller = "ST1TEST";
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_STATUS);
  });

  it("rejects invalid bounty id", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(0, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BOUNTY_ID);
  });

  it("rejects invalid location hash", () => {
    const locationHash = new Uint8Array(31).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LOCATION_HASH);
  });

  it("updates payout amount successfully", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    contract.caller = "ST1ADMIN";
    const result = contract.updatePayoutAmount(0, 2000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const payout = contract.getPayout(0);
    expect(payout?.amount).toBe(2000);
    const update = contract.state.payoutUpdates.get(0);
    expect(update?.updateAmount).toBe(2000);
    expect(update?.updater).toBe("ST1ADMIN");
  });

  it("rejects update by non-admin", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    const result = contract.updatePayoutAmount(0, 2000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets reward rate successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setRewardRate(20);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.rewardRate).toBe(20);
  });

  it("rejects invalid reward rate", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setRewardRate(51);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_REWARD_RATE);
  });

  it("gets payout count correctly", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    contract.claimPayout(2, 2, locationHash, proofHash, 2, 10);
    const result = contract.getPayoutCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks if payout claimed correctly", () => {
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    const result = contract.isPayoutClaimed(1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.isPayoutClaimed(999);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("rejects claim without pool contract", () => {
    contract.state.bountyPoolContract = null;
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NO_POOL_CONTRACT);
  });

  it("rejects max payouts exceeded", () => {
    contract.state.maxPayouts = 0;
    const locationHash = new Uint8Array(32).fill(1);
    const proofHash = new Uint8Array(32).fill(2);
    const result = contract.claimPayout(1, 1, locationHash, proofHash, 1, 5);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_PAYOUTS_EXCEEDED);
  });
});