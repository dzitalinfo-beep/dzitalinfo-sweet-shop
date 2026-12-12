import React, { useState, useEffect, useRef } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Orders() {
  const { username, branch } = useAuth();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [kotItems, setKotItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [processing, setProcessing] = useState(false);
  const [paymentModes, setPaymentModes] = useState([]);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [showKotDetails, setShowKotDetails] = useState(false);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);


  const orderRef = Date.now().toString();

  const safeFetch = async (url) => {
    try {
      const res = await fetch(url);
      const text = await res.text();
      return text ? JSON.parse(text) : [];
    } catch {
      return [];
    }
  };
  
  // Fetch tables
// Auto-select table on fetch
const fetchTables = async () => {
  try {
    const res = await fetch(`${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=get_active_table&transac=get&condition=get_status_active_tables&branch=${branch}`);
    const data = await res.json();

    const mappedTables = data.map((t, idx) => ({
      id: idx + 1,
      name: t.table_name,
      seats: 4,
      status: t.table_booked_status === "1" ? "Occupied" : "Available",
    }));

    setTables(mappedTables);

    // ✅ Auto-select "TAKE OVER" if it exists, otherwise first available table
    const defaultTable =
      mappedTables.find((t) => t.name === "TAKE OVER") ||
      mappedTables.find((t) => t.status === "Available") ||
      mappedTables[0];

    if (defaultTable) setSelectedTable(defaultTable);

  } catch (err) {
    console.error("Error fetching tables:", err);
  }
};

useEffect(() => {
  fetchTables();
}, [branch]);



  /* ---------------- FETCH ---------------- */
  useEffect(() => {
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=groups&transac=get&branch=${branch}`
    ).then(setCategories);

    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=items&transac=get&branch=${branch}`
    ).then(setItems);

    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=payment_modes&transac=get`
    ).then((data) => {
      setPaymentModes(data);
      if (data.length) setSelectedPaymentMode(data[0].name);
    });
  }, [branch]);

  useEffect(() => {
    searchRef.current?.focus();
  }, [selectedCategory]);

  /* ---------------- LOGIC ---------------- */
  const filteredItems = searchTerm
    ? items.filter((i) =>
        i.item_name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : selectedCategory
    ? items.filter((i) => i.group === selectedCategory.item_name)
    : items;

  const addItem = (item) => {
    const exist = kotItems.find((i) => i.id === item.id);
    if (exist) {
      setKotItems(
        kotItems.map((i) =>
          i.id === item.id ? { ...i, qty: i.qty + 1 } : i
        )
      );
    } else {
      setKotItems([
        ...kotItems,
        { id: item.id, name: item.item_name, price: item.item_price, qty: 1 },
      ]);
    }
    setSearchTerm("");
  };

  const inc = (i) =>
    setKotItems(
      kotItems.map((x) => (x.id === i.id ? { ...x, qty: x.qty + 1 } : x))
    );

  const dec = (i) =>
    setKotItems(
      kotItems
        .map((x) => (x.id === i.id ? { ...x, qty: x.qty - 1 } : x))
        .filter((x) => x.qty > 0)
    );

  const subTotal = kotItems.reduce(
    (a, i) => a + i.qty * Number(i.price),
    0
  );

  const discountAmt = discountPercent
    ? (subTotal * discountPercent) / 100
    : 0;

  const finalAmount = subTotal - discountAmt;

const finalize = async () => {
  if (!kotItems.length) return alert("Add items");

  setProcessing(true);

  try {
    await fetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=insert_kot&username=${username}&branch=${branch}&order_ref=${orderRef}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kotItems.map((i) => ({
            item_name: i.name,
            item_qty: i.qty,
            item_price: i.price,
            payment_mode: selectedPaymentMode,
            invoice_disc_per: discountPercent,
            branch,
            table_name: selectedTable.name, // safe now
          }))
        ),
      }
    );

    navigate("/checkout", {
      state: {
        tableName: selectedTable.name,
        orderRef: orderRef,
        autoPrint: true,
      },
    });
  } catch (err) {
    console.error(err);
  } finally {
    setProcessing(false);
  }
};



  /* ---------------- UI ---------------- */
  return (
    <Layout>
      <div className="min-h-screen bg-black text-white grid grid-cols-1 md:grid-cols-12 gap-3 p-3">

        {/* MENU LEFT (desktop) */}
        <div className="hidden md:block md:col-span-3 bg-black/70 p-3 rounded">
          <h2 className="font-bold mb-3 text-lg">Menu Categories</h2>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`w-full text-left px-3 py-2 mb-2 rounded text-sm transition ${
                selectedCategory?.id === c.id
                  ? "bg-blue-700 text-white"
                  : "bg-blue-950 hover:bg-blue-800"
              }`}
            >
              {c.item_name}
            </button>
          ))}
        </div>

        {/* MOBILE MENU */}
        <div className="md:hidden flex overflow-x-auto gap-2 mb-3">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`flex-shrink-0 px-3 py-1 rounded text-sm transition ${
                selectedCategory?.id === c.id
                  ? "bg-blue-700 text-white"
                  : "bg-blue-950 hover:bg-blue-800"
              }`}
            >
              {c.item_name}
            </button>
          ))}
        </div>

        {/* ITEMS */}
        <div className="md:col-span-6 flex flex-col gap-3">
          <input
            ref={searchRef}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search items"
            className="p-3 rounded bg-black/60 border border-gray-700 text-sm md:text-base"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => addItem(item)}
                className="bg-blue-950 p-1 rounded cursor-pointer hover:bg-blue-800 transition"
              >
                <p className="text-sm md:text-base font-semibold">{item.item_name}</p>
                <p className="text-xs md:text-sm text-gray-300">
                  ₹{Number(item.item_price).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* KOT DESKTOP */}
        <div className="hidden md:block md:col-span-3 bg-black/70 p-4 rounded">
          <h2 className="font-bold mb-3 text-lg">KOT</h2>

          {kotItems.map((i) => (
            <div key={i.id} className="flex justify-between items-center mb-2">
              <span className="text-sm md:text-base">{i.name}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => dec(i)}
                  className="w-7 h-7 rounded-full bg-red-600 text-white font-bold flex items-center justify-center"
                >
                  −
                </button>
                <span className="text-sm md:text-base">{i.qty}</span>
                <button
                  onClick={() => inc(i)}
                  className="w-7 h-7 rounded-full bg-green-600 text-white font-bold flex items-center justify-center"
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <hr className="my-3 border-gray-600" />

          {/* Payment Modes */}
          <p className="text-sm font-semibold mb-2">Payment Mode</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {paymentModes.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedPaymentMode(p.name)}
                className={`cursor-pointer px-3 py-1 rounded border text-sm transition ${
                  selectedPaymentMode === p.name
                    ? "bg-blue-700 border-blue-500 text-white"
                    : "bg-black/60 border-gray-600 hover:bg-blue-800"
                }`}
              >
                {p.name}
              </div>
            ))}
          </div>
			{/* Subtotal */}
          <p className="text-sm mb-1">
            Subtotal: ₹{subTotal.toFixed(2)}
          </p>
          {/* Discount */}
          <input
            type="number"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            placeholder="Discount %"
            className="w-full p-2 mb-2 bg-black/60 border text-sm"
          />

          

          {/* Finalize Button */}
          <button
            disabled={processing}
            onClick={finalize}
            className="w-full bg-blue-700 p-3 rounded font-bold"
          >
            Finalize & Pay ₹{finalAmount.toFixed(2)}
          </button>
        </div>

        {/* MOBILE CART BAR */}
        {kotItems.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 md:hidden bg-black/90 p-3">
            <button
              onClick={() => setShowKotDetails(true)}
              className="w-full bg-blue-700 py-3 rounded font-bold"
            >
              View Order ₹{finalAmount.toFixed(2)}
            </button>
          </div>
        )}

        {/* MOBILE KOT PANEL */}
        {showKotDetails && (
          <div className="fixed inset-0 bg-black/80 z-50 flex flex-col md:hidden">
            <div className="bg-gray-900 rounded-t-2xl p-4 max-h-[85vh] overflow-y-auto">
              <div className="flex justify-between mb-3">
                <h2 className="font-bold text-lg">Order</h2>
                <button onClick={() => setShowKotDetails(false)}>✕</button>
              </div>

              {kotItems.map((i) => (
                <div key={i.id} className="flex justify-between mb-2">
                  <span className="text-sm md:text-base">{i.name}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => dec(i)}
                      className="w-7 h-7 rounded-full bg-red-600 text-white font-bold flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="text-sm md:text-base">{i.qty}</span>
                    <button
                      onClick={() => inc(i)}
                      className="w-7 h-7 rounded-full bg-green-600 text-white font-bold flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <hr className="my-3 border-gray-600" />

              {/* Payment Modes */}
              <p className="text-sm font-semibold mb-2">Payment Mode</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {paymentModes.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPaymentMode(p.name)}
                    className={`cursor-pointer px-3 py-1 rounded border text-sm transition ${
                      selectedPaymentMode === p.name
                        ? "bg-blue-700 border-blue-500 text-white"
                        : "bg-black/60 border-gray-600 hover:bg-blue-800"
                    }`}
                  >
                    {p.name}
                  </div>
                ))}
              </div>

              {/* Discount */}
              <input
                type="number"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                placeholder="Discount %"
                className="w-full p-2 mb-2 bg-black/60 border text-sm"
              />

              <p className="text-sm mb-2">Subtotal: ₹{subTotal.toFixed(2)}</p>
              <p className="text-sm mb-2">
                Discount: ₹{discountAmt.toFixed(2)}
              </p>

              <button
                onClick={finalize}
                className="w-full bg-blue-700 p-3 rounded font-bold mt-3"
              >
                Finalize & Pay ₹{finalAmount.toFixed(2)}
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Orders;
