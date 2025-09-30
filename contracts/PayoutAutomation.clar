(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-BOUNTY-ID u101)
(define-constant ERR-INVALID-ACTION-ID u102)
(define-constant ERR-INVALID-VERIFICATION u103)
(define-constant ERR-INSUFFICIENT-FUNDS u104)
(define-constant ERR-PAYOUT-ALREADY-CLAIMED u105)
(define-constant ERR-INVALID-CLAIMANT u106)
(define-constant ERR-INVALID-TIMESTAMP u107)
(define-constant ERR-BOUNTY-EXPIRED u108)
(define-constant ERR-INVALID-AMOUNT u109)
(define-constant ERR-NO-POOL-CONTRACT u110)
(define-constant ERR-NO-VERIFICATION-CONTRACT u111)
(define-constant ERR-NO-ACTION-CONTRACT u112)
(define-constant ERR-TRANSFER-FAILED u113)
(define-constant ERR-INVALID-STATUS u114)
(define-constant ERR-MAX-PAYOUTS-EXCEEDED u115)
(define-constant ERR-INVALID-REWARD-RATE u116)
(define-constant ERR-INVALID-GRACE-PERIOD u117)
(define-constant ERR-INVALID-LOCATION-HASH u118)
(define-constant ERR-INVALID-PROOF-HASH u119)
(define-constant ERR-INVALID-SPECIES-ID u120)

(define-data-var next-payout-id uint u0)
(define-data-var max-payouts uint u10000)
(define-data-var admin-principal principal tx-sender)
(define-data-var bounty-pool-contract (optional principal) none)
(define-data-var verification-contract (optional principal) none)
(define-data-var control-action-contract (optional principal) none)
(define-data-var reward-rate uint u10)
(define-data-var grace-period uint u144)
(define-data-var paused bool false)

(define-map payouts
  uint
  {
    bounty-id: uint,
    action-id: uint,
    claimant: principal,
    amount: uint,
    timestamp: uint,
    status: bool,
    location-hash: (buff 32),
    proof-hash: (buff 32),
    species-id: uint,
    reward-bonus: uint
  }
)

(define-map payouts-by-bounty
  uint
  uint)

(define-map payout-updates
  uint
  {
    update-amount: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-payout (id uint))
  (map-get? payouts id)
)

(define-read-only (get-payout-update (id uint))
  (map-get? payout-updates id)
)

(define-read-only (get-payout-by-bounty (bounty-id uint))
  (map-get? payouts-by-bounty bounty-id)
)

(define-private (validate-bounty-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-BOUNTY-ID))
)

(define-private (validate-action-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-ACTION-ID))
)

(define-private (validate-amount (amount uint))
  (if (> amount u0)
      (ok true)
      (err ERR-INVALID-AMOUNT))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
      (ok true)
      (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-status (status bool))
  (if status
      (ok true)
      (err ERR-INVALID-STATUS))
)

(define-private (validate-location-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-LOCATION-HASH))
)

(define-private (validate-proof-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-PROOF-HASH))
)

(define-private (validate-species-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-SPECIES-ID))
)

(define-private (validate-reward-rate (rate uint))
  (if (and (> rate u0) (<= rate u50))
      (ok true)
      (err ERR-INVALID-REWARD-RATE))
)

(define-private (validate-grace-period (period uint))
  (if (and (> period u0) (<= period u1000))
      (ok true)
      (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (is-admin (caller principal))
  (is-eq caller (var-get admin-principal))
)

(define-public (set-bounty-pool-contract (contract principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (var-set bounty-pool-contract (some contract))
    (ok true)
  )
)

(define-public (set-verification-contract (contract principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (var-set verification-contract (some contract))
    (ok true)
  )
)

(define-public (set-control-action-contract (contract principal))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (var-set control-action-contract (some contract))
    (ok true)
  )
)

(define-public (set-reward-rate (rate uint))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (try! (validate-reward-rate rate))
    (var-set reward-rate rate)
    (ok true)
  )
)

(define-public (set-grace-period (period uint))
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (try! (validate-grace-period period))
    (var-set grace-period period)
    (ok true)
  )
)

(define-public (toggle-pause)
  (begin
    (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
    (var-set paused (not (var-get paused)))
    (ok (var-get paused))
  )
)

(define-public (claim-payout
  (bounty-id uint)
  (action-id uint)
  (location-hash (buff 32))
  (proof-hash (buff 32))
  (species-id uint)
  (reward-bonus uint)
)
  (let (
        (next-id (var-get next-payout-id))
        (pool (unwrap! (var-get bounty-pool-contract) (err ERR-NO-POOL-CONTRACT)))
        (verif (unwrap! (var-get verification-contract) (err ERR-NO-VERIFICATION-CONTRACT)))
        (action (unwrap! (var-get control-action-contract) (err ERR-NO-ACTION-CONTRACT)))
        (verified (contract-call? verif get-verification action-id))
        (action-details (contract-call? action get-action action-id))
        (bounty-amount (contract-call? pool get-bounty-amount bounty-id))
        (claim-amount (+ bounty-amount (* bounty-amount reward-bonus (var-get reward-rate)) u10000))
      )
    (asserts! (not (var-get paused)) (err ERR-INVALID-STATUS))
    (asserts! (< next-id (var-get max-payouts)) (err ERR-MAX-PAYOUTS-EXCEEDED))
    (try! (validate-bounty-id bounty-id))
    (try! (validate-action-id action-id))
    (try! (validate-location-hash location-hash))
    (try! (validate-proof-hash proof-hash))
    (try! (validate-species-id species-id))
    (asserts! (unwrap! verified (err ERR-INVALID-VERIFICATION)) (err ERR-INVALID-VERIFICATION))
    (asserts! (is-eq (unwrap! (get claimant action-details) (err ERR-INVALID-CLAIMANT)) tx-sender) (err ERR-INVALID-CLAIMANT))
    (asserts! (>= (+ (unwrap! (get timestamp action-details) (err ERR-INVALID-TIMESTAMP)) (var-get grace-period)) block-height) (err ERR-BOUNTY-EXPIRED))
    (try! (as-contract (contract-call? pool transfer claim-amount tx-sender pool)))
    (map-set payouts next-id
      {
        bounty-id: bounty-id,
        action-id: action-id,
        claimant: tx-sender,
        amount: claim-amount,
        timestamp: block-height,
        status: true,
        location-hash: location-hash,
        proof-hash: proof-hash,
        species-id: species-id,
        reward-bonus: reward-bonus
      }
    )
    (map-set payouts-by-bounty bounty-id next-id)
    (var-set next-payout-id (+ next-id u1))
    (print { event: "payout-claimed", id: next-id })
    (ok next-id)
  )
)

(define-public (update-payout-amount (payout-id uint) (new-amount uint))
  (let ((payout (map-get? payouts payout-id)))
    (match payout
      p
        (begin
          (asserts! (is-admin tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-amount new-amount))
          (map-set payouts payout-id
            (merge p { amount: new-amount, timestamp: block-height })
          )
          (map-set payout-updates payout-id
            {
              update-amount: new-amount,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "payout-updated", id: payout-id })
          (ok true)
        )
      (err ERR-PAYOUT-ALREADY-CLAIMED)
    )
  )
)

(define-public (get-payout-count)
  (ok (var-get next-payout-id))
)

(define-public (is-payout-claimed (bounty-id uint))
  (ok (is-some (map-get? payouts-by-bounty bounty-id)))
)