import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import {
  Layout,
  Form,
  Input,
  Button,
  Typography,
  Card,
  Spin,
  notification,
} from "antd";
import api from "./api";
import "antd/dist/reset.css";
import "./App.css";
import LoginPage from "./LoginPage";
import HomePage from "./HomePage";
import { ToastContainer } from "react-toastify";
import MapPage from "./MapPage";
import MenuBar from "./MenuBar";
import PoleTablePage from "./PoleTablePage";
import PowerLineTablePage from "./PowerLineTablePage";
import PathFindingPage from "./PathFindingPage";
import AuditLogPage from "./AuditLogPage";
import DashboardPage from "./DashboardPage";
import FeedbackPage from "./FeedbackPage";

const { Header, Content } = Layout;
const { Title } = Typography;

// Cấu hình notification hiển thị ở góc phải dưới
notification.config({
  placement: "topRight",
  top: 50,
  duration: 3,
});

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // Test notification popup
    notification.info({
      message: "Test notification",
      description:
        "Nếu bạn thấy popup này, notification hoạt động bình thường!",
    });
    const token = localStorage.getItem("token");
    if (token) {
      api
        .get("/user")
        .then((res) => setUser(res.data))
        .catch(() => setUser(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);
  const handleLogin = (user) => setUser(user);
  const handleLogout = async () => {
    try {
      await api.post("/logout");
    } catch (err) {}
    localStorage.removeItem("token");
    setUser(null);
  };
  if (loading)
    return (
      <Spin style={{ display: "block", margin: "100px auto" }} size="large" />
    );
  return (
    <>
      <ToastContainer position="bottom-right" autoClose={5000} />
      <Router>
        <MenuBar user={user} onLogout={user ? handleLogout : undefined} />
        <Routes>
          <Route
            path="/login"
            element={
              user ? <Navigate to="/" /> : <LoginPage onLogin={handleLogin} />
            }
          />
          <Route
            path="/"
            element={user ? <DashboardPage /> : <Navigate to="/login" />}
          />
          <Route
            path="/map"
            element={user ? <MapPage /> : <Navigate to="/login" />}
          />
          <Route
            path="/poles"
            element={user ? <PoleTablePage /> : <Navigate to="/login" />}
          />
          <Route
            path="/lines"
            element={user ? <PowerLineTablePage /> : <Navigate to="/login" />}
          />
          <Route
            path="/pathfinding"
            element={user ? <PathFindingPage /> : <Navigate to="/login" />}
          />
          <Route
            path="/audit-logs"
            element={user ? <AuditLogPage /> : <Navigate to="/login" />}
          />
          <Route
            path="/feedback"
            element={user ? <FeedbackPage /> : <Navigate to="/login" />}
          />
        </Routes>
      </Router>
    </>
  );
}

export default App;
