
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

// =========================================
// AUTHENTICATION PAGES
// =========================================

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// =========================================
// MAIN APPLICATION PAGES
// =========================================

import Dashboard from "./pages/Dashboard";
import FindGifts from "./pages/FindGifts";
import Wishlist from "./pages/Wishlist";
import Occasions from "./pages/Occasions";
import AIAssistant from "./pages/AIAssistant";
import Profile from "./pages/Profile";

// =========================================
// GLOBAL STYLES
// =========================================

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =================================
            DEFAULT ROUTE
        ================================= */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        {/* =================================
            AUTHENTICATION ROUTES
        ================================= */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* =================================
            MAIN APPLICATION ROUTES
        ================================= */}

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/occasions"
          element={<Occasions />}
        />

        <Route
          path="/find-gifts"
          element={<FindGifts />}
        />

        <Route
          path="/wishlist"
          element={<Wishlist />}
        />

        {/* =================================
            AI ASSISTANT ROUTE
        ================================= */}

        <Route
          path="/ai-assistant"
          element={<AIAssistant />}
        />

        {/* =================================
            USER PROFILE ROUTE
        ================================= */}

        <Route
          path="/profile"
          element={<Profile />}
        />

        {/* =================================
            UNKNOWN ROUTES
        ================================= */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
