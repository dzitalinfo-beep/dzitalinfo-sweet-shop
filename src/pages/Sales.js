import React, { useState, useEffect, useMemo } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import {
  useTable,
  useGlobalFilter,
  useSortBy,
  usePagination,
} from "react-table";
import { useAuth } from "../context/AuthContext";
import {
  FaTable,
  FaSearch,
  FaPrint,
  FaCalendarAlt,
  FaShareAlt,
  FaFileExcel,
  FaFileCsv,
  FaFilePdf,
  FaTimesCircle,
} from "react-icons/fa";

import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function Sales() {
  const [sales, setSales] = useState([]);
  const [searchText, setSearchText] = useState("");
  const { loginType: rawLoginType, branch } = useAuth();
  const loginType = Number(rawLoginType || 0);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [companyName, setCompanyName] = useState("My Restaurant");
  const [data, setData] = useState([]);

  // modal states
  const [showModal, setShowModal] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelMessage, setCancelMessage] = useState("");
  const [cancelRemark, setCancelRemark] = useState("");
  const [modalType, setModalType] = useState("");



  const [branchDetails, setBranchDetails] = useState(null);

const openCancelModal = (transaction_number) => {
  setSelectedTxn(transaction_number);
  setCancelMessage("");
  setCancelRemark("");
  setModalType("cancel");
  setShowModal(true);
};

  const [selectedBills, setSelectedBills] = useState([]);
  const [bulkRemark, setBulkRemark] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);

  const toggleBillSelection = (txn) => {
    const id = String(txn);
    setSelectedBills((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleSelectAllCash = () => {
    if (cashBillIds.length === 0) return;
    const allSelected = cashBillIds.every((id) => selectedBills.includes(id));
    setSelectedBills(allSelected ? [] : cashBillIds);
  };

  const approveCancel = async (txn) => {
  try {
    await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=set_cancel_bill&transaction_number=${txn}`
    );
    fetchSales(fromDate, toDate);
  } catch (err) {
    console.error("Approve error:", err);
  }
};

const rejectCancel = async (txn) => {
  try {
    await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=reject_cancel_bill&transaction_number=${txn}`
    );
    fetchSales(fromDate, toDate);
  } catch (err) {
    console.error("Reject error:", err);
  }
};


// ── Reprint a finalized bill ─────────────────────────────────────────────
const handleReprint = async (txn) => {
  try {
    const res = await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get_bill_details_by_transaction_number&transaction_number=${txn}`
    );
    const result = await res.json();
    if (result.status !== "success" || !result.data1?.[0]) {
      alert("Bill not found");
      return;
    }

    const header = result.data1[0];
    const items  = result.data2 || [];

    const totalWidth = 42;
    const line    = "-".repeat(totalWidth) + "\n";
    const dblLine = "=".repeat(totalWidth) + "\n";

    const formatRow = (left, right) => {
      const sp = totalWidth - left.length - right.length;
      return left + " ".repeat(Math.max(1, sp)) + right + "\n";
    };
    const centerText = (text) => {
      if (!text) return "";
      const t = String(text).substring(0, totalWidth);
      const s = Math.floor((totalWidth - t.length) / 2);
      return " ".repeat(Math.max(0, s)) + t + "\n";
    };

    let receipt = "";
    receipt += dblLine;
    receipt += centerText(branchDetails?.name || companyName || "SHOP");
    if (branchDetails?.address)       receipt += centerText(branchDetails.address);
    if (branchDetails?.mobile)        receipt += centerText("Ph: " + branchDetails.mobile);
    if (branchDetails?.gstin_number)  receipt += centerText("GSTIN: " + branchDetails.gstin_number);
    receipt += dblLine;
    receipt += centerText("*** REPRINT INVOICE ***");
    receipt += line;
    receipt += `Table   : ${header.table_name || ""}\n`;
    receipt += `Date    : ${header.invoice_date || ""}\n`;
    receipt += `Time    : ${header.invoice_time || ""}\n`;
    receipt += `Ref No  : ${header.transaction_number}\n`;
    if (header.customer_name)   receipt += `Customer: ${header.customer_name}\n`;
    if (header.customer_mobile) receipt += `Mobile  : ${header.customer_mobile}\n`;
    receipt += line;

    receipt +=
      "Item".padEnd(14) +
      "Price".padStart(8) +
      "Qty".padStart(6) +
      "Amt".padStart(10) + "\n";
    receipt += line;

    items.forEach((i) => {
      const qty   = Number(i.item_qty || 0);
      const price = Number(i.item_price || 0);
      const total = Number(i.subtotal || qty * price);
      receipt +=
        (i.item_name || "").substring(0, 14).padEnd(14) +
        price.toFixed(2).padStart(8) +
        qty.toString().padStart(6) +
        total.toFixed(2).padStart(10) + "\n";
    });

    receipt += line;
    receipt += formatRow("Subtotal:", "Rs." + Number(header.subtotal || 0).toFixed(2));
    if (Number(header.invoice_disc_amt) > 0)
      receipt += formatRow("Discount:",     "-Rs." + Number(header.invoice_disc_amt).toFixed(2));
    if (Number(header.coupon_discount) > 0)
      receipt += formatRow("Coupon:",       "-Rs." + Number(header.coupon_discount).toFixed(2));
    if (Number(header.invoice_additional_charges) > 0)
      receipt += formatRow("Add. Charge:",  "+Rs." + Number(header.invoice_additional_charges).toFixed(2));

    // ── Tax Bifurcation (from stored header values) ──
    const taxableAmt = Number(header.invoice_taxable  || 0);
    const totalTax   = Number(header.invoice_tax_amt  || 0);
    const cgstAmt    = Number(header.invoice_cgst_amt || 0);
    const sgstAmt    = Number(header.invoice_sgst_amt || 0);
    if (totalTax > 0) {
      receipt += line;
      receipt += centerText("-- Tax Bifurcation --");
      receipt += formatRow("Taxable Amt:", "Rs." + taxableAmt.toFixed(2));
      receipt += formatRow("CGST:",        "Rs." + cgstAmt.toFixed(2));
      receipt += formatRow("SGST:",        "Rs." + sgstAmt.toFixed(2));
      receipt += formatRow("Total Tax:",   "Rs." + totalTax.toFixed(2));
    }

    receipt += line;
    receipt += formatRow("Round Off:",      "Rs." + Number(header.adjust_amount || 0).toFixed(2));
    receipt += dblLine;
    receipt += formatRow("GRAND TOTAL:",    "Rs." + Number(header.invoice_value || 0).toFixed(2));
    receipt += dblLine;


    receipt += `Payment: ${header.payment_mode || ""}\n`;
    if (Number(header.cash) > 0)
      receipt += `Cash   : Rs.${Number(header.cash).toFixed(2)}\n`;
    if (Number(header.online_cash) > 0)
      receipt += `${header.online_mode || "Online"} : Rs.${Number(header.online_cash).toFixed(2)}\n`;
    receipt += line;
    receipt += centerText("** Thank you! Visit Again **");
    receipt += "\n\n\n\n";

    const w = window.open("", "", "width=400,height=600");
    w.document.write(`
      <html>
        <head>
          <title>Reprint Invoice</title>
          <style>
            body{font-family:monospace;width:80mm;margin:0;padding:10px;font-size:12px;}
            pre{white-space:pre-wrap;word-wrap:break-word;}
            @media print{body{width:80mm;}}
          </style>
        </head>
        <body><pre>${receipt}</pre></body>
      </html>
    `);
    w.document.close();
    setTimeout(() => {
      w.focus();
      w.print();
      w.close();
    }, 400);
  } catch (err) {
    console.error("Reprint error:", err);
    alert("Failed to reprint bill");
  }
};


  /* ---------- BULK CANCEL API ---------- */
  const handleBulkCancel = async () => {
    if (!bulkRemark.trim()) {
      alert("Remark required");
      return;
    }
    setBulkLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=set_cancel_multiple_bills`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transaction_numbers: selectedBills,
            remark: bulkRemark,
          }),
        }
      );
      const text = await res.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        result = { status: text.toLowerCase().includes("ok") ? "ok" : "error" };
      }
      if (result.status === "ok") {
        alert("Bills cancelled successfully");
        setSelectedBills([]);
        setBulkRemark("");
        fetchSales(fromDate, toDate);
      } else {
        alert(result.message || "Cancel failed");
      }
    } catch (err) {
      console.error("Server error:", err);
      alert("Server error");
    }
    setBulkLoading(false);
  };

  // Fetch Branch Details
  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=branches&condition=get_branch_det&branch=${branch}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setBranchDetails(data[0]);
        }
      })
      .catch((err) => console.error("Error fetching branch details:", err));
  }, [branch]);

  const gstEnabled = branchDetails?.gst_bill === "Yes";

  /* ============ SEND OTP ============ */
 const requestCancel = async () => {
  if (!cancelRemark.trim()) {
    alert("Remark is required");
    return;
  }

  try {
    const res = await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=request_cancel_bill&transaction_number=${selectedTxn}&remark=${encodeURIComponent(cancelRemark)}`
    );

    const result = await res.json();

    if (result.status === "pending" || result.status === "ok") {
      alert("Cancel request sent to admin");
      fetchSales(fromDate, toDate);
      setShowModal(false);
    } else {
      alert("Failed to request cancel");
    }
  } catch (err) {
    console.error(err);
    alert("Server error");
  }
};

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const response = await fetch(
          `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=company&transac=get`
        );
        const result = await response.json();
        if (result.status === "ok" && result.data.length > 0) {
          setCompanyName(result.data[0].company_name);
        }
      } catch (err) {
        console.error("Error fetching company:", err);
      }
    };
    fetchCompany();
  }, []);

  const formatDateYMD = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const formatDateDMY = (date) => {
    const d = new Date(date);
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
  };

  const fetchSales = async (from = fromDate, to = toDate) => {
    if (!from || !to) return;
    setLoading(true);
    try {
      const url = `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get_billing_details_by_dates_all&from_date=${from}&to_date=${to}&condition=branch&branch=${branch}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!Array.isArray(data)) {
        console.error("Invalid data received from API", data);
        setSales([]);
        setLoading(false);
        return;
      }

      const formattedData = data.map((item, index) => ({
        sno: index + 1,
        invoice_date: item.invoice_date ? formatDateDMY(item.invoice_date) : "",
        invoice_time: item.invoice_time || "",
        transaction_number: item.transaction_number || "",
        name: item.customer_name || "",
        mobile: item.customer_mobile || "",
        cash: parseFloat(item.cash) || 0,
online_mode: item.online_mode || "",
online_cash: parseFloat(item.online_cash) || 0,
        table: item.table_name || "",
        updated_by_name: item.updated_by_name || "",
        taxable: parseFloat(item.invoice_taxable) || 0,
        tax: parseFloat(item.invoice_tax_amt) || 0,
        subtotal: parseFloat(item.subtotal) || 0,
        discount: parseFloat(item.invoice_disc_amt) || 0,
        voucher: parseFloat(item.coupon_discount) || 0,
        additional: parseFloat(item.invoice_additional_charges) || 0,
        roundoff: parseFloat(item.adjust_amount) || 0,
        invoice: parseFloat(item.invoice_value) || 0,
        payment_mode: item.payment_mode || "",
        cancel_status: Number(item.cancel_status) || 0,
        remark: item.remark || "",
        is_parcel: item.is_parcel || 0,
      }));

      setSales(formattedData);
      setData(formattedData);
    } catch (error) {
      console.error("Error fetching sales data:", error);
      setSales([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    const today = formatDateYMD(new Date());
    setFromDate(today);
    setToDate(today);
    fetchSales(today, today);
  }, []);

  const filteredSales = useMemo(
    () =>
      sales.filter(
        (sale) =>
          sale.name.toLowerCase().includes(searchText.toLowerCase()) ||
          sale.mobile.includes(searchText) ||
          sale.table.toLowerCase().includes(searchText.toLowerCase())
      ),
    [sales, searchText]
  );


  const cancelledCount = useMemo(() => {
  return filteredSales.filter((item) => item.cancel_status === 1).length;
}, [filteredSales]);

  // ── Selectable bills — any non-cancelled bill (Cash + Online + Split) ──
  const cashBillIds = useMemo(() => {
    return filteredSales
      .filter((r) => r.cancel_status !== 1)
      .map((r) => String(r.transaction_number));
  }, [filteredSales]);



  const totals = useMemo(() => {
    return filteredSales.reduce(
      (acc, curr) => {
        const target = curr.cancel_status === 1 ? acc.cancel : acc.active;
        target.subtotal += curr.subtotal;
        target.discount += curr.discount;
        target.voucher += curr.voucher;
        target.additional += curr.additional;
        target.roundoff += curr.roundoff;
        target.invoice += curr.invoice;
        target.taxable += curr.taxable;
        target.tax += curr.tax;
        return acc;
      },
      {
        active: { subtotal: 0, discount: 0, voucher: 0, additional: 0, roundoff: 0, invoice: 0, taxable: 0, tax: 0 },
        cancel: { subtotal: 0, discount: 0, voucher: 0, additional: 0, roundoff: 0, invoice: 0, taxable: 0, tax: 0 },
      }
    );
  }, [filteredSales]);

const paymentModeTotals = useMemo(() => {
  return filteredSales.reduce((acc, c) => {
    if (c.cancel_status === 1) return acc;

    // CASH TOTAL
    const cashAmount = Number(c.cash || 0);

    if (cashAmount > 0) {
      if (!acc["CASH"]) {
        acc["CASH"] = 0;
      }

      acc["CASH"] += cashAmount;
    }

    // ONLINE TOTAL
    const onlineMode = (c.online_mode || "").toUpperCase();
    const onlineAmount = Number(c.online_cash || 0);

    if (onlineMode && onlineAmount > 0) {
      if (!acc[onlineMode]) {
        acc[onlineMode] = 0;
      }

      acc[onlineMode] += onlineAmount;
    }

    return acc;
  }, {});
}, [filteredSales]);


// ── Total cash + online actually received (matches PaymentMode card) ────────
const totalPaymentReceived = useMemo(() => {
  return Object.values(paymentModeTotals).reduce(
    (s, v) => s + Number(v || 0),
    0
  );
}, [paymentModeTotals]);



  const columns = useMemo(() => {
    const baseColumns = [
      {
        id: "select",
        Header: () => (
          <input
            type="checkbox"
            onChange={toggleSelectAllCash}
            checked={
              cashBillIds.length > 0 &&
              cashBillIds.every((id) => selectedBills.includes(id))
            }
            className="w-5 h-5 accent-yellow-400 bg-gray-900 border border-gray-400 rounded cursor-pointer"
          />
        ),
         Cell: ({ row }) => {
          const r = row.original;
          const show = r.cancel_status !== 1; // show checkbox for all non-cancelled bills
          return show ? (
            <input
              type="checkbox"
              checked={selectedBills.includes(String(r.transaction_number))}
              onChange={() => toggleBillSelection(r.transaction_number)}
              className="w-5 h-5 accent-yellow-400 bg-gray-900 border border-gray-400 rounded cursor-pointer"
            />
          ) : null;
        },

      },
      { Header: "S.No", accessor: "sno" },
      {
        Header: "Date & Time",
        accessor: "invoice_date",
        Cell: ({ row }) => (
          <div>
            <div>{row.original.invoice_date}</div>
            <div className="text-xs text-gray-300">{row.original.invoice_time}</div>
          </div>
        ),
      },
      {
        Header: "Customer",
        accessor: "name",
        Cell: ({ row }) => (
          <div>
            <div>{row.original.name}</div>
            <div className="text-xs text-gray-300">{row.original.transaction_number}</div>
          </div>
        ),
      },
      { Header: "Mobile", accessor: "mobile" },
      {
        Header: "Table",
        accessor: "table",
        Cell: ({ row }) => (
          <div>
            <div>{row.original.table}</div>
            <div className="text-xs text-gray-300">By: {row.original.updated_by_name}</div>
          </div>
        ),
      },
    ];

    if (gstEnabled) {
      baseColumns.push(
        { Header: "Taxable Value", accessor: "taxable" },
        { Header: "Tax Amount", accessor: "tax" }
      );
    }

    baseColumns.push(
      { Header: "Subtotal", accessor: "subtotal" },
      { Header: "Discount", accessor: "discount" },
      { Header: "Voucher", accessor: "voucher" },
      { Header: "Additional Charges", accessor: "additional" },
      { Header: "Roundoff", accessor: "roundoff" },
      { Header: "Invoice Value", accessor: "invoice" },
      { Header: "Payment Mode", accessor: "payment_mode" },
      {
        Header: "Parcel",
        accessor: "is_parcel",
        Cell: ({ row }) => (
          <span
            className={`font-semibold ${
              row.original.is_parcel === 1 || row.original.is_parcel === "1"
                ? "bg-orange-600 px-2 py-1 rounded text-white"
                : ""
            }`}
          >
            {row.original.is_parcel === 1 || row.original.is_parcel === "1" ? "Parcel" : "—"}
          </span>
        ),
      },

      {
  Header: "Status",
  Cell: ({ row }) => {
    const status = Number(row.original.cancel_status);

    if (status === 1) return "Cancelled ❌";
    if (status === 2) return "Pending ⏳";
    return "Active ✅";
  },
},

      {
        Header: "Remark",
        accessor: "remark",
        Cell: ({ row }) =>
          row.original.cancel_status === 1
            ? `Bill Cancelled - ${row.original.remark}`
            : "",
      },
      {
        Header: "Actions",
        Cell: ({ row }) => (
          <div className="flex gap-1 flex-wrap text-sm">
            <button
              onClick={() => handleReprint(row.original.transaction_number)}
              className="bg-gray-800 text-white px-2 py-1 rounded flex items-center gap-1 text-sm"
            >
              <FaPrint /> Print
            </button>


            <button
              onClick={() => {
                const shareUrl = `${window.location.origin}/student-spot/bill-print/${row.original.transaction_number}`;
                if (row.original.mobile) {
                  const waUrl = `https://wa.me/${row.original.mobile}?text=Here%20is%20your%20bill:%20${encodeURIComponent(shareUrl)}`;
                  window.open(waUrl, "_blank");
                } else {
                  navigator.clipboard.writeText(shareUrl);
                  alert("Bill link copied to clipboard!");
                }
              }}
              className="bg-blue-600 text-white px-2 py-1 rounded flex items-center gap-1 text-sm"
            >
              <FaShareAlt /> Share
            </button>
{/* Cashier / Admin Cancel Request */}
{/* Cashier / Admin Cancel Request — works for Cash, Online & Split */}
{(loginType === 1 || loginType === 2 || loginType === 3) &&
  row.original.cancel_status === 0 && (
    <button
      onClick={() => openCancelModal(row.original.transaction_number)}
      className="bg-red-600 text-white px-2 py-1 rounded"
    >
      Cancel
    </button>
)}



{/* Admin Accept / Reject */}
{loginType === 2 && row.original.cancel_status === 2 && (
  <>
    <button
      onClick={() => approveCancel(row.original.transaction_number)}
      className="bg-green-600 text-white px-2 py-1 rounded"
    >
      Accept
    </button>

    <button
      onClick={() => rejectCancel(row.original.transaction_number)}
      className="bg-yellow-600 text-white px-2 py-1 rounded"
    >
      Reject
    </button>
  </>
)}

          </div>
        ),
      }
    );

    return baseColumns;
  }, [gstEnabled, loginType, selectedBills, cashBillIds]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    page,
    prepareRow,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,
    state: { pageIndex },
    setGlobalFilter,
  } = useTable(
    {
      columns,
      data: filteredSales,
      initialState: { pageIndex: 0, pageSize: 5 },
    },
    useGlobalFilter,
    useSortBy,
    usePagination
  );

  useEffect(() => {
    setGlobalFilter(searchText || undefined);
  }, [searchText, setGlobalFilter]);

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredSales);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, "Sales_Report.xlsx");
  };

  const exportCSV = () => {
    const ws = XLSX.utils.json_to_sheet(filteredSales);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "Sales_Report.csv");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Sales Table", 20, 10);
    autoTable(doc, {
      head: [columns.filter((c) => c.accessor).map((c) => c.Header)],
      body: data.map((row) =>
        columns.filter((c) => c.accessor).map((c) => row[c.accessor])
      ),
      startY: 20,
    });
    doc.save("Sales_Report.pdf");
  };

  return (
    <Layout>
      <div className="p-4 bg-gradient-to-b from-blue-900 to-black min-h-screen text-white text-sm">
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-4 rounded shadow-lg text-black">
              Fetching data...
            </div>
          </div>
        )}

        <h2 className="text-xl font-bold mb-3 flex items-center">
          <FaTable className="mr-2" /> Sales Report
        </h2>

        {/* Filters */}
        <div className="flex flex-wrap mb-3 items-center gap-2 text-sm">
          <div className="flex items-center gap-1">
            <FaCalendarAlt />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border rounded p-1 text-black text-sm"
            />
          </div>
          <div className="flex items-center gap-1">
            <FaCalendarAlt />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border rounded p-1 text-black text-sm"
            />
          </div>
          <button
            onClick={() => fetchSales(fromDate, toDate)}
            className="bg-green-600 text-white px-3 py-1 rounded text-sm"
          >
            Fetch Data
          </button>
          <div className="flex items-center gap-1">
            <FaSearch />
            <input
              type="text"
              placeholder="Search..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="border rounded p-1 text-black text-sm"
            />
          </div>
          <button
            onClick={exportExcel}
            className="bg-green-700 text-white px-3 py-1 rounded flex items-center gap-1"
          >
            <FaFileExcel /> Excel
          </button>
          <button
            onClick={exportCSV}
            className="bg-yellow-600 text-white px-3 py-1 rounded flex items-center gap-1"
          >
            <FaFileCsv /> CSV
          </button>
          <button
            onClick={exportPDF}
            className="bg-red-600 text-white px-3 py-1 rounded flex items-center gap-1"
          >
            <FaFilePdf /> PDF
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto text-sm">
          <table
            {...getTableProps()}
            className="min-w-full border border-gray-700 text-sm"
          >
            <thead className="bg-blue-800 text-sm">
              {headerGroups.map((headerGroup) => (
                <tr {...headerGroup.getHeaderGroupProps()}>
                  {headerGroup.headers.map((column) => (
                    <th
                      {...column.getHeaderProps(column.getSortByToggleProps())}
                      className="border px-2 py-1 text-left text-white text-sm"
                    >
                      {column.render("Header")}
                      <span>
                        {column.isSorted ? (column.isSortedDesc ? " 🔽" : " 🔼") : ""}
                      </span>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody {...getTableBodyProps()}>
              {page.map((row) => {
                prepareRow(row);
                return (
                  <tr {...row.getRowProps()} className="text-sm">
                    {row.cells.map((cell) => (
                      <td
                        {...cell.getCellProps()}
                        className={`border px-2 py-1 text-sm ${
                          Number(row.original.cancel_status) === 1
                            ? "bg-red-900 text-white font-semibold"
                            : "even:bg-blue-950 hover:bg-blue-900"
                        }`}
                      >
                        {cell.render("Cell")}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex justify-between mt-2 text-sm">
          <button
            onClick={() => previousPage()}
            disabled={!canPreviousPage}
            className="px-3 py-1 border rounded bg-blue-700 text-sm"
          >
            Previous
          </button>
          <span className="text-sm">
            Page {pageIndex + 1} of {pageOptions.length}
          </span>
          <button
            onClick={() => nextPage()}
            disabled={!canNextPage}
            className="px-3 py-1 border rounded bg-blue-700 text-sm"
          >
            Next
          </button>
        </div>
        {selectedBills.length > 0 && (
          <div className="mt-4 bg-red-900 p-3 rounded">
            <h3 className="font-bold">
              Cancel Selected Bills ({selectedBills.length})
            </h3>


            <textarea
              className="w-full text-black p-2 mt-2"
              placeholder="Enter remark"
              value={bulkRemark}
              onChange={(e) => setBulkRemark(e.target.value)}
            />
            <button
              onClick={handleBulkCancel}
              disabled={bulkLoading}
              className="mt-2 bg-red-600 px-4 py-1 rounded"
            >
              {bulkLoading ? "Cancelling..." : "Cancel Bills"}
            </button>
          </div>
        )}

        {/* Totals */}
        <div className="mt-3 p-2 border rounded bg-blue-950 text-white text-sm">
          <h3 className="font-bold mb-2 text-sm">Totals:</h3>
<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-3 rounded bg-green-800">
              <h4 className="font-semibold text-green-200">Active Bills</h4>
              {gstEnabled && <p>Taxable Value: ₹{totals.active.taxable.toFixed(2)}</p>}
              {gstEnabled && <p>Tax Value: ₹{totals.active.tax.toFixed(2)}</p>}
              <p>Subtotal: ₹{totals.active.subtotal.toFixed(2)}</p>
              <p>Discount: ₹{totals.active.discount.toFixed(2)}</p>
              <p>Voucher: ₹{totals.active.voucher.toFixed(2)}</p>
              <p>Additional Charges: ₹{totals.active.additional.toFixed(2)}</p>
              <p>Roundoff: ₹{totals.active.roundoff.toFixed(2)}</p>
              <p>Invoice Value: ₹{totals.active.invoice.toFixed(2)}</p>
            </div>
            <div className="p-3 rounded bg-green-800">
              <h4 className="font-semibold text-green-200">PaymentMode</h4>
          {Object.entries(paymentModeTotals).map(([m, v]) => (
  <p key={m}>
    {m}: ₹{Number(v).toFixed(2)}
  </p>
))}

            </div>

          <div className="p-3 rounded bg-red-800">
  <h4 className="font-semibold text-red-200 flex justify-between">
    <span>Cancelled Bills</span>
    <span className="bg-red-600 px-2 py-1 rounded text-white text-xs">
      {cancelledCount} Bills
    </span>
  </h4>

  {gstEnabled && (
    <p>Taxable Value: ₹{totals.cancel.taxable.toFixed(2)}</p>
  )}

  {gstEnabled && (
    <p>Tax Value: ₹{totals.cancel.tax.toFixed(2)}</p>
  )}

  <p>Subtotal: ₹{totals.cancel.subtotal.toFixed(2)}</p>
  <p>Discount: ₹{totals.cancel.discount.toFixed(2)}</p>
  <p>Voucher: ₹{totals.cancel.voucher.toFixed(2)}</p>
  <p>Additional Charges: ₹{totals.cancel.additional.toFixed(2)}</p>
  <p>Roundoff: ₹{totals.cancel.roundoff.toFixed(2)}</p>

  <p className="font-bold text-white">
    Invoice Value: ₹{totals.cancel.invoice.toFixed(2)}
  </p>
</div>
<div className="p-3 rounded bg-yellow-700">
  <h4 className="font-semibold text-yellow-200">
    Hand Over Amount
  </h4>

  <p className="text-sm">
    Total Sales: ₹{(totalPaymentReceived + totals.cancel.invoice).toFixed(2)}
  </p>

  <p className="text-sm">
    Cancelled: ₹{totals.cancel.invoice.toFixed(2)}
  </p>

  <hr className="my-2 border-yellow-300" />

  <p className="font-bold text-white text-lg">
    Final Amount: ₹{totalPaymentReceived.toFixed(2)}
  </p>

  <p className="text-xs text-yellow-100 mt-1">
    (Amount to hand over to Admin)
  </p>
</div>




          </div>
        </div>

        {/* Cancel Modal with OTP */}
      {showModal && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white p-6 rounded shadow-lg w-96">

      <h2 className="text-lg font-bold mb-3 text-black">
        Cancel Request
      </h2>

      <p className="text-black mb-2">
        Transaction No: <b>{selectedTxn}</b>
      </p>

      {/* Remark Input */}
      <textarea
        placeholder="Enter reason for cancellation"
        value={cancelRemark}
        onChange={(e) => setCancelRemark(e.target.value)}
        className="border w-full p-2 text-black mb-3"
      />

      {/* Buttons */}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setShowModal(false)}
          className="px-3 py-1 bg-gray-400 text-white rounded"
        >
          Close
        </button>

        <button
          onClick={requestCancel}
          className="px-3 py-1 bg-red-600 text-white rounded"
        >
          Submit
        </button>
      </div>

    </div>
  </div>
)}

      </div>
    </Layout>
  );
}

export default Sales;