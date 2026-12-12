import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import CountUp from "react-countup";
import { API_BASE } from "../api/config";
import { useAuth } from "../context/AuthContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { ShoppingBag, Wallet, CreditCard, TrendingUp } from "lucide-react";

/* ══════════════════════════════════════
   DESIGN TOKENS
══════════════════════════════════════ */
const COLORS = {
  ink: "#111827",
  sub: "#6b7280",
  border: "#e5e7eb",
  bg_light: "#f9fafb",
  white: "#ffffff",
  green: { main: "#16a34a", light: "#dcfce7", dark: "#14532d" },
  orange: { main: "#ea580c", light: "#ffedd5", dark: "#7c2d12" },
  red: { main: "#dc2626", light: "#fee2e2", dark: "#7f1d1d" },
  violet: { main: "#7c3aed", light: "#ede9fe", dark: "#3b0764" },
};

const ICON_MAP = {
  sales: ShoppingBag,
  receipts: Wallet,
  payments: CreditCard,
  profit: TrendingUp,
};

/* ══════════════════════════════════════
   STAT CARD COMPONENT
══════════════════════════════════════ */
const StatCard = ({ label, value, scheme, icon: Icon, onClick }) => (
  <div
    onClick={onClick}
    className={`rounded-2xl p-6 ${onClick ? "cursor-pointer hover:shadow-lg transition-all duration-200" : ""}`}
    style={{
      background: scheme.light,
      border: `1.5px solid ${scheme.main}33`,
      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
    }}
  >
    <div className="flex items-center justify-between mb-4">
      <span
        className="text-xs font-bold uppercase tracking-wider"
        style={{ color: scheme.main }}
      >
        {label}
      </span>
      <Icon size={20} style={{ color: scheme.main, opacity: 0.6 }} />
    </div>
    <h2 className="text-2xl font-bold" style={{ color: scheme.dark }}>
      ₹<CountUp end={value} duration={1.5} separator="," decimals={0} />
    </h2>
    {onClick && (
      <p className="text-xs font-semibold mt-3" style={{ color: scheme.main }}>
        → View Details
      </p>
    )}
  </div>
);

