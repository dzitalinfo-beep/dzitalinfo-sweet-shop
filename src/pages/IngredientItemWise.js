import React, { useState, useEffect, useMemo } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import { useTable, useSortBy, usePagination } from "react-table";
import { useAuth } from "../context/AuthContext";
import { FaTable, FaCalendarAlt, FaSearch, FaEye } from "react-icons/fa";
import { FilePenLine } from "lucide-react";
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

function IngredientItemWise() {
  const { branch } = useAuth();

  const today = new Date().toISOString().split("T")[0];

  const [data, setData] = useState([]);
  const [itemsList, setItemsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [selectedItem, setSelectedItem] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [issueToFilter, setIssueToFilter] = useState("all");
  const navigate = useNavigate();
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const filteredItems = itemsList.filter((item) =>
    item.name.toLowerCase().includes(searchText.toLowerCase()),
  );

  const issueToOptions = useMemo(() => {
    const values = data.map((r) => r.issue_to).filter((v) => v && v !== "-");
    return ["all", ...Array.from(new Set(values)).sort()];
  }, [data]);

  const filteredData = useMemo(() => {
    let result = data;

    if (searchText) {
      result = result.filter((r) =>
        (r.item_name || "").toLowerCase().includes(searchText.toLowerCase()),
      );
    }

    if (issueToFilter !== "all") {
      result = result.filter((r) => r.issue_to === issueToFilter);
    }

    return result;
  }, [data, searchText, issueToFilter]);

  // Fetch items for dropdown
  useEffect(() => {
    const fetchItems = async () => {
      try {
        const res = await fetch(
          `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get&table=products`,
        );
        const result = await res.json();
        setItemsList(Array.isArray(result) ? result : []);
      } catch (e) {
        console.error(e);
      }
    };
    fetchItems();
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123` +
          `&transac=get_ingredient_itemwise` +
          `&branch=${encodeURIComponent(branch)}` +
          `&from_date=${fromDate}` +
          `&to_date=${toDate}` +
          `&item=${encodeURIComponent(selectedItem || "all")}` +
          `&type=${typeFilter || "all"}`,
      );

      const result = await res.json();
      const rows = Array.isArray(result) ? result : result?.data || [];

      // 🔥 Build language lookup map from itemsList
      const langMap = {};
      itemsList.forEach((p) => {
        langMap[(p.name || "").toLowerCase()] = p.language || "";
      });

      let formatted = rows.map((item, idx) => {
        const eng = item.product_name || "-";
        const tel = langMap[eng.toLowerCase()];
        const displayName = tel ? `${eng} (${tel})` : eng;

        return {
          sno: idx + 1,
          invoice_date: formatDMY(item.invoice_date),
          item_name: displayName,
          purchase_qty: item.type === "Purchase" ? Number(item.qty || 0) : 0,
          issue_qty: item.type === "Issue" ? Number(item.qty || 0) : 0,
          supplier: item.supplier_name || "-",
          issue_to: item.issue_to || "-",
          transaction_number: item.transaction_number,
        };
      });

      if (typeFilter === "purchase") {
        formatted = formatted.filter((row) => row.purchase_qty > 0);
      }
      if (typeFilter === "issue") {
        formatted = formatted.filter((row) => row.issue_qty > 0);
      }

      setData(formatted);
      setIssueToFilter("all");
    } catch (e) {
      console.error(e);
      setData([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line
  }, [branch]);

  const handleDelete = async (transactionNumber) => {
    if (!window.confirm("Delete this transaction?")) return;
    await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=delete_itemwise_row&transaction_number=${transactionNumber}`,
    );
    localStorage.setItem("ingredient_updated", Date.now());
    setTimeout(() => {
      fetchReport();
    }, 200);
  };

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "ingredient_updated") {
        fetchReport();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // ✅ EXCEL EXPORT
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ingredient Report");
    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const file = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(file, "ingredient_itemwise.xlsx");
  };

  // ✅ CSV EXPORT (FIXED - with UTF-8 BOM for proper Telugu display)
  const exportCSV = () => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const csv = XLSX.utils.sheet_to_csv(ws);

    // ✅ Add UTF-8 BOM for proper encoding in Excel
    const BOM = "\uFEFF";
    const csvWithBOM = BOM + csv;

    const blob = new Blob([csvWithBOM], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "ingredient_itemwise.csv");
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
      container.style.maxWidth = "1400px";

      // Title
      const title = document.createElement("h2");
      title.textContent = "Ingredient Item Wise Report";
      title.style.fontSize = "18px";
      title.style.marginBottom = "20px";
      title.style.fontWeight = "bold";
      container.appendChild(title);

      // Create table HTML
      const table = document.createElement("table");
      table.style.width = "100%";
      table.style.borderCollapse = "collapse";
      table.style.fontFamily = "Arial, sans-serif";
      table.style.fontSize = "11px";

      // Table Header
      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");
      headerRow.style.backgroundColor = "#1f2937";
      headerRow.style.color = "white";
      headerRow.style.fontWeight = "bold";

      const headers = [
        "S.No",
        "Date",
        "Item",
        "Supplier",
        "Purchase",
        "Issue To",
        "Issue",
      ];
      headers.forEach((header) => {
        const th = document.createElement("th");
        th.textContent = header;
        th.style.border = "1px solid #999";
        th.style.padding = "8px";
        th.style.textAlign = ["S.No", "Date", "Purchase", "Issue"].includes(
          header,
        )
          ? "center"
          : "left";
        headerRow.appendChild(th);
      });
      thead.appendChild(headerRow);
      table.appendChild(thead);

      // Table Body
      const tbody = document.createElement("tbody");
      filteredData.forEach((row, idx) => {
        const tr = document.createElement("tr");
        tr.style.backgroundColor = idx % 2 === 0 ? "#f5f5f5" : "white";
        tr.style.borderBottom = "1px solid #ddd";

        const cells = [
          row.sno,
          row.invoice_date,
          row.item_name, // ✅ Includes Telugu
          row.supplier,
          row.purchase_qty,
          row.issue_to,
          row.issue_qty,
        ];

        cells.forEach((cell, cellIdx) => {
          const td = document.createElement("td");
          td.textContent = cell;
          td.style.border = "1px solid #999";
          td.style.padding = "8px";
          td.style.textAlign = ["S.No", "Purchase", "Issue"].includes(
            headers[cellIdx],
          )
            ? "center"
            : "left";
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
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 280;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      pdf.save("ingredient_itemwise.pdf");
    } catch (err) {
      console.error("PDF export error:", err);
      alert("Error exporting PDF file");
    }
  };

  const columns = useMemo(() => {
    let cols = [
      { Header: "S.No", accessor: "sno" },
      { Header: "Date", accessor: "invoice_date" },
      { Header: "Item", accessor: "item_name" },
    ];

    if (typeFilter === "purchase") {
      cols.push(
        { Header: "Supplier", accessor: "supplier" },
        {
          Header: "Purchase Qty",
          accessor: "purchase_qty",
          Cell: ({ row }) => {
            const value = row.original.purchase_qty;
            if (value === null) return "";
            return (
              <div className="flex items-center justify-between">
                <span className="text-green-400 font-semibold">{value}</span>
                <button
                  onClick={() =>
                    navigate(
                      `/ingredients-purchase?edit=${row.original.transaction_number}`,
                    )
                  }
                  className="text-blue-300 hover:text-yellow-400"
                >
                  <FilePenLine size={16} />
                </button>
              </div>
            );
          },
        },
      );
    }

    if (typeFilter === "issue") {
      cols.push(
        { Header: "Issue To", accessor: "issue_to" },
        {
          Header: "Issue Qty",
          accessor: "issue_qty",
          Cell: ({ row }) => {
            const value = row.original.issue_qty;
            if (value === null) return "";
            return (
              <div className="flex items-center justify-between">
                <span className="text-red-400 font-semibold">-{value}</span>
                <button
                  onClick={() =>
                    navigate(
                      `/ingredients-issue?edit=${row.original.transaction_number}`,
                    )
                  }
                  className="text-blue-300 hover:text-yellow-400"
                >
                  <FilePenLine size={16} />
                </button>
              </div>
            );
          },
        },
      );
    }

    if (typeFilter === "all") {
      cols.push(
        { Header: "Supplier", accessor: "supplier" },
        {
          Header: "Purchase Qty",
          accessor: "purchase_qty",
          Cell: ({ row }) => {
            const value = row.original.purchase_qty;
            if (value <= 0) return "-";
            return (
              <div className="flex items-center justify-between">
                <span className="text-green-400 font-semibold">{value}</span>
                <button
                  onClick={() =>
                    navigate(
                      `/ingredients-purchase?edit=${row.original.transaction_number}`,
                    )
                  }
                  className="text-blue-300 hover:text-yellow-400"
                >
                  <FilePenLine size={16} />
                </button>
              </div>
            );
          },
        },
        { Header: "Issue To", accessor: "issue_to" },
        {
          Header: "Issue Qty",
          accessor: "issue_qty",
          Cell: ({ row }) => {
            const value = row.original.issue_qty;
            if (value <= 0) return "-";
            return (
              <div className="flex items-center justify-between">
                <span className="text-red-400 font-semibold">-{value}</span>
                <button
                  onClick={() =>
                    navigate(
                      `/ingredients-issue?edit=${row.original.transaction_number}`,
                    )
                  }
                  className="text-blue-300 hover:text-yellow-400"
                >
                  <FilePenLine size={16} />
                </button>
              </div>
            );
          },
        },
      );
    }

    cols.push({
      Header: "Action",
      Cell: ({ row }) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleDelete(row.original.transaction_number)}
            className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
          >
            Delete
          </button>
        </div>
      ),
    });

    return cols;
  }, [typeFilter]);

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
    { columns, data: filteredData, initialState: { pageSize: 10 } },
    useSortBy,
    usePagination,
  );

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
        setSearchText(item.name);
        setSelectedItem(item.name);
        setShowDropdown(false);
        setHighlightIndex(-1);
      }
    }
    if (e.key === "Escape") {
      setShowDropdown(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [fromDate, toDate, selectedItem, typeFilter]);

  return (
    <Layout>
      <div className="p-4 bg-gradient-to-b from-blue-900 to-black min-h-screen text-white text-sm">
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-4 rounded text-black">Loading...</div>
          </div>
        )}

        <h2 className="text-xl font-bold mb-3 flex items-center">
          <FaTable className="mr-2" />
          Ingredient Item Wise Report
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

          <div className="relative flex items-center bg-white rounded px-2">
            <FaSearch className="text-gray-500 mr-2" />
            <input
              type="text"
              placeholder="Search ingredient..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setSelectedItem(e.target.value || "all");
                setShowDropdown(true);
                setHighlightIndex(-1);
              }}
              onFocus={() => setShowDropdown(true)}
              onKeyDown={handleKeyDown}
              className="border-none outline-none text-black p-1"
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
                      setSearchText(item.name);
                      setSelectedItem(item.name);
                      setShowDropdown(false);
                      setHighlightIndex(-1);
                    }}
                  >
                    {/* 🔥 Show English(Telugu) in search dropdown too */}
                    {item.language
                      ? `${item.name} (${item.language})`
                      : item.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setIssueToFilter("all");
            }}
            className="border rounded p-1 text-black"
          >
            <option value="all">All</option>
            <option value="purchase">Purchase</option>
            <option value="issue">Issue</option>
          </select>

          {(typeFilter === "issue" || typeFilter === "all") && (
            <select
              value={issueToFilter}
              onChange={(e) => setIssueToFilter(e.target.value)}
              className="border rounded p-1 text-black"
            >
              {issueToOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "all" ? "Issue To: All" : opt}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={fetchReport}
            className="bg-green-600 px-3 py-1 rounded text-white"
          >
            Fetch Data
          </button>

          <button
            onClick={exportExcel}
            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded"
          >
            Excel
          </button>
          <button
            onClick={exportCSV}
            className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded"
          >
            CSV
          </button>
          <button
            onClick={exportPDF}
            className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded"
          >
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

export default IngredientItemWise;
