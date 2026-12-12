import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import { API_BASE } from "../api/config";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [clientCode, setClientCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [companyName, setCompanyName] = useState("");

  // Pre-load the last successfully verified client workspace identity code
  useEffect(() => {
    const savedCode = localStorage.getItem("sweetshop_client_code");
    if (savedCode) {
      setClientCode(savedCode);
    }
  }, []);

  // Fetch target company parameters based on active input strings
  useEffect(() => {
    if (!clientCode.trim()) return;

    const fetchCompany = async () => {
      try {
        const response = await fetch(
          `${API_BASE}?key=dzital_key&pswd=Hibujji@123&table=company&transac=get&client_code=${clientCode.trim()}`
        );
        const result = await response.json();
        if (result.status === "ok" && result.data.length > 0) {
          setCompanyName(result.data[0].company_name);
        } else {
          setCompanyName("");
        }
      } catch (err) {
        console.error("Error fetching company context metrics:", err);
      }
    };

    const delayDebounce = setTimeout(() => {
      fetchCompany();
    }, 500); // Small delay to prevent constant reloading during typing

    return () => clearTimeout(delayDebounce);
  }, [clientCode]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    
    const cleanCode = clientCode.trim();
    if (!cleanCode) {
      setError("Please enter a valid Client Code / Database Name ⚠️");
      return;
    }

    setLoading(true);

    try {
      // Direct URL query mapping to bypass severe external firewall inspection blocks
      const API_URL = `${API_BASE}?key=dzital_key&pswd=Hibujji@123&transac=check_login&client_code=${cleanCode}`;

      // Save client code right before triggering the fetch promise chain
      localStorage.setItem("sweetshop_client_code", cleanCode);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login_name: username,
          login_password: password,
          client_code: cleanCode
        }),
      });

      const result = await response.json();

      if (result.status === "ok") {
        const parsed = JSON.parse(result.data);
        const userType = parsed[0].login_type;
        const userBranch = parsed[0].branch || "";
        login(username, userType, userBranch);
        navigate("/dashboard");
      } else {
        setError("Invalid credentials or data workspace mismatch ❌");
      }
    } catch (err) {
      console.error("Login component transmission failure:", err);
      setError("Something went wrong. Please check your network connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gradient-to-r from-blue-900 via-blue-800 to-orange-500 px-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-blue-800 mb-2">
          {companyName || "Dzitalinfo Sweet Shop CRM"}
        </h1>
        <p className="text-xs text-center text-gray-400 mb-6 uppercase tracking-wider font-semibold">
          {companyName ? "Multi-Tenant Verified Engine" : "Secure Connection Portal"}
        </p>

        <form className="space-y-4" onSubmit={handleLogin}>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
            />
          </div>
		  
		     <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
              Client Code 
            </label>
            <input
              type="text"
              value={clientCode}
              onChange={(e) => setClientCode(e.target.value)}
              placeholder="e.g. dzitalinfo_sweet_shop"
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono text-sm bg-slate-50"
            />
          </div>

          {error && <p className="text-red-600 text-sm font-semibold text-center bg-red-50 py-1 rounded">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white py-3 rounded-lg font-bold transition shadow-md mt-2 ${
              loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-blue-700 to-orange-500 hover:opacity-95 active:scale-[0.99]"
            }`}
          >
            {loading ? "Verifying Workspace..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;