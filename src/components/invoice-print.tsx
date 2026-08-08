import { useEffect, useRef } from "react"
import JsBarcode from "jsbarcode"
import type { InvoiceDetail } from "@/services/invoice"
import type { BusinessSettings } from "@/services/settings"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"

export type PrintPaper = "a4" | "80mm"

interface InvoicePrintProps {
  data: InvoiceDetail
  settings: BusinessSettings | null
  paper: PrintPaper
}

function formatDate(value?: string): string {
  if (!value) return "\u2014"
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function InvoiceBarcode({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current
    if (!svg || !value) return
    svg.replaceChildren()
    JsBarcode(svg, value, {
      format: "CODE128",
      width: 2,
      height: 28,
      margin: 0,
      displayValue: false,
      background: "transparent",
    })
  }, [value])

  return <svg ref={ref} className="inline-block" />
}

export function InvoicePrint({ data, settings, paper }: InvoicePrintProps) {
  const invoice = data.invoice
  const customer = data.customer
  const is80 = paper === "80mm"
  const businessName = settings?.businessName?.trim() || invoice.invoiceNumber
  const contact = [settings?.phone, settings?.email].filter(Boolean).join(" \u00b7 ")

  return (
    <div
      className={cn(
        "print-sheet bg-white text-black",
        is80
          ? "print-sheet--80 w-[72mm] px-2 py-2 text-[9px] leading-snug"
          : "print-sheet--a4 w-full min-h-[265mm] px-[6mm] py-[6mm] text-xs"
      )}
    >
      <div
        className={cn(
          "print-letterhead flex items-start justify-between border-black",
          is80 ? "border-b pb-2" : "border-b-2 pb-5"
        )}
      >
          <div className="w-1/2">
            {settings?.logoUrl && (
              <img
                src={settings.logoUrl}
                alt=""
                className={cn("object-contain", is80 ? "h-10" : "h-16")}
              />
            )}
          </div>
          <div className="max-w-1/2 text-right">
            <p
              className={cn(
                "font-bold uppercase tracking-wide",
                is80 ? "text-[10px]" : "text-xl"
              )}
            >
              {businessName}
            </p>
            {settings?.address && <p>{settings.address}</p>}
            {contact && <p>{contact}</p>}
            {settings?.vatNumber && <p>VAT: {settings.vatNumber}</p>}
          </div>
        </div>

        <div className={cn("flex items-end justify-between", is80 ? "pt-2" : "pt-6")}>
          <div>
            <h2
              className={cn(
                "font-bold uppercase tracking-widest text-black",
                is80 ? "text-[10px]" : "text-2xl"
              )}
            >
              Invoice
            </h2>
            <p className="mt-0.5 text-black/70">
              <span className="font-semibold text-black">No:</span>{" "}
              {invoice.invoiceNumber}
            </p>
          </div>
          <div className="text-right">
            <p>
              <span className="font-semibold">Date:</span>{" "}
              {formatDate(invoice.createdAt)}
            </p>
            {invoice.reference && (
              <p>
                <span className="font-semibold">Reference:</span>{" "}
                {invoice.reference}
              </p>
            )}
            <p>
              <span className="font-semibold">Served by:</span>{" "}
              {data.createdBy.name}
            </p>
          </div>
        </div>

        <div className={cn("border-black", is80 ? "mt-1 border-b pt-1" : "mt-4 border-b pb-3")}>
          <p className="font-semibold">Customer</p>
          <p>{customer?.name ?? "Walk-in"}</p>
          {customer?.phone && <p>{customer.phone}</p>}
          {customer?.address && <p>{customer.address}</p>}
        </div>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-black text-left">
              <th className={cn("py-1 pr-1 font-semibold", is80 ? "" : "w-8")}>#</th>
              <th className="py-1 pr-1 font-semibold">Item</th>
              {!is80 && <th className="py-1 pr-1 font-semibold">Barcode</th>}
              <th className="py-1 pr-1 text-center font-semibold">Qty</th>
              <th className="py-1 pr-1 text-right font-semibold">
                {is80 ? "Price" : "Unit Price"}
              </th>
              {!is80 && <th className="py-1 pr-1 text-right font-semibold">Disc.</th>}
              <th className="py-1 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => (
              <tr key={`${item.product._id}-${index}`} className="border-b border-black/30">
                <td className="py-1 pr-1">{index + 1}</td>
                <td className="py-1 pr-1">{item.product.name}</td>
                {!is80 && (
                  <td className="py-1 pr-1 font-mono text-black/70">
                    {item.product.barcode}
                  </td>
                )}
                <td className="py-1 pr-1 text-center font-mono">{item.quantity}</td>
                <td className="py-1 pr-1 text-right font-mono">
                  {formatMoney(item.unitPrice)}
                </td>
                {!is80 && (
                  <td className="py-1 pr-1 text-right font-mono text-black/70">
                    {item.discount > 0 ? `-${formatMoney(item.discount)}` : "-"}
                  </td>
                )}
                <td className="py-1 text-right font-mono">{formatMoney(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={cn("print-totals ml-auto", is80 ? "mt-1 w-full" : "mt-4 w-64")}>
          <div className="flex items-center justify-between border-b border-black/30 py-1">
            <span>Subtotal</span>
            <span className="font-mono">{formatMoney(invoice.subtotal)}</span>
          </div>
          <div className="flex items-center justify-between border-b border-black/30 py-1">
            <span>Discount</span>
            <span className="font-mono">
              {invoice.discount > 0 ? `-${formatMoney(invoice.discount)}` : formatMoney(0)}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-black/30 py-1">
            <span>Tax ({invoice.taxRate}%)</span>
            <span className="font-mono">{formatMoney(invoice.tax)}</span>
          </div>
          <div className="flex items-center justify-between border-b-2 border-black py-1 font-bold">
            <span>Total</span>
            <span className="font-mono">{formatMoney(invoice.total)}</span>
          </div>
          <div className="flex items-center justify-between border-b border-black/30 py-1">
            <span>Paid</span>
            <span className="font-mono">-{formatMoney(invoice.paidAmount)}</span>
          </div>
          <div className="flex items-center justify-between py-1 font-semibold">
            <span>Balance</span>
            <span className="font-mono">{formatMoney(invoice.balance)}</span>
          </div>
        </div>

        {is80 && (
          <div className="mt-2 flex flex-col items-center border-t border-black/30 pt-2">
            <InvoiceBarcode value={invoice.invoiceNumber} />
            <p className="mt-0.5 font-mono">{invoice.invoiceNumber}</p>
          </div>
        )}

        {settings?.footerNote && (
          <p
            className={cn(
              "border-t border-black/30 text-center text-black/70",
              is80 ? "mt-2 pt-1" : "mt-8 pt-3"
            )}
          >
            {settings.footerNote}
          </p>
        )}
    </div>
  )
}
