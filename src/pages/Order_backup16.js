import React, { useState, useEffect, useRef } from "react";
import { API_BASE } from "../api/config";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// ─── Styled Alert Popup ───────────────────────────────────────────────────────
function AlertPopup({ message, onClose, themeClasses }) {
  const isDark = themeClasses?.pageBg?.includes("bg-black");
  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden`}
        style={{
          background: isDark
            ? "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)"
            : "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
          border: isDark ? "1px solid #f97316" : "1px solid #fed7aa",
        }}
      >
        {/* Header strip */}
        <div
          style={{
            background: "linear-gradient(90deg, #f97316 0%, #ea580c 100%)",
            padding: "12px 20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <span style={{ fontSize: "22px" }}>⚠️</span>
          <span
            style={{
              color: "#fff",
              fontWeight: 900,
              fontSize: "15px",
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Action Required
          </span>
        </div>

        {/* Body */}
        <div style={{ padding: "24px 24px 20px" }}>
          <p
            style={{
              color: isDark ? "#f1f5f9" : "#1e293b",
              fontWeight: 700,
              fontSize: "15px",
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {message}
          </p>
        </div>

        {/* Footer */}
        <div style={{ padding: "0 24px 20px", display: "flex", justifyContent: "flex-end" }}>
          <button
            onClick={onClose}
            style={{
              background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              padding: "10px 32px",
              fontWeight: 900,
              fontSize: "14px",
              cursor: "pointer",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              boxShadow: "0 4px 15px rgba(249,115,22,0.4)",
              transition: "transform 0.1s",
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.96)")}
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            OK, Got it
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Sweet Shop Weight Popup ──────────────────────────────────────────────────
function WeightPopup({ item, onAdd, onClose, themeClasses }) {
  const QUICK_WEIGHTS = [
    { label: "50g", grams: 50 },
    { label: "100g", grams: 100 },
    { label: "250g", grams: 250 },
    { label: "500g", grams: 500 },
    { label: "1Kg", grams: 1000 },
  ];

  const [customGrams, setCustomGrams] = useState("");
  const [pieces, setPieces] = useState("");
  const [qty, setQty] = useState(1);
  const [selectedQuick, setSelectedQuick] = useState(null);

  // ── NEW: accumulated weight selections (for multi-select like 1kg + 500g = 1.5kg)
  const [accumulatedGrams, setAccumulatedGrams] = useState(0);

  const kgPrice =
    item.item_price_per_kg && Number(item.item_price_per_kg) > 0
      ? Number(item.item_price_per_kg)
      : Number(item.item_price);

  const itemPrice = Number(item.item_price);

  // gramsValue = accumulatedGrams (from quick buttons) OR customGrams typed
  let gramsValue = 0;
  if (customGrams !== "") {
    gramsValue = parseFloat(customGrams) || 0;
  } else {
    gramsValue = accumulatedGrams;
  }

  const piecesCalc = pieces !== "" ? parseFloat(pieces) || 0 : 0;

  let unitPrice = 0;
  if (piecesCalc > 0 && gramsValue === 0) {
    unitPrice = piecesCalc * itemPrice;
  } else if (gramsValue > 0 && piecesCalc === 0) {
    unitPrice = (gramsValue * kgPrice) / 1000;
  }

  let totalPrice = 0;
  if (piecesCalc > 0 && gramsValue === 0) {
    totalPrice = piecesCalc * itemPrice * qty;
  } else if (gramsValue > 0 && piecesCalc === 0) {
    totalPrice = unitPrice * qty;
  }

  // ── ACCUMULATE: clicking same or different quick-weight buttons adds up
  const handleQuick = (grams) => {
    setCustomGrams("");
    setPieces("");
    setAccumulatedGrams((prev) => prev + grams);
    setSelectedQuick(grams); // just for visual highlight of last clicked
  };

  // ── Reset accumulated grams
  const handleResetGrams = () => {
    setAccumulatedGrams(0);
    setSelectedQuick(null);
    setCustomGrams("");
  };

  const handleCustomGrams = (val) => {
    setCustomGrams(val);
    setAccumulatedGrams(0);
    setSelectedQuick(null);
    setPieces("");
  };

  const handlePieceChange = (val) => {
    setPieces(val);
    setSelectedQuick(null);
    setCustomGrams("");
    setAccumulatedGrams(0);
  };

  const handleNumberPadClick = (num) => {
    const newPieces = pieces + num.toString();
    setPieces(newPieces);
    setSelectedQuick(null);
    setCustomGrams("");
    setAccumulatedGrams(0);
  };

  const handleClearPieces = () => {
    setPieces("");
  };

  const handleBackspace = () => {
    if (pieces.length > 0) {
      setPieces(pieces.slice(0, -1));
    }
  };

  const handleAdd = () => {
    if (gramsValue <= 0 && piecesCalc <= 0) {
      return alert("Enter weight OR pieces");
    }

   const label =
  gramsValue >= 1000
    ? `${(gramsValue / 1000).toFixed(
        gramsValue % 1000 === 0 ? 0 : 1
      )}kg`
    : `${gramsValue}g`;


    onAdd({
      id: `${item.id}_${Date.now()}`,
      // Store clean name separately for display — name used in KOT panel will be rebuilt by inc/dec
      item_base_name: item.item_name,
      name:
        piecesCalc > 0
          ? `${item.item_name} - ₹${Number(item.item_price).toFixed(2)} × ${piecesCalc} = ₹${(piecesCalc * itemPrice).toFixed(2)}`
          : `${item.item_name} - ₹${unitPrice.toFixed(2)} (${label})`,
      price: piecesCalc > 0 ? itemPrice.toFixed(2) : (unitPrice / qty).toFixed(2),
      qty: piecesCalc > 0 ? piecesCalc * qty : qty,
      grams: gramsValue,
      pieces: piecesCalc,
      base_grams: gramsValue || 0,
      base_pieces: piecesCalc || 1,
      item_uom: piecesCalc > 0 ? "PCS" : "GRAM",
      item_grams: gramsValue || 0,
      item_tax: Number(item.item_tax || 0),
      item_price: piecesCalc > 0 ? itemPrice : (unitPrice / qty),
      // Store unit price per gram for kg items so inc/dec can recalculate
      price_per_gram: gramsValue > 0 ? kgPrice / 1000 : 0,
      // Store per-piece price for PCS items
      price_per_piece: piecesCalc > 0 ? itemPrice : 0,
    });

    onClose();
  };

  const isDark = themeClasses.pageBg.includes("bg-black");

  const popupBg = isDark
    ? "bg-gray-900 text-white border border-gray-700"
    : "bg-white text-gray-900 border border-gray-200";
  const inputStyle = isDark
    ? "bg-gray-800 border-gray-600 text-white"
    : "bg-gray-100 border-gray-300 text-gray-900";
  const quickBtnBase = isDark
    ? "border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
    : "border-gray-300 bg-gray-100 text-gray-800 hover:bg-gray-200";
  const quickBtnActive = "bg-orange-500 border-orange-600 text-white scale-105";
  const rowStyle = isDark ? "bg-gray-800 border-gray-700" : "bg-gray-50 border-gray-200";
  const numBtnStyle = isDark
    ? "bg-gray-800 border-gray-600 text-white hover:bg-gray-700 active:scale-95"
    : "bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 active:scale-95";

  // Display accumulated label
 const accLabel =
  accumulatedGrams >= 1000
    ? `${(accumulatedGrams / 1000).toFixed(
        accumulatedGrams % 1000 === 0 ? 0 : 1
      )}kg`
    : accumulatedGrams > 0
    ? `${accumulatedGrams}g`
    : "";


  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-2">
      <div className={`w-full max-w-lg rounded-2xl shadow-2xl p-4 ${popupBg} flex flex-col`} style={{ maxHeight: "96vh" }}>

        {/* ── Header ── */}
        <div className="flex justify-between items-center mb-3 flex-shrink-0">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-500">Loose Item</p>
            <h2 className="text-xl font-black leading-tight">{item.item_name}</h2>
            <p className="text-sm font-semibold text-green-500">₹{kgPrice.toFixed(2)} / kg &nbsp;|&nbsp; ₹{itemPrice.toFixed(2)} / pc</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-red-600 text-white font-bold flex items-center justify-center text-base hover:bg-red-700 transition flex-shrink-0 ml-2"
          >✕</button>
        </div>

        {/* ── ROW 1: Quick Weight Buttons ── */}
        <div className="flex-shrink-0 mb-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-bold uppercase tracking-widest opacity-60">Quick Weight (Tap to Add)</p>
            {accumulatedGrams > 0 && (
              <button
                onClick={handleResetGrams}
                className="text-xs font-bold text-red-500 hover:text-red-700 underline"
              >
                Reset ({accLabel})
              </button>
            )}
          </div>
          {/* Accumulated badge */}
          {accumulatedGrams > 0 && (
            <div className={`mb-1 px-3 py-1 rounded-lg text-xs font-black text-center ${isDark ? "bg-orange-900 text-orange-300" : "bg-orange-100 text-orange-700"}`}>
              ⚖️ Total Selected: <span className="text-orange-500">{accLabel}</span>
              &nbsp;— tap more buttons to add more
            </div>
          )}
          <div className="flex gap-1">
            {QUICK_WEIGHTS.map((w) => (
              <button
                key={w.grams}
                onClick={() => handleQuick(w.grams)}
                className={`flex-1 py-2 rounded-lg border-2 font-bold text-xs transition transform ${
                  selectedQuick === w.grams && accumulatedGrams > 0 ? quickBtnActive : quickBtnBase
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── ROW 2: Custom Grams + Pieces Input ── */}
        <div className="flex gap-2 mb-2 flex-shrink-0">
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-60">Custom Grams</p>
            <input
              type="number"
              placeholder="e.g. 150"
              value={customGrams}
              onChange={(e) => handleCustomGrams(e.target.value)}
              className={`w-full text-center text-sm rounded-lg border-2 px-2 py-2 font-bold ${inputStyle}`}
            />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-60">Pieces</p>
            <input
              type="text"
              placeholder="0"
              value={pieces}
              onChange={(e) => handlePieceChange(e.target.value)}
              className={`w-full text-center text-sm rounded-lg border-2 px-2 py-2 font-bold ${inputStyle}`}
            />
          </div>
        </div>

        {/* ── ROW 3: Number Pad ── */}
        <div className="flex-shrink-0 mb-2">
          <p className="text-xs font-bold uppercase tracking-widest mb-1 opacity-60">Number Pad (Pieces)</p>
          <div className="grid grid-cols-11 gap-1">
            {[0,1,2,3,4,5,6,7,8,9].map((num) => (
              <button
                key={num}
                onClick={() => handleNumberPadClick(num)}
                className={`py-2 rounded-lg border-2 font-bold text-sm transition transform ${numBtnStyle}`}
              >
                {num}
              </button>
            ))}
            <button
              onClick={handleBackspace}
              className={`py-2 rounded-lg border-2 font-bold text-xs transition transform ${
                isDark
                  ? "bg-yellow-700 border-yellow-800 text-white hover:bg-yellow-600"
                  : "bg-yellow-500 border-yellow-600 text-white hover:bg-yellow-600"
              }`}
            >
              ←
            </button>
          </div>
          <button
            onClick={handleClearPieces}
            className={`w-full mt-1 py-1 rounded-lg border-2 font-bold text-xs transition transform ${
              isDark
                ? "bg-red-700 border-red-800 text-white hover:bg-red-600"
                : "bg-red-500 border-red-600 text-white hover:bg-red-600"
            }`}
          >
            Clear Pieces
          </button>
        </div>

        {/* ── ROW 4: Summary Table ── */}
        <div className={`rounded-lg border-2 mb-2 overflow-hidden flex-shrink-0 ${rowStyle}`}>
          <div className="grid grid-cols-5 text-xs font-black uppercase tracking-wider opacity-60 px-2 py-1 border-b border-gray-300/30">
            <span>Item</span>
            <span className="text-center">Price</span>
            <span className="text-center">Grams</span>
            <span className="text-center">Pcs</span>
            <span className="text-right">Total</span>
          </div>
          <div className="grid grid-cols-5 items-center gap-1 px-2 py-1 text-xs">
            <span className="font-bold truncate">{item.item_name}</span>
            <span className="text-center font-bold text-green-500">
              {piecesCalc > 0 && gramsValue === 0
                ? `₹${itemPrice.toFixed(2)}`
                : gramsValue > 0
                ? `₹${unitPrice.toFixed(2)}`
                : "—"}
            </span>
            <span className="text-center font-bold">
              {gramsValue > 0 ? `${gramsValue}g` : "—"}
            </span>
            <span className="text-center font-bold">
              {piecesCalc > 0 ? `${parseInt(piecesCalc)}` : "—"}
            </span>
            <span className="text-right font-black text-orange-500">
              {totalPrice > 0 ? `₹${totalPrice.toFixed(2)}` : "—"}
            </span>
          </div>
        </div>

        {/* ── ROW 5: Calc summary + Qty ── */}
        <div className="flex gap-2 mb-3 flex-shrink-0 items-center">
          <div className={`flex-1 rounded-lg px-2 py-1 text-xs font-bold ${isDark ? "bg-gray-800" : "bg-orange-50"}`}>
            {(gramsValue > 0 || piecesCalc > 0) ? (
              piecesCalc > 0 && gramsValue === 0 ? (
                <p>
                  {parseInt(piecesCalc)} pcs × ₹{itemPrice.toFixed(2)} =
                  <span className="text-orange-500 font-black"> ₹{(piecesCalc * itemPrice).toFixed(2)}</span>
                  {qty > 1 && <span className="text-green-500"> × {qty} = ₹{totalPrice.toFixed(2)}</span>}
                </p>
              ) : (
                <p>
                  {gramsValue}g × ₹{kgPrice.toFixed(2)}/kg = <span className="text-orange-500 font-black">₹{unitPrice.toFixed(2)}</span>
                  {qty > 1 && <span className="text-green-500"> × {qty} = ₹{totalPrice.toFixed(2)}</span>}
                </p>
              )
            ) : (
              <p className="opacity-50">Select weight or pieces</p>
            )}
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="font-bold text-xs">Qty:</span>
            <button
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="w-6 h-6 rounded-md bg-red-600 text-white text-xs font-bold flex items-center justify-center hover:bg-red-700"
            >−</button>
            <span className="text-sm font-black w-4 text-center">{qty}</span>
            <button
              onClick={() => setQty(qty + 1)}
              className="w-6 h-6 rounded-md bg-green-600 text-white text-xs font-bold flex items-center justify-center hover:bg-green-700"
            >+</button>
          </div>
        </div>

        {/* ── Add Button ── */}
        <button
          onClick={handleAdd}
          disabled={gramsValue <= 0 && piecesCalc <= 0}
          className={`w-full py-3 rounded-lg font-black text-sm transition transform flex-shrink-0 ${
            gramsValue > 0 || piecesCalc > 0
              ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg hover:shadow-xl hover:scale-105"
              : "bg-gray-400 text-gray-200 cursor-not-allowed"
          }`}
        >
          {gramsValue > 0 || piecesCalc > 0
            ? `✓ Add — ₹${totalPrice.toFixed(2)}`
            : "Select Weight OR Pieces"}
        </button>
      </div>
    </div>
  );
}

