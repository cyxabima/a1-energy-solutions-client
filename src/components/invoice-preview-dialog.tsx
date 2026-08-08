import type { InvoiceDetail } from "@/services/invoice"
import type { BusinessSettings } from "@/services/settings"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { InvoicePrint } from "@/components/invoice-print"
import type { PrintPaper } from "@/components/invoice-print"

interface InvoicePreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: InvoiceDetail | null
  settings: BusinessSettings | null
  paper: PrintPaper
  onPaperChange: (paper: PrintPaper) => void
}

export function InvoicePreviewDialog({
  open,
  onOpenChange,
  data,
  settings,
  paper,
  onPaperChange,
}: InvoicePreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Print preview</DialogTitle>
        </DialogHeader>
        {data && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={paper}
                onChange={(e) => onPaperChange(e.target.value as PrintPaper)}
                aria-label="Paper size"
                className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="a4">A4</option>
                <option value="80mm">80mm</option>
              </select>
              <div className="ml-auto">
                <Button onClick={() => window.print()}>Print</Button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto rounded-lg border bg-white p-4">
              <InvoicePrint data={data} settings={settings} paper={paper} />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