/* ══════════════════════════════════════
   TABLE COMPONENT
══════════════════════════════════════ */
const DataTable = ({
  title,
  searchPlaceholder,
  columns,
  rows,
  footer,
  emptyMsg,
  maxHeight = 280,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRows =
    rows.length > 0 && rows[0].searchableText
      ? rows.filter((row) =>
          row.searchableText?.toLowerCase().includes(searchTerm.toLowerCase()),
        )
      : rows;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: COLORS.white,
        border: `1px solid ${COLORS.border}`,
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
    >
      {/* Header */}
      <div
        className="px-6 py-4 flex items-center justify-between flex-wrap gap-3"
        style={{ borderBottom: `1px solid ${COLORS.border}` }}
      >
        <h3 className="text-sm font-bold" style={{ color: COLORS.ink }}>
          {title}
        </h3>
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg outline-none"
          style={{
            background: COLORS.bg_light,
            border: `1px solid ${COLORS.border}`,
            color: COLORS.ink,
            width: 160,
          }}
        />
      </div>

      {/* Table */}
      <div style={{ maxHeight, overflowY: "auto" }}>
        <table className="w-full text-sm">
          <thead>
            <tr
              style={{
                background: COLORS.bg_light,
                borderBottom: `1px solid ${COLORS.border}`,
              }}
            >
              {columns.map((col, i) => (
                <th
                  key={i}
                  className={`px-6 py-3 text-left font-semibold text-xs uppercase tracking-wide ${
                    col.right ? "text-right" : ""
                  }`}
                  style={{ color: COLORS.sub, width: col.width }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
        </table>
        <table className="w-full text-sm">
          <tbody>
            {filteredRows.length > 0 ? (
              filteredRows.map((row, i) => (
                <tr
                  key={i}
                  style={{
                    borderBottom: `1px solid ${COLORS.border}`,
                    background: COLORS.white,
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = COLORS.bg_light)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = COLORS.white)
                  }
                >
                  {row.cells.map((cell, j) => (
                    <td
                      key={j}
                      className={`px-6 py-3 ${columns[j]?.right ? "text-right" : ""} ${
                        cell.bold ? "font-semibold" : ""
                      }`}
                      style={{ color: cell.color || COLORS.ink }}
                    >
                      {cell.value}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-8 text-center"
                  style={{ color: COLORS.sub }}
                >
                  {emptyMsg}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {footer && filteredRows.length > 0 && (
        <div
          className="px-6 py-3 flex items-center justify-between text-xs font-bold"
          style={{
            background: COLORS.bg_light,
            borderTop: `1px solid ${COLORS.border}`,
            color: COLORS.ink,
          }}
        >
          <span>Total</span>
          <span>{footer}</span>
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════════
   MAIN DASHBOARD
══════════════════════════════════════ */
function Dashboard() {
  const { username, branch, loginType } = useAuth();
  const loginTypeNum = Number(loginType);
  const canViewDashboard = loginTypeNum === 1 || loginTypeNum === 2;
  const navigate = useNavigate();

  // 📅 Date states
  const today = new Date().toISOString().split("T")[0];
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  // 📊 Dashboard data
  const [dashboardData, setDashboardData] = useState({
    total_sales: 0,
    total_payment_credit: 0,
    total_payment_debit: 0,
    profit_and_loss: 0,
  });

  const [storeDetails, setStoreDetails] = useState([]);
  const [tableDetails, setTableDetails] = useState([]);
  const [ingredientOutstanding, setIngredientOutstanding] = useState([]);
  const [stackedData, setStackedData] = useState([]);

  // 📡 Fetch dashboard totals
  const fetchDashboardData = async (from = fromDate, to = toDate) => {
    try {
      const url = `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get_totals_to_dashboard&from_date=${from}&to_date=${to}&branch=${encodeURIComponent(
        branch,
      )}`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.status === "success") {
        setStackedData([
          {
            month: data.before_previous_month.month,
            Sales: Number(data.before_previous_month.total_sales || 0),
          },
          {
            month: data.previous_month.month,
            Sales: Number(data.previous_month.total_sales || 0),
          },
          {
            month: data.current_month.month,
            Sales: Number(data.current_month.total_sales || 0),
          },
        ]);

        setStoreDetails(data.arr_store_details || []);
        setTableDetails(data.arr_table_details || []);

        setDashboardData({
          total_sales: Number(data.total_sales || 0),
          total_payment_credit: Number(data.total_payment_credit || 0),
          total_payment_debit: Number(data.total_payment_debit || 0),
          profit_and_loss: Number(data.profit_and_loss || 0),
        });
      } else {
        setDashboardData({
          total_sales: 0,
          total_payment_credit: 0,
          total_payment_debit: 0,
          profit_and_loss: 0,
        });
        setStoreDetails([]);
        setTableDetails([]);
      }

      fetchIngredientOutstanding(from, to);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setStoreDetails([]);
      setTableDetails([]);
    }
  };

  // 🧪 Fetch ingredient outstanding
  const fetchIngredientOutstanding = async (from = fromDate, to = toDate) => {
    if (!branch) return;
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=get_ingredient_outstanding&branch=${encodeURIComponent(
          branch,
        )}&from_date=${from}&to_date=${to}`,
      );
      const result = await res.json();
      const rows = Array.isArray(result) ? result : result?.data || [];

      // 🔥 API now returns item_name with language already included!
      setIngredientOutstanding(
        rows.map((item, idx) => ({
          sno: idx + 1,
          item_name: item.item_name, // Already has language like "Chicken (చికెన్)"
          purchase_qty: Number(item.purchase_qty || 0),
          issue_qty: Number(item.issue_qty || 0),
          closing_qty: Number(item.closing_qty || 0),
        })),
      );
    } catch (error) {
      console.error("Error fetching ingredient data:", error);
      setIngredientOutstanding([]);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [fromDate, toDate]);

  // 📋 Prepare table data
  const storeTableRows = (storeDetails || []).map((item, idx) => ({
    searchableText: item.item_name?.toLowerCase(),
    cells: [
      { value: idx + 1, color: COLORS.sub },
      { value: item.item_name },
      {
        value: Number(item.total_qty || item.item_qty || 0).toLocaleString(),
      },
      {
        value:
          "₹" + Number(item.total_subtotal || item.subtotal || 0).toFixed(2),
      },
    ],
  }));

  const tableTableRows = (tableDetails || []).map((table, idx) => ({
    searchableText: table.table_name?.toLowerCase(),
    cells: [
      { value: idx + 1, color: COLORS.sub },
      { value: table.table_name },
      {
        value: "₹" + Number(table.invoice_value || 0).toFixed(2),
      },
    ],
  }));

  const ingredientRows = (ingredientOutstanding || []).map((item, idx) => ({
    searchableText: item.item_name?.toLowerCase(),
    cells: [
      { value: idx + 1, color: COLORS.sub },
      { value: item.item_name },
      { value: item.purchase_qty.toLocaleString() },
      { value: item.issue_qty.toLocaleString() },
      {
        value: item.closing_qty.toLocaleString(),
        color: item.closing_qty < 0 ? COLORS.red.main : COLORS.ink,
        bold: item.closing_qty < 0,
      },
    ],
  }));

  // 💰 Calculate totals
  const totalSalesQty = storeDetails.reduce(
    (s, i) => s + Number(i.total_qty || i.item_qty || 0),
    0,
  );
  const totalSalesAmt = storeDetails.reduce(
    (s, i) => s + Number(i.total_subtotal || i.subtotal || 0),
    0,
  );
  const totalTableAmt = tableDetails.reduce(
    (s, t) => s + Number(t.invoice_value || 0),
    0,
  );

  return (
    <Layout>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { font-family: 'Plus Jakarta Sans', sans-serif; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
      `}</style>

      {canViewDashboard ? (
        /* ═══════════════════════ DASHBOARD ═══════════════════════ */
        <div className="min-h-screen p-6">
          {/* FILTER BAR */}
          <div
            className="mb-8 p-6 rounded-2xl flex flex-wrap items-center justify-between gap-4"
            style={{
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div>
              <h2 className="text-lg font-bold" style={{ color: COLORS.ink }}>
                Dashboard Overview by Date Range
              </h2>
              <p className="text-sm mt-1" style={{ color: COLORS.sub }}>
                Select a custom range to update the dashboard
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="text-sm px-4 py-2 rounded-lg outline-none"
                style={{
                  background: COLORS.bg_light,
                  border: `1px solid ${COLORS.border}`,
                  color: COLORS.ink,
                }}
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="text-sm px-4 py-2 rounded-lg outline-none"
                style={{
                  background: COLORS.bg_light,
                  border: `1px solid ${COLORS.border}`,
                  color: COLORS.ink,
                }}
              />
            </div>
          </div>

          {/* STAT CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              label="Sales"
              value={dashboardData.total_sales}
              scheme={COLORS.green}
              icon={ICON_MAP.sales}
              onClick={() => navigate("/sales")}
            />
            <StatCard
              label="Receipts"
              value={dashboardData.total_payment_credit}
              scheme={COLORS.orange}
              icon={ICON_MAP.receipts}
              onClick={() => navigate("/payments")}
            />
            <StatCard
              label="Payments"
              value={dashboardData.total_payment_debit}
              scheme={COLORS.red}
              icon={ICON_MAP.payments}
              onClick={() => navigate("/payments")}
            />
            <StatCard
              label="Profit / Loss"
              value={dashboardData.profit_and_loss}
              scheme={COLORS.violet}
              icon={ICON_MAP.profit}
            />
          </div>

          {/* TABLES ROW 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Sales Details */}
            <DataTable
              title="Sales Details"
              searchPlaceholder="Search by item name..."
              columns={[
                { label: "#", width: "8%" },
                { label: "Item", width: "42%" },
                { label: "Qty", width: "20%", right: true },
                { label: "Amount", width: "30%", right: true },
              ]}
              rows={storeTableRows}
              footer={`${totalSalesQty.toLocaleString()} units • ₹${totalSalesAmt.toFixed(2)}`}
              emptyMsg="No records found"
            />

            {/* Table Details */}
            <DataTable
              title="Table Details"
              searchPlaceholder="Search by table..."
              columns={[
                { label: "#", width: "10%" },
                { label: "Table", width: "55%" },
                { label: "Amount", width: "35%", right: true },
              ]}
              rows={tableTableRows}
              footer={`₹${totalTableAmt.toFixed(2)}`}
              emptyMsg="No records found"
            />

            {/* Monthly Sales Chart */}
            <div
              className="rounded-2xl p-6"
              style={{
                background: COLORS.white,
                border: `1px solid ${COLORS.border}`,
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h3
                className="text-sm font-bold mb-4"
                style={{ color: COLORS.ink }}
              >
                Monthly Sales Overview
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={stackedData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: COLORS.sub }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: COLORS.sub }} />
                  <Tooltip
                    contentStyle={{
                      background: COLORS.ink,
                      border: "none",
                      borderRadius: "8px",
                      color: COLORS.white,
                    }}
                  />
                  <Bar
                    dataKey="Sales"
                    fill={COLORS.green.main}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* INGREDIENT OUTSTANDING */}
          <div>
            <DataTable
              title="Ingredient Outstanding"
              searchPlaceholder="Search by item..."
              columns={[
                { label: "#", width: "8%" },
                { label: "Item", width: "32%" },
                { label: "Purchase", width: "18%", right: true },
                { label: "Issue", width: "16%", right: true },
                { label: "Closing", width: "26%", right: true },
              ]}
              rows={ingredientRows}
              emptyMsg="No outstanding ingredients"
              maxHeight={300}
            />
          </div>
        </div>
      ) : (
        /* ═══════════════════════ WELCOME SCREEN ═══════════════════════ */
        <div
          className="flex items-center justify-center min-h-screen"
          style={{ background: "#f3f4f6" }}
        >
          <div
            className="p-10 rounded-2xl text-center"
            style={{
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
            }}
          >
            <h1
              className="text-3xl font-bold mb-2"
              style={{ color: COLORS.ink }}
            >
              Welcome To
            </h1>
            <p
              className="text-xl font-semibold mb-4"
              style={{ color: COLORS.green.main }}
            >
              {branch}
            </p>
            <p style={{ color: COLORS.sub }}>
              You are logged in as a branch user
            </p>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Dashboard;
