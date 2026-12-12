import React, { useState, useEffect, useMemo, useRef } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useTable, useSortBy, usePagination } from "react-table";
import { useAuth } from "../context/AuthContext";
import { FaTable, FaSearch } from "react-icons/fa";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

function IngredientOutstanding() {
  const { branch } = useAuth();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  // 🔥 NEW: products list for Telugu lookup
  const [products, setProducts] = useState([]);

  // 🔥 Ref to the table for PDF capture
  const tableRef = useRef(null);

  // 🔥 Fetch products for Telugu name lookup
  useEffect(() => {
    fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=products&transac=get`,
    )
      .then((res) => res.json())
      .then((data) => setProducts(data || []))
      .catch(console.error);
  }, []);

  const fetchOutstanding = async () => {
    setLoading(true);

    try {
      const url =
        API_BASE +
        "?key=dzital_key&pswd=Hibujji@123&transac=get_ingredient_outstanding&branch=" +
        encodeURIComponent(branch);

      const res = await fetch(url);
      const result = await res.json();

      const rows = Array.isArray(result) ? result : result?.data || [];

      // 🔥 Build Telugu lookup map
      const langMap = {};
      products.forEach((p) => {
        langMap[(p.name || "").toLowerCase()] = p.language || "";
      });

      const formatted = rows.map((item, idx) => {
        const eng = item.product_name || item.item_name || "";
        const tel = langMap[eng.toLowerCase()];
        const displayName = tel ? `${eng} (${tel})` : eng;

        return {
          sno: idx + 1,
          item_name: displayName,
          purchase_qty: Number(item.purchase_qty || 0),
          issue_qty: Number(item.issue_qty || 0),
          closing_qty: Number(item.closing_qty || 0),
        };
      });

      setData(formatted);
    } catch (err) {
      console.error(err);
      setData([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === "ingredient_updated") {
        fetchOutstanding();
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleDelete = async (item) => {
    if (!window.confirm("Delete all transactions of this item?")) return;

    try {
      const url =
        API_BASE +
        "?key=dzital_key&pswd=Hibujji@123&transac=delete_ingredient_outstanding&item_name=" +
        encodeURIComponent(item) +
        "&branch=" +
        encodeURIComponent(branch);

      await fetch(url);
      fetchOutstanding();
    } catch (err) {
      console.error(err);
    }
  };

  // 🔥 Re-fetch when products are loaded so langMap is ready
  useEffect(() => {
    if (products.length > 0) {
      fetchOutstanding();
    }
  }, [branch, products]);

  const filteredData = useMemo(() => {
    return data.filter((r) =>
      (r.item_name || "").toLowerCase().includes(searchText.toLowerCase()),
    );
  }, [data, searchText]);

  // ✅ FORMAT DATA FOR EXPORT (includes item name with language)
  const exportData = filteredData.map((row) => ({
    "S.No": row.sno,
    "Item Name": row.item_name, // ✅ Already has language like "cardamom (ఈలాచేప)"
    "Purchase Qty": row.purchase_qty,
    "Issue Qty": row.issue_qty,
    "Closing Qty": row.closing_qty,
  }));

  // ✅ EXCEL EXPORT
  const exportExcel = () => {
    try {
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Auto-fit column widths
      const colWidths = [
        { wch: 8 }, // S.No
        { wch: 40 }, // Item Name (wider for Telugu)
        { wch: 15 }, // Purchase Qty
        { wch: 12 }, // Issue Qty
        { wch: 12 }, // Closing Qty
      ];
      ws["!cols"] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Outstanding");
      const excelBuffer = XLSX.write(wb, {
        bookType: "xlsx",
        type: "array",
      });
      const blob = new Blob([excelBuffer], {
        type: "application/octet-stream",
      });
      saveAs(blob, "ingredient_outstanding.xlsx");
    } catch (err) {
      console.error("Excel export error:", err);
      alert("Error exporting Excel file");
    }
  };

  // ✅ CSV EXPORT (FIXED - with UTF-8 BOM for proper Telugu display in all Excel versions)
  const exportCSV = () => {
    try {
      const ws = XLSX.utils.json_to_sheet(exportData);
      const csv = XLSX.utils.sheet_to_csv(ws);

      // ✅ Add UTF-8 BOM (Byte Order Mark) for proper encoding in Excel
      // This ensures Telugu characters display correctly even in older Excel versions
      const BOM = "\uFEFF";
      const csvWithBOM = BOM + csv;

      const blob = new Blob([csvWithBOM], {
        type: "text/csv;charset=utf-8;",
      });
      saveAs(blob, "ingredient_outstanding.csv");
    } catch (err) {
      console.error("CSV export error:", err);
      alert("Error exporting CSV file");
    }
  };

  // ✅ PDF EXPORT (FIXED - using html2canvas to capture table as rendered with proper Telugu)
  const exportPDF = async () => {
    try {
      // Create a temporary container with the table
      const container = document.createElement("div");
      container.style.position = "absolute";
      container.style.left = "-9999px";
      container.style.background = "white";
      container.style.padding = "20px";
      container.style.maxWidth = "1200px";

      // Title
      const title = document.createElement("h2");
      title.textContent = "Ingredient Outstanding Report";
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

      const headers = ["S.No", "Item Name", "Purchase", "Issue", "Closing"];
      headers.forEach((header) => {
        const th = document.createElement("th");
        th.textContent = header;
        th.style.border = "1px solid #999";
        th.style.padding = "10px";
        th.style.textAlign = header === "Item Name" ? "left" : "center";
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
          row.item_name, // ✅ This includes Telugu like "cardamom (ఈలాచేప)"
          row.purchase_qty,
          row.issue_qty,
          row.closing_qty,
        ];

        cells.forEach((cell, cellIdx) => {
          const td = document.createElement("td");
          td.textContent = cell;
          td.style.border = "1px solid #999";
          td.style.padding = "10px";
          td.style.textAlign = cellIdx === 1 ? "left" : "center";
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

      const imgWidth = 280; // A4 landscape width
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      pdf.save("ingredient_outstanding.pdf");
    } catch (err) {
      console.error("PDF export error:", err);
      alert("Error exporting PDF file");
    }
  };

  const columns = useMemo(
    () => [
      { Header: "S.No", accessor: "sno" },
      { Header: "Item", accessor: "item_name" },
      { Header: "Purchase", accessor: "purchase_qty" },
      { Header: "Issue", accessor: "issue_qty" },
      {
        Header: "Closing",
        accessor: "closing_qty",
        Cell: ({ value }) => (
          <span className={value < 0 ? "text-red-500 font-bold" : ""}>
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
    { columns, data: filteredData, initialState: { pageSize: 10 } },
    useSortBy,
    usePagination,
  );

  return (
    <Layout>
      <div className="p-4 bg-gradient-to-b from-blue-900 to-black min-h-screen text-white text-sm">
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-4 rounded text-black">Loading...</div>
          </div>
        )}

        <h2 className="text-xl font-bold mb-4 flex items-center">
          <FaTable className="mr-2" /> Ingredient Outstanding Report
        </h2>

        {/* Search */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative w-64">
            <FaSearch className="absolute left-3 top-3 text-gray-400" />

            <input
              type="text"
              placeholder="Search Ingredient..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full border rounded pl-9 pr-3 py-2 text-black"
            />
          </div>

          <button
            onClick={exportExcel}
            className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
            title="Export to Excel"
          >
            Excel
          </button>

          <button
            onClick={exportCSV}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded"
            title="Export to CSV"
          >
            CSV
          </button>

          <button
            onClick={exportPDF}
            className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded"
            title="Export to PDF"
          >
            PDF
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto" ref={tableRef}>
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
                      className="border px-3 py-2 text-left"
                    >
                      {col.render("Header")}
                      {col.isSorted ? (col.isSortedDesc ? " 🔽" : " 🔼") : ""}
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
                      <td {...cell.getCellProps()} className="border px-3 py-2">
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
        <div className="flex justify-between mt-4">
          <button
            onClick={() => previousPage()}
            disabled={!canPreviousPage}
            className="px-3 py-1 border rounded bg-blue-700 disabled:opacity-50"
          >
            Previous
          </button>

          <span>
            Page {pageIndex + 1} of {pageOptions.length}
          </span>

          <button
            onClick={() => nextPage()}
            disabled={!canNextPage}
            className="px-3 py-1 border rounded bg-blue-700 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </Layout>
  );
}

export default IngredientOutstanding;
