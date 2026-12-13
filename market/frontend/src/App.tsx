import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth";
import Layout from "./components/Layout";
import RequireAdmin from "./components/RequireAdmin";
import RequireAuth from "./components/RequireAuth";
import AdminClientDetail from "./pages/AdminClientDetail";
import Ai from "./pages/Ai";
import AdminClients from "./pages/AdminClients";
import Countries from "./pages/Countries";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Jobs from "./pages/Jobs";
import Login from "./pages/Login";
import Mailbox from "./pages/Mailbox";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import Resumes from "./pages/Resumes";
import SendOne from "./pages/SendOne";
import Setup from "./pages/Setup";
import Style from "./pages/Style";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/setup" element={<Setup />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/send-one" element={<SendOne />} />
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/style" element={<Style />} />
            <Route path="/countries" element={<Countries />} />
            <Route path="/resumes" element={<Resumes />} />
            <Route path="/mailbox" element={<Mailbox />} />
            <Route path="/ai" element={<Ai />} />
            <Route element={<RequireAdmin />}>
              <Route path="/admin" element={<AdminClients />} />
              <Route path="/admin/clients/:id" element={<AdminClientDetail />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
