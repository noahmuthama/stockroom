
export default function ReceiptCard({ receipt }) {
  const date = receipt.createdAt?.toDate
    ? receipt.createdAt.toDate().toLocaleString()
    : "Date unavailable";

  const status = receipt.status || "Submitted";

  return (
    <article className="rounded-xl border border-[#e5ddd2] bg-white p-4 shadow-sm dark:border-[#494137] dark:bg-[#29251f]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-[#332820] dark:text-[#f3e9dc]">
          Delivery Receipt
        </h3>

        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
          {status}
        </span>
      </div>

      <p className="mt-2 text-sm text-[#655e55] dark:text-[#c4b9aa]">
        Supplier: {receipt.supplierName || "Unknown supplier"}
      </p>

      <p className="text-sm text-[#655e55] dark:text-[#c4b9aa]">
        Submitted: {date}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-gray-500">Items</p>
          <p className="font-semibold text-[#332820] dark:text-white">
            {receipt.items?.length || 0}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Final payable</p>
          <p className="font-semibold text-[#332820] dark:text-white">
            KSh {Number(receipt.totalPayable || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {receipt.managerNote && (
        <p className="mt-3 rounded-lg bg-[#FAF7F1] p-3 text-sm dark:bg-[#211F1B] dark:text-[#E9E1D5]">
          Manager's note: {receipt.managerNote}
        </p>
      )}
    </article>
  );
}