// ─── Main Orders Component ────────────────────────────────────────────────────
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
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isParcel, setIsParcel] = useState(0);
  const [theme, setTheme] = useState("light");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [whatsappSms, setWhatsappSms] = useState(false);

  const [weightPopupItem, setWeightPopupItem] = useState(null);
  const [looseMode, setLooseMode] = useState(false);

  // ── NEW: styled alert popup state
  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  const showAlertPopup = (msg) => {
    setAlertMessage(msg);
    setShowAlert(true);
  };

  const orderRef = Date.now().toString();

  const themeClasses =
    theme === "light"
      ? {
          pageBg: "bg-gray-100 text-gray-900 font-bold",
          menuBg: "bg-white/80 font-bold",
          itemBg: "bg-gray-300 hover:bg-gray-400 font-bold",
          itemText: "text-black font-bold",
          selectedCategory: "bg-orange-500 text-black font-bold",
          kotBg: "bg-white/80 font-bold",
          inputBg: "bg-white/60 border-gray-400 text-gray-900 font-bold",
          buttonBg: "bg-gray-600 text-white font-bold",
          paymentActive: "bg-gray-600 border-gray-500 text-white font-bold",
          paymentInactive:
            "bg-white/60 border-gray-400 hover:bg-gray-300 text-gray-900 font-bold",
        }
      : {
          pageBg: "bg-black text-white font-bold",
          menuBg: "bg-black/70 font-bold",
          itemBg: "bg-blue-950 hover:bg-blue-800 font-bold",
          itemText: "text-white font-bold",
          selectedCategory: "bg-orange-500 text-black font-bold",
          kotBg: "bg-black/70 font-bold",
          inputBg: "bg-black/60 border-gray-700 text-white font-bold",
          buttonBg: "bg-blue-700 text-white font-bold",
          paymentActive: "bg-blue-700 border-blue-500 text-white font-bold",
          paymentInactive:
            "bg-black/60 border-gray-600 hover:bg-blue-800 text-white font-bold",
        };

  const safeFetch = async (url) => {
    try {
      const res = await fetch(url);
      const text = await res.text();
      return text ? JSON.parse(text) : [];
    } catch {
      return [];
    }
  };

  const fetchTables = async () => {
    try {
      const res = await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=get_active_table&transac=get&condition=get_status_active_tables&branch=${branch}`,
      );
      const data = await res.json();

      const mappedTables = data.map((t, idx) => ({
        id: idx + 1,
        name: t.table_name,
        seats: 4,
        status: t.table_booked_status === "1" ? "Occupied" : "Available",
      }));

      setTables(mappedTables);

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

  useEffect(() => {
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=groups&transac=get&branch=${branch}`,
    ).then(setCategories);
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=items&transac=get&branch=${branch}`,
    ).then(setItems);
    safeFetch(
      `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=payment_modes&transac=get`,
    ).then((data) => {
      setPaymentModes(data);
      if (data.length) setSelectedPaymentMode(data[0].name);
    });
  }, [branch]);

  useEffect(() => {
    searchRef.current?.focus();
  }, [selectedCategory]);

  const filteredItems = searchTerm
    ? items.filter((i) =>
        i.item_name.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : selectedCategory
      ? items.filter((i) => i.group === selectedCategory.item_name)
      : items;

  const addItem = (item) => {
    setSelectedItemId(item.id);
    if (item.item_unit_type === "kg" || item.item_unit_type === "both") {
      setWeightPopupItem(item);
      return;
    }

    const exist = kotItems.find((i) => i.id === item.id);
    if (exist) {
      setKotItems(
        kotItems.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)),
      );
    } else {
      setKotItems([
        ...kotItems,
        {
          id: item.id,
          item_base_name: item.item_name,
          name: item.item_name,
          price: item.item_price,
          qty: 1,
          item_tax: Number(item.item_tax || 0),
          item_uom: "PCS",
          item_grams: 0,
          price_per_piece: Number(item.item_price),
          price_per_gram: 0,
          base_pieces: 1,
          base_grams: 0,
        },
      ]);
    }
    setSearchTerm("");
    if (searchRef.current) searchRef.current.focus();
  };

  const handleWeightAdd = (weightItem) => {
    setKotItems((prev) => {
      // check same item already exists
      const existingItem = prev.find(
        (i) =>
          i.name.split(" - ")[0] === weightItem.name.split(" - ")[0] &&
          i.item_uom === weightItem.item_uom
      );

      // if same item exists -> increase qty
      if (existingItem) {
        return prev.map((i) => {
          if (
            i.name.split(" - ")[0] === weightItem.name.split(" - ")[0] &&
            i.item_uom === weightItem.item_uom
          ) {
            const newQty = Number(i.qty || 0) + Number(weightItem.qty || 0);

            if (i.item_uom === "PCS") {
              const pricePerPiece = Number(i.price_per_piece || i.price || 0);
              const totalPieces = newQty;
              const totalAmount = pricePerPiece * totalPieces;
              return {
                ...i,
                qty: newQty,
name:
  `${i.item_base_name || i.name.split(" - ")[0]}\n` +
  `${totalPieces} × ₹${pricePerPiece.toFixed(2)} = ₹${totalAmount.toFixed(2)}`,
              };
            } else {
              // GRAM — accumulate grams
              const totalGrams = Number(i.item_grams || 0) + Number(weightItem.item_grams || 0);
              const pricePerGram = Number(i.price_per_gram || weightItem.price_per_gram || 0);
              const totalAmount = totalGrams * pricePerGram;
              const displayWeight =
                totalGrams >= 1000
                  ? `${(totalGrams / 1000).toFixed(totalGrams % 1000 === 0 ? 0 : 1)}kg`
                  : `${totalGrams}g`;
         const kgRate = pricePerGram * 1000;

return {
  ...i,
  qty: newQty,
  item_grams: totalGrams,
  price: totalAmount,
name:
  `${i.item_base_name || i.name.split(" - ")[0]}\n` +
  `${displayWeight} × ₹${kgRate.toFixed(2)}/kg = ₹${totalAmount.toFixed(2)}`,

};


            }
          }
          return i;
        });
      }

      // otherwise add new row
      return [
        ...prev,
        {
          ...weightItem,
          qty: weightItem.qty || 1,
        },
      ];
    });

    setSearchTerm("");
    if (searchRef.current) searchRef.current.focus();
  };

  // ── INC: increase qty by 1, recalculate display name and total
  const inc = (i) =>
    setKotItems(
      kotItems.map((x) => {
        if (x.id !== i.id) return x;

        const newQty = x.qty + 1;
        const baseName = x.item_base_name || x.name.split(" - ")[0];

        if (x.item_uom === "PCS") {
          // For regular PCS items (non-weight-popup): price IS the per-piece price
          // For weight-popup PCS items: price_per_piece is stored
          const pricePerPiece = Number(x.price_per_piece || x.price || 0);
          const totalAmount = pricePerPiece * newQty;
          return {
            ...x,
            qty: newQty,
name:
  `${baseName}\n` +
  `${newQty} × ₹${pricePerPiece.toFixed(2)} = ₹${totalAmount.toFixed(2)}`,
          };
        }

        // GRAM/KG item — each qty unit = base_grams
        const baseGrams = Number(x.base_grams || x.item_grams || 0);
        const totalGrams = baseGrams * newQty;
        const pricePerGram = Number(x.price_per_gram || 0);
        const totalAmount = totalGrams * pricePerGram;
        const displayWeight =
          totalGrams >= 1000
            ? `${(totalGrams / 1000).toFixed(totalGrams % 1000 === 0 ? 0 : 1)}kg`
            : `${totalGrams}g`;

       const kgRate = pricePerGram * 1000;

return {
  ...x,
  qty: newQty,
 name:
  `${baseName}\n` +
  `${displayWeight} × ₹${kgRate.toFixed(2)}/kg = ₹${totalAmount.toFixed(2)}`,

};

      }),
    );

  // ── DEC: decrease qty by 1, recalculate display name and total
  const dec = (i) =>
    setKotItems(
      kotItems
        .map((x) => {
          if (x.id !== i.id) return x;

          const newQty = x.qty - 1;
          if (newQty <= 0) return null;

          const baseName = x.item_base_name || x.name.split(" - ")[0];

          if (x.item_uom === "PCS") {
            const pricePerPiece = Number(x.price_per_piece || x.price || 0);
            const totalAmount = pricePerPiece * newQty;
            return {
              ...x,
              qty: newQty,
name:
  `${baseName}\n` +
  `${newQty} × ₹${pricePerPiece.toFixed(2)} = ₹${totalAmount.toFixed(2)}`,
            };
          }

          // GRAM/KG item
          const baseGrams = Number(x.base_grams || x.item_grams || 0);
          const totalGrams = baseGrams * newQty;
          const pricePerGram = Number(x.price_per_gram || 0);
          const totalAmount = totalGrams * pricePerGram;
          const displayWeight =
            totalGrams >= 1000
              ? `${(totalGrams / 1000).toFixed(totalGrams % 1000 === 0 ? 0 : 1)}kg`
              : `${totalGrams}g`;

       const kgRate = pricePerGram * 1000;

return {
  ...x,
  qty: newQty,
 name:
  `${baseName}\n` +
  `${displayWeight} × ₹${kgRate.toFixed(2)}/kg = ₹${totalAmount.toFixed(2)}`,
  
};

        })
        .filter(Boolean),
    );

  // ── Subtotal: for PCS use price_per_piece * qty, for GRAM use price_per_gram * base_grams * qty
  const subTotal = kotItems.reduce((a, i) => {
    if (i.item_uom === "PCS") {
      return a + Number(i.price_per_piece || i.price || 0) * Number(i.qty || 0);
    } else {
      const baseGrams = Number(i.base_grams || i.item_grams || 0);
      const pricePerGram = Number(i.price_per_gram || 0);
      return a + baseGrams * pricePerGram * Number(i.qty || 0);
    }
  }, 0);

  const discountAmt = discountPercent ? (subTotal * discountPercent) / 100 : 0;
  const finalAmount = subTotal - discountAmt;

const finalize = async (paymentState = {}) => {
      let finalTableName = selectedTable?.name;

    if (isParcel === 1) {
      const diningTable =
        tables.find((t) => t.name.toLowerCase().includes("take")) ||
        selectedTable;
      finalTableName = diningTable?.name;
    }

    if (isParcel === 2) {
      const retailTable =
        tables.find((t) => t.name.toLowerCase().includes("retail")) ||
        selectedTable;
      finalTableName = retailTable?.name;
    }

    if (!kotItems.length) {
      showAlertPopup("Please add at least one item to the order.");
      return;
    }
    if (!selectedTable) {
      showAlertPopup("Please select a table before proceeding.");
      return;
    }
    if (isParcel === 0) {
      showAlertPopup("Please select Dining Order or Retail Sale before finalizing.");
      return;
    }

    setProcessing(true);

    try {
      // Build normalized kot items for API and checkout
      const normalizedForApi = kotItems.map((i) => {
        const baseName = i.item_base_name || i.name.split(" - ")[0];
        let itemPrice, itemQty, displayName;

        if (i.item_uom === "PCS") {
          const pricePerPiece = Number(i.price_per_piece || i.price || 0);
          itemPrice = pricePerPiece;
          itemQty = Number(i.qty || 0);
const totalAmount = pricePerPiece * itemQty;

displayName =
  `${baseName}|PCS|${itemQty}|${pricePerPiece.toFixed(2)}|${totalAmount.toFixed(2)}`;
        } else {
          const baseGrams = Number(i.base_grams || i.item_grams || 0);
          const pricePerGram = Number(i.price_per_gram || 0);
          const totalGrams = baseGrams * Number(i.qty || 1);
          const totalAmount = totalGrams * pricePerGram;
          const displayWeight =
            totalGrams >= 1000
              ? `${(totalGrams / 1000).toFixed(totalGrams % 1000 === 0 ? 0 : 1)}kg`
              : `${totalGrams}g`;
          itemPrice = totalAmount;
          itemQty = Number(i.qty || 1);
const kgRate = pricePerGram * 1000;

displayName =
  `${baseName}|KG|${displayWeight}|${kgRate.toFixed(2)}|${totalAmount.toFixed(2)}`;

        }

        return {
          item_name: displayName,
          item_qty: itemQty,
          item_price: itemPrice,
          item_uom: i.item_uom || "PCS",
          item_grams: i.item_uom === "GRAM" ? Number(i.base_grams || i.item_grams || 0) * itemQty : 0,
          item_tax: i.item_tax || 0,
          payment_mode: selectedPaymentMode,
          invoice_disc_per: discountPercent,
          branch,
          table_name: finalTableName,
          is_parcel: isParcel,
          customerName: customerName,
          customerMobile: customerMobile,
          payment_mode: paymentState.payment_mode || "Cash",
payment_mode_type: paymentState.payment_mode_type || "cash",
cash: paymentState.cash ?? finalAmount,
online_mode: paymentState.online_mode || "",
online_cash: paymentState.online_cash ?? 0,
paid_amount: paymentState.paid_amount ?? finalAmount,
        };
      });

      await fetch(
        `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=insert_kot&username=${username}&branch=${branch}&order_ref=${orderRef}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(normalizedForApi),
        },
      );

      const normalizedKotItems = normalizedForApi.map((i) => ({
        item_name: i.item_name,
        item_qty: i.item_qty,
        item_price: i.item_price,
        total_amount: Number(i.item_qty) * Number(i.item_price),
        item_uom: i.item_uom || "PCS",
        item_grams: i.item_grams || 0,
        item_tax: i.item_tax || 0,
      }));

    navigate("/checkout", {
  state: {
    tableName: finalTableName,
    orderRef,
    autoPrint: true,
    isParcel,
    customerName: customerName,
    customerMobile: customerMobile,
    sendWhatsapp: whatsappSms,
    kotItems: normalizedKotItems,
    discountPercent: discountPercent,
    selectedPaymentMode: paymentState.payment_mode || "Cash",
    payment_mode: paymentState.payment_mode || "Cash",
    payment_mode_type: paymentState.payment_mode_type || "cash",
    cash: paymentState.cash ?? finalAmount,
    online_mode: paymentState.online_mode || "",
    online_cash: paymentState.online_cash ?? 0,
    paid_amount: paymentState.paid_amount ?? finalAmount,
  },
});

    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };

  const selectTableByOrderType = (type) => {
    if (!tables.length) return;
    if (type === 1) {
      const diningTable =
        tables.find((t) => t.name.toLowerCase().includes("take")) ||
        tables.find((t) => t.status === "Available");
      if (diningTable) setSelectedTable(diningTable);
    }
    if (type === 2) {
      const retailTable =
        tables.find((t) => t.name.toLowerCase().includes("retail")) ||
        tables.find((t) => t.name.toLowerCase().includes("sale"));
      if (retailTable) setSelectedTable(retailTable);
    }
  };

  // ─── KOT Panel ──────────────────────────────────────────────────────────────
 // ─── KOT Panel ──────────────────────────────────────────────────────────────
  const KotPanel = () => {
    const ONLINE_OPTIONS = [
      { label: "PhonePe", value: "PhonePe" },
      { label: "GPay", value: "GPay" },
      { label: "Paytm", value: "Paytm" },
      { label: "UPI", value: "UPI" },
      { label: "Card", value: "Card" },
      { label: "NetBanking", value: "NetBanking" },
    ];

    const isDark = themeClasses.pageBg.includes("bg-black");

    // payment_mode_type: "cash" | "online" | "split"
    const [payType, setPayType] = React.useState("cash");
    const [onlineMode, setOnlineMode] = React.useState("PhonePe");
    const [cashAmt, setCashAmt] = React.useState("");
    const [onlineAmt, setOnlineAmt] = React.useState("");

    // Auto-fill remaining when one side is typed (split mode)
    const handleCashInput = (val) => {
      setCashAmt(val);
      const c = parseFloat(val) || 0;
      const remaining = Math.max(0, finalAmount - c);
      setOnlineAmt(remaining > 0 ? remaining.toFixed(2) : "");
    };

    const handleOnlineInput = (val) => {
      setOnlineAmt(val);
      const o = parseFloat(val) || 0;
      const remaining = Math.max(0, finalAmount - o);
      setCashAmt(remaining > 0 ? remaining.toFixed(2) : "");
    };

    // Build payment info for finalize
    const getPaymentState = () => {
      if (payType === "cash") {
        return {
          payment_mode: "Cash",
          payment_mode_type: "cash",
          cash: finalAmount,
          online_mode: "",
          online_cash: 0,
          paid_amount: finalAmount,
        };
      }
      if (payType === "online") {
        return {
          payment_mode: onlineMode,
          payment_mode_type: "online",
          cash: 0,
          online_mode: onlineMode,
          online_cash: finalAmount,
          paid_amount: finalAmount,
        };
      }
      // split
      const c = parseFloat(cashAmt) || 0;
      const o = parseFloat(onlineAmt) || 0;
      return {
        payment_mode: `Cash + ${onlineMode}`,
        payment_mode_type: "split",
        cash: c,
        online_mode: onlineMode,
        online_cash: o,
        paid_amount: c + o,
      };
    };

    const payState = getPaymentState();

    const tabBase = `flex-1 py-2 rounded-lg text-xs font-black border-2 transition-all`;
    const tabActive = isDark
      ? "border-orange-500 bg-orange-500 text-white"
      : "border-orange-500 bg-orange-500 text-white";
    const tabInactive = isDark
      ? "border-gray-600 bg-gray-800 text-gray-300 hover:bg-gray-700"
      : "border-gray-300 bg-white text-gray-600 hover:bg-gray-100";

    const dropdownStyle = {
      width: "100%",
      padding: "8px 12px",
      borderRadius: "10px",
      border: isDark ? "2px solid #4b5563" : "2px solid #d1d5db",
      background: isDark ? "#1f2937" : "#f9fafb",
      color: isDark ? "#f9fafb" : "#111827",
      fontWeight: 700,
      fontSize: "13px",
      appearance: "none",
      WebkitAppearance: "none",
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23f97316' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
      backgroundRepeat: "no-repeat",
      backgroundPosition: "right 10px center",
      paddingRight: "36px",
      cursor: "pointer",
      outline: "none",
    };

    const inputStyle2 = {
      width: "100%",
      padding: "8px 12px",
      borderRadius: "10px",
      border: isDark ? "2px solid #4b5563" : "2px solid #d1d5db",
      background: isDark ? "#1f2937" : "#f9fafb",
      color: isDark ? "#f9fafb" : "#111827",
      fontWeight: 700,
      fontSize: "14px",
      boxSizing: "border-box",
    };

    const sectionCard = {
      borderRadius: "12px",
      border: isDark ? "1.5px solid #374151" : "1.5px solid #e5e7eb",
      background: isDark ? "#111827" : "#f8fafc",
      padding: "12px",
      marginBottom: "12px",
    };

    return (
      <>
        <h2 className="font-bold mb-3 text-lg">KOT</h2>

        {kotItems.map((i) => (
          <div key={i.id} className="flex justify-between items-center mb-2 font-bold">
            <span className="text-sm md:text-base font-bold">{i.name}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => dec(i)}
                className="w-7 h-7 rounded-full bg-red-600 text-white font-bold flex items-center justify-center"
              >−</button>
              <span className="text-sm md:text-base font-bold">{i.qty}</span>
              <button
                onClick={() => inc(i)}
                className="w-7 h-7 rounded-full bg-green-600 text-white font-bold flex items-center justify-center"
              >+</button>
            </div>
          </div>
        ))}

        <hr className="my-3 border-gray-600" />

        {/* Order Type */}
        <div className="mb-4 space-y-2">
          <button
            onClick={() => { setIsParcel(1); selectTableByOrderType(1); }}
            className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
              isParcel === 1
                ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white border-2 border-purple-700 shadow-lg scale-105"
                : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
            }`}
          >Dinning</button>
          <button
            onClick={() => { setIsParcel(2); selectTableByOrderType(2); }}
            className={`w-full py-3 px-3 rounded font-bold text-sm transition transform ${
              isParcel === 2
                ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-2 border-green-700 shadow-lg scale-105"
                : "bg-gray-400 text-white border-2 border-gray-500 hover:bg-gray-500"
            }`}
          >Retail Sale</button>
        </div>

        {/* ── PAYMENT SECTION ── */}
        <div style={sectionCard}>
          <p style={{
            fontSize: "11px",
            fontWeight: 900,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#f97316",
            marginBottom: "10px",
          }}>Payment Mode</p>

          {/* 3-tab switcher */}
          <div className="flex gap-1 mb-3">
            {[
              { key: "cash", label: "💵 Cash" },
              { key: "online", label: "📱 Online" },
              { key: "split", label: "⚡ Split" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setPayType(t.key)}
                className={`${tabBase} ${payType === t.key ? tabActive : tabInactive}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* CASH */}
          {payType === "cash" && (
            <div style={{
              padding: "10px 12px",
              borderRadius: "10px",
              background: isDark ? "#052e16" : "#f0fdf4",
              border: "1.5px solid #16a34a",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}>
              <span style={{ fontSize: "22px" }}>💵</span>
              <div>
                <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>Cash Payment</p>
                <p style={{ margin: 0, fontSize: "18px", fontWeight: 900, color: isDark ? "#4ade80" : "#15803d" }}>
                  ₹{finalAmount.toFixed(2)}
                </p>
              </div>
            </div>
          )}

          {/* ONLINE */}
          {payType === "online" && (
            <div>
              <p style={{ fontSize: "11px", fontWeight: 700, marginBottom: "6px", color: isDark ? "#9ca3af" : "#6b7280" }}>
                Select platform
              </p>
              <div style={{ position: "relative" }}>
                <select
                  value={onlineMode}
                  onChange={(e) => setOnlineMode(e.target.value)}
                  style={dropdownStyle}
                >
                  {ONLINE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div style={{
                marginTop: "10px",
                padding: "10px 12px",
                borderRadius: "10px",
                background: isDark ? "#0c1445" : "#eff6ff",
                border: "1.5px solid #3b82f6",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}>
                <span style={{ fontSize: "22px" }}>📱</span>
                <div>
                  <p style={{ margin: 0, fontSize: "11px", fontWeight: 700, color: "#3b82f6" }}>{onlineMode}</p>
                  <p style={{ margin: 0, fontSize: "18px", fontWeight: 900, color: isDark ? "#93c5fd" : "#1d4ed8" }}>
                    ₹{finalAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SPLIT */}
          {payType === "split" && (
            <div>
              {/* Online dropdown */}
              <p style={{ fontSize: "11px", fontWeight: 700, marginBottom: "6px", color: isDark ? "#9ca3af" : "#6b7280" }}>
                Online platform
              </p>
              <div style={{ position: "relative", marginBottom: "10px" }}>
                <select
                  value={onlineMode}
                  onChange={(e) => setOnlineMode(e.target.value)}
                  style={dropdownStyle}
                >
                  {ONLINE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              {/* Two amount inputs */}
              <div className="flex gap-2 mb-2">
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "11px", fontWeight: 700, marginBottom: "4px", color: "#16a34a" }}>💵 Cash ₹</p>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={cashAmt}
                    onChange={(e) => handleCashInput(e.target.value)}
                    style={inputStyle2}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "11px", fontWeight: 700, marginBottom: "4px", color: "#3b82f6" }}>📱 {onlineMode} ₹</p>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={onlineAmt}
                    onChange={(e) => handleOnlineInput(e.target.value)}
                    style={inputStyle2}
                  />
                </div>
              </div>

              {/* Split summary */}
              <div style={{
                padding: "8px 12px",
                borderRadius: "10px",
                background: isDark ? "#1c1917" : "#fefce8",
                border: "1.5px solid #f59e0b",
                fontSize: "12px",
                fontWeight: 700,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                  <span style={{ color: "#16a34a" }}>💵 Cash</span>
                  <span>₹{(parseFloat(cashAmt) || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ color: "#3b82f6" }}>📱 {onlineMode}</span>
                  <span>₹{(parseFloat(onlineAmt) || 0).toFixed(2)}</span>
                </div>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #f59e0b",
                  paddingTop: "4px",
                  color: (parseFloat(cashAmt) || 0) + (parseFloat(onlineAmt) || 0) > finalAmount + 0.01 ? "#dc2626" : "#f59e0b",
                }}>
                  <span>Total</span>
                  <span>₹{((parseFloat(cashAmt) || 0) + (parseFloat(onlineAmt) || 0)).toFixed(2)} / ₹{finalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <p className="text-sm mb-1 font-bold">Subtotal: ₹{subTotal.toFixed(2)}</p>

        <input
          type="number"
          value={discountPercent}
          onChange={(e) => setDiscountPercent(e.target.value)}
          placeholder="Discount %"
          className={`w-full p-2 mb-2 rounded ${themeClasses.inputBg}`}
        />

        <div className="space-y-2 mb-3">
          <input
            type="text"
            placeholder="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
          />
          <input
            type="text"
            placeholder="Mobile Number"
            value={customerMobile}
            onChange={(e) => setCustomerMobile(e.target.value)}
            className={`w-full p-2 rounded text-sm ${themeClasses.inputBg}`}
          />
        </div>

        <div className="flex items-center gap-2 mb-3">
          <input
            type="checkbox"
            id="whatsappToggle"
            checked={whatsappSms}
            onChange={(e) => setWhatsappSms(e.target.checked)}
            className="w-4 h-4 cursor-pointer"
          />
          <label htmlFor="whatsappToggle" className={`text-sm font-bold ${themeClasses.itemText}`}>
            Send WhatsApp Bill?
          </label>
        </div>

        <button
          disabled={processing}
          onClick={() => {
            // Attach payment state to finalize
            const ps = getPaymentState();
            finalize(ps);
          }}
          className={`w-full p-3 rounded font-bold ${themeClasses.buttonBg}`}
        >
          Finalize & Pay ₹{finalAmount.toFixed(2)}
        </button>
      </>
    );
  };

  /* ─── UI ─────────────────────────────────────────────────────────────────── */
  return (
    <Layout>
      {/* Styled Alert Popup */}
      {showAlert && (
        <AlertPopup
          message={alertMessage}
          onClose={() => setShowAlert(false)}
          themeClasses={themeClasses}
        />
      )}

      {/* Weight Popup */}
      {weightPopupItem && (
        <WeightPopup
          item={weightPopupItem}
          onAdd={handleWeightAdd}
          onClose={() => setWeightPopupItem(null)}
          themeClasses={themeClasses}
        />
      )}

      <div className={`min-h-screen grid grid-cols-1 md:grid-cols-12 gap-3 p-3 ${themeClasses.pageBg}`}>

        {/* LEFT MENU — DESKTOP */}
        <div className={`hidden md:block md:col-span-3 p-3 rounded ${themeClasses.menuBg}`}>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="block md:hidden px-6 py-3 m-4 rounded bg-orange-500 text-white font-bold"
          >
            Switch to {theme === "light" ? "Navy Blue" : "Light"} Theme
          </button>

          <div className="mb-3">
            <button
              onClick={() => setLooseMode(!looseMode)}
              className={`w-full py-2 px-3 rounded-lg font-black text-sm border-2 transition transform ${
                looseMode
                  ? "bg-orange-500 border-orange-600 text-white scale-105 shadow-md"
                  : theme === "dark"
                    ? "bg-gray-800 border-gray-600 text-gray-300 hover:bg-gray-700"
                    : "bg-white border-gray-300 text-gray-700 hover:bg-orange-50"
              }`}
            >
              ⚖️ {looseMode ? "Loose Items: ON" : "Loose Items: OFF"}
            </button>
          </div>

          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c)}
              className={`w-full text-left px-3 py-2 mb-2 rounded text-sm transition ${
                selectedCategory?.id === c.id
                  ? themeClasses.selectedCategory
                  : themeClasses.itemBg
              }`}
            >
              {c.item_name}
            </button>
          ))}
        </div>

        {/* MOBILE MENU */}
        <div className="md:hidden">
          <div className="mb-2">
            <button
              onClick={() => setLooseMode(!looseMode)}
              className={`w-full py-2 px-3 rounded-lg font-black text-sm border-2 transition ${
                looseMode
                  ? "bg-orange-500 border-orange-600 text-white"
                  : "bg-white border-gray-300 text-gray-700"
              }`}
            >
              ⚖️ {looseMode ? "Loose Items: ON" : "Loose Items: OFF"}
            </button>
          </div>
          <div className="flex overflow-x-auto gap-2 mb-3">
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="hidden md:block px-6 py-3 m-4 rounded bg-orange-500 text-white font-bold"
            >
              Switch to {theme === "light" ? "Navy Blue" : "Light"} Theme
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c)}
                className={`flex-shrink-0 px-3 py-1 rounded text-sm transition ${
                  selectedCategory?.id === c.id
                    ? themeClasses.selectedCategory
                    : themeClasses.itemBg
                }`}
              >
                {c.item_name}
              </button>
            ))}
          </div>
        </div>

        {/* ITEMS */}
        <div className="md:col-span-6 flex flex-col gap-3">
          <div className="sticky top-0 z-10 bg-inherit">
            <div className="flex items-center gap-2">
              <input
                ref={searchRef}
                type="text"
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => addItem(item)}
                className={`p-1 rounded cursor-pointer transition relative
                  ${
                    selectedItemId === item.id
                      ? "bg-orange-500"
                      : themeClasses.itemBg
                  }`}
              >
                {(item.item_unit_type === "kg" || item.item_unit_type === "both") && (
                  <span className="absolute top-1 right-1 text-xs bg-orange-500 text-white px-1 rounded font-bold">
                    ⚖️
                  </span>
                )}

                <p className={`text-sm md:text-base font-bold ${themeClasses.itemText}`}>
                  {item.item_name}
                </p>
                <p className={`text-xs md:text-sm font-bold ${themeClasses.itemText}`}>
                  ₹{Number(
                    item.item_unit_type === "kg"
                      ? item.item_price_per_kg
                      : item.item_price
                  ).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* KOT — DESKTOP */}
        <div className={`hidden md:block md:col-span-3 p-4 rounded ${themeClasses.kotBg}`}>
          <KotPanel />
        </div>

        {/* MOBILE CART BAR */}
        {kotItems.length > 0 && (
          <div className={`fixed bottom-0 left-0 right-0 md:hidden p-3 ${themeClasses.kotBg}`}>
            <button
              onClick={() => setShowKotDetails(true)}
              className={`w-full py-3 rounded font-bold ${themeClasses.buttonBg}`}
            >
              View Order ₹{finalAmount.toFixed(2)}
            </button>
          </div>
        )}

        {/* MOBILE KOT PANEL */}
        {showKotDetails && (
          <div className="fixed inset-0 bg-black/80 z-50 flex flex-col md:hidden">
            <div className={`rounded-t-2xl p-4 max-h-[85vh] overflow-y-auto ${themeClasses.kotBg}`}>
              <div className="flex justify-between mb-3 font-bold">
                <h2 className="font-bold text-lg">Order</h2>
                <button onClick={() => setShowKotDetails(false)}>✕</button>
              </div>
              <KotPanel />
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Orders;