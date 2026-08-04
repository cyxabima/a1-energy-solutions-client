import { useState } from "react"
import { toast } from "sonner"
import { createPayment } from "@/services/payment"
import type { PaymentMethod } from "@/services/payment"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatMoney } from "@/lib/format"

const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "CARD", "TRANSFER", "CHEQUE"]

interface PaymentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoiceId: string
  invoiceNumber: string
  balance: number
  onCreated: () => void
}

function PaymentFormInner({
  invoiceId,
  invoiceNumber,
  balance,
  onClose,
}: {
  invoiceId: string
  invoiceNumber: string
  balance: number
  onClose: () => void
}) {
  const [amount, setAmount] = useState(String(balance))
  const [method, setMethod] = useState<PaymentMethod>("CASH")
  const [reference, setReference] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const parsedAmount = parseFloat(amount)
  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount <= balance

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validAmount) return
    setIsSubmitting(true)
    try {
      await createPayment(invoiceId, {
        amount: parsedAmount,
        method,
        ...(reference.trim() && { reference: reference.trim() }),
      })
      toast.success("Payment recorded")
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to record payment")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Record Payment</DialogTitle>
        <DialogDescription>
          Invoice {invoiceNumber} — outstanding balance {formatMoney(balance)}.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="payment-amount">Amount *</Label>
          <Input
            id="payment-amount"
            type="number"
            min={0}
            max={balance}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="payment-method">Method *</Label>
          <select
            id="payment-method"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="payment-reference">Reference</Label>
          <Input
            id="payment-reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. cheque no, transaction id"
          />
        </div>
      </div>
      <DialogFooter>
        <Button
          type="submit"
          disabled={!validAmount || isSubmitting}
        >
          {isSubmitting ? "Recording..." : "Record Payment"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function PaymentForm({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  balance,
  onCreated,
}: PaymentFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        {open && (
          <PaymentFormInner
            key={`${invoiceId}-${balance}`}
            invoiceId={invoiceId}
            invoiceNumber={invoiceNumber}
            balance={balance}
            onClose={() => {
              onOpenChange(false)
              onCreated()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
