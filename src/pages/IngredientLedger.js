import React, { useState, useEffect, useMemo } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useTable, useSortBy, usePagination } from "react-table";
import { useAuth } from "../context/AuthContext";
import { FaTable, FaCalendarAlt, FaSearch } from "react-icons/fa";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

function formatDMY(date) {
  if (!date) return "-";
  const [y, m, d] = date.split("-");
  return `${d}-${m}-${y}`;
}

function IngredientLedger() {
  const { branch } = useAuth();
  const today = new Date().toISOString().split("T")[0];

  const [data, setData] = useState([]);
  const [itemsList, setItemsList] = useState([]);
  const [loading, setLoading] = useState(false);

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [selectedItem, setSelectedItem] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);
  const [editQty, setEditQty] = useState("");
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const filteredItems = itemsList.filter((item) =>
    item.name.toLowerCase().includes(searchText.toLowerCase()),
  );

  // Fetch Items
  useEffect(() => {
    const fetchItems = async () => {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=products`,
      );
      const result = await res.json();
      setItemsList(Array.isArray(result) ? result : []);
    };
    fetchItems();
  }, []);

  const fetchLedger = async () => {
    if (!selectedItem) {
      alert("Select item first");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123` +
          `&transac=get_ingredient_ledger` +
          `&branch=${encodeURIComponent(branch)}` +
          `&item=${encodeURIComponent(selectedItem)}` +
          `&from_date=${fromDate}` +
          `&to_date=${toDate}`,
      );

      const result = await res.json();
      const rows = Array.isArray(result) ? result : result?.data || [];

      const formatted = rows.map((r, idx) => ({
        sno: idx + 1,
        transaction_number: r.transaction_number,
        date: formatDMY(r.date),
        type:
          r.particulars === "Opening Balance"
            ? "Opening"
            : r.purchase
              ? "Purchase"
              : "Issue",
        purchase: r.purchase || "",
        issue: r.issue || "",
        balance: r.balance,
      }));

      setData(formatted);
    } catch (e) {
      console.error(e);
      setData([]);
    }

    setLoading(false);
  };

  const handleEdit = (row) => {
    setEditData(row);
    setEditQty(row.purchase || row.issue || "");
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editQty) {
      alert("Quantity required");
      return;
    }

    try {
      await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123` +
          `&transac=update_ingredient_ledger` +
          `&transaction_number=${editData.transaction_number}` +
          `&qty=${editQty}`,
      );

      setShowEditModal(false);
      fetchLedger();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm("Delete this entry?")) return;

    try {
      await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123` +
          `&transac=delete_by_transaction_number` +
          `&table=store_details` +
          `&transaction_number=${row.transaction_number}`,
      );

      fetchLedger();
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = (e) => {
    if (!showDropdown) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((prev) =>
        prev < filteredItems.length - 1 ? prev + 1 : prev,
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((prev) => (prev > 0 ? prev - 1 : 0));
    }

    if (e.key === "Enter") {
      e.preventDefault();

      if (highlightIndex >= 0) {
        const item = filteredItems[highlightIndex];
        setSelectedItem(item.name);
        setSearchText(item.name);
        setShowDropdown(false);
        setHighlightIndex(-1);
      }
    }

    if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  // ✅ EXCEL EXPORT
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ledger");
    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const file = new Blob([buffer], { type: "application/octet-stream" });
    saveAs(file, "ingredient_ledger.xlsx");
  };

  // ✅ CSV EXPORT (FIXED - with UTF-8 BOM for proper Telugu display)
  const exportCSV = () => {
    const ws = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(ws);

    // ✅ Add UTF-8 BOM for proper encoding in Excel
    const BOM = "\uFEFF";
    const csvWithBOM = BOM + csv;

    const blob = new Blob([csvWithBOM], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "ingredient_ledger.csv");
  };

  // ✅ PDF EXPORT (FIXED - using html2canvas for perfect Telugu rendering)
  const exportPDF = async () => {
    try {
      // Create a temporary container with the table
      const container = document.createElement("div");
      container.style.position = "absolute";
      container.style.left = "-9999px";
      container.style.background = "white";
      container.style.padding = "20px";
      container.style.maxWidth = "1000px";

      // Title
      const title = document.createElement("h2");
      title.textContent = "Ingredient Ledger";
      title.style.fontSize = "18px";
      title.style.marginBottom = "20px";
      title.style.fontWeight = "bold";
      container.appendChild(title);

      // Create table HTML
      const table = document.createElement("table");
      table.style.width = "100%";
      table.style.borderCollapse = "collapse";
      table.style.fontFamily = "Arial, sans-serif";
      table.style.fontSize = "12px";

      // Table Header
      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");
      headerRow.style.backgroundColor = "#1f2937";
      headerRow.style.color = "white";
      headerRow.style.fontWeight = "bold";

      const headers = ["S.No", "Date", "Type", "Purchase", "Issue", "Balance"];
      headers.forEach((header) => {
        const th = document.createElement("th");
        th.textContent = header;
        th.style.border = "1px solid #999";
        th.style.padding = "10px";
        th.style.textAlign = "center";
        headerRow.appendChild(th);
      });
      thead.appendChild(headerRow);
      table.appendChild(thead);

      // Table Body
      const tbody = document.createElement("tbody");
      data.forEach((row, idx) => {
        const tr = document.createElement("tr");
        tr.style.backgroundColor = idx % 2 === 0 ? "#f5f5f5" : "white";
        tr.style.borderBottom = "1px solid #ddd";

        const cells = [
          row.sno,
          row.date,
          row.type,
          row.purchase,
          row.issue,
          row.balance,
        ];

        cells.forEach((cell, cellIdx) => {
          const td = document.createElement("td");
          td.textContent = cell;
          td.style.border = "1px solid #999";
          td.style.padding = "10px";
          td.style.textAlign = "center";

          // Color coding for Purchase/Issue
          if (cellIdx === 3 && cell) {
            td.style.color = "#22c55e";
            td.style.fontWeight = "bold";
          }
          if (cellIdx === 4 && cell) {
            td.style.color = "#ef4444";
            td.style.fontWeight = "bold";
          }

          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);

      container.appendChild(table);
      document.body.appendChild(container);

      // ✅ Capture the table as image with proper rendering
      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      // Remove temporary container
      document.body.removeChild(container);

      // Create PDF from canvas
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      pdf.save("ingredient_ledger.pdf");
    } catch (err) {
      console.error("PDF export error:", err);
      alert("Error exporting PDF file");
    }
  };

  const columns = useMemo(
    () => [
      { Header: "S.No", accessor: "sno" },
      { Header: "Date", accessor: "date" },
      { Header: "Type", accessor: "type" },
      {
        Header: "Purchase",
        accessor: "purchase",
        Cell: ({ value }) =>
          value ? <span className="text-green-400">{value}</span> : "",
      },
      {
        Header: "Issue",
        accessor: "issue",
        Cell: ({ value }) =>
          value ? <span className="text-red-400">{value}</span> : "",
      },
      {
        Header: "Balance",
        accessor: "balance",
        Cell: ({ value }) => (
          <span
            className={value < 0 ? "text-red-500 font-bold" : "font-semibold"}
          >
            {value}
          </span>
        ),
      },
    ],
    [],
  );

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
  } = useTable(
    { columns, data, initialState: { pageSize: 15 } },
    useSortBy,
    usePagination,
  );

  // 🔥 Build display label for selected item (English + Telugu)
  const selectedItemDisplay = useMemo(() => {
    if (!selectedItem) return "";
    const product = itemsList.find(
      (p) => p.name.toLowerCase() === selectedItem.toLowerCase(),
    );
    return product?.language
      ? `${selectedItem} (${product.language})`
      : selectedItem;
  }, [selectedItem, itemsList]);

  return (
    <Layout>
      <div className="p-4 bg-gradient-to-b from-blue-900 to-black min-h-screen text-white text-sm">
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-4 rounded text-black">Loading...</div>
          </div>
        )}

        <h2 className="text-xl font-bold mb-3 flex items-center">
          <FaTable className="mr-2" /> Ingredient Ledger
          {/* 🔥 Show selected item with Telugu in heading */}
          {selectedItemDisplay && (
            <span className="ml-3 text-base font-normal text-blue-300">
              — {selectedItemDisplay}
            </span>
          )}
        </h2>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-3 items-center">
          <div className="flex items-center gap-1">
            <FaCalendarAlt />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border rounded p-1 text-black"
            />
          </div>

          <div className="flex items-center gap-1">
            <FaCalendarAlt />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border rounded p-1 text-black"
            />
          </div>

          <div className="relative w-64 flex items-center bg-white rounded px-2">
            <FaSearch className="text-gray-500 mr-2" />

            <input
              type="text"
              placeholder="Search Ingredient..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setShowDropdown(true);
                setHighlightIndex(-1);
              }}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={handleKeyDown}
              className="border-none outline-none text-black p-1 w-full"
            />

            {showDropdown && searchText && (
              <div className="absolute top-9 left-0 w-full bg-white text-black shadow-lg rounded max-h-40 overflow-y-auto z-50">
                {filteredItems.length === 0 && (
                  <div className="px-3 py-2 text-gray-500">
                    No ingredients found
                  </div>
                )}

                {filteredItems.slice(0, 10).map((item, index) => (
                  <div
                    key={item.id}
                    className={`px-2 py-1 cursor-pointer ${
                      highlightIndex === index
                        ? "bg-blue-500 text-white"
                        : "hover:bg-gray-200"
                    }`}
                    onMouseEnter={() => setHighlightIndex(index)}
                    onClick={() => {
                      setSelectedItem(item.name);
                      setSearchText(item.name);
                      setShowDropdown(false);
                      setHighlightIndex(-1);
                    }}
                  >
                    {/* 🔥 Show English(Telugu) in dropdown */}
                    {item.language
                      ? `${item.name} (${item.language})`
                      : item.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={fetchLedger}
            className="bg-green-600 px-3 py-1 rounded text-white"
          >
            Fetch Data
          </button>
          <button
            onClick={exportExcel}
            className="bg-green-600 px-3 py-1 rounded"
          >
            Excel
          </button>

          <button onClick={exportCSV} className="bg-blue-600 px-3 py-1 rounded">
            CSV
          </button>

          <button onClick={exportPDF} className="bg-red-600 px-3 py-1 rounded">
            PDF
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table
            {...getTableProps()}
            className="min-w-full border border-gray-700"
          >
            <thead className="bg-blue-800">
              {headerGroups.map((hg) => (
                <tr {...hg.getHeaderGroupProps()}>
                  {hg.headers.map((col) => (
                    <th
                      {...col.getHeaderProps(col.getSortByToggleProps())}
                      className="border px-2 py-1 text-left"
                    >
                      {col.render("Header")}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody {...getTableBodyProps()}>
              {page.map((row) => {
                prepareRow(row);
                return (
                  <tr
                    {...row.getRowProps()}
                    className="hover:bg-blue-900 even:bg-blue-950"
                  >
                    {row.cells.map((cell) => (
                      <td {...cell.getCellProps()} className="border px-2 py-1">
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
        <div className="flex justify-between mt-2">
          <button
            onClick={() => previousPage()}
            disabled={!canPreviousPage}
            className="px-3 py-1 border rounded bg-blue-700"
          >
            Previous
          </button>

          <span>
            Page {pageIndex + 1} of {pageOptions.length}
          </span>

          <button
            onClick={() => nextPage()}
            disabled={!canNextPage}
            className="px-3 py-1 border rounded bg-blue-700"
          >
            Next
          </button>
        </div>
      </div>
    </Layout>
  );
}

export default IngredientLedger;
