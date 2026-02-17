;; title: MaxiIdentity
;; version:
;; summary:
;; description:

;; Constants
(define-constant ADMIN-ACCOUNT tx-sender)

;;
;; Errors
(define-constant ERR-UNAUTHORIZED (err u100))
(define-constant ERR-NAME-UNAVAILABLE (err u101))
(define-constant ERR-NAME-NOT-FOUND (err u102))
(define-constant ERR-INVALID-NAME (err u103))
(define-constant ERR-TRANSACTION-FAILED (err u104))
(define-constant ERR-PAYMENT-REQUIRED (err u105))

;; token definitions

;; DATA Maps :::
;;;;;;;;;;;;;;;; 
;;;;;;;;;;;;;;;; 
(define-map name-registry
  { name: (string-ascii 255) }
  {
    holder: principal,
    validity: uint,
    listing-amount: uint,
  }
)