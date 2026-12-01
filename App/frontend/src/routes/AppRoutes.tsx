import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/Login/Login";
import Dashboard from "../pages/Dashboard/Dashboard";
import Users from "../pages/Users/Users";
import Tests from "../pages/Tests/Tests";
import ClientTestProfile from "../pages/Tests/ClientTestProfile";
import AppLayout from "../components/Layout/AppLayout";
import PrivateRoute from "./PrivateRoute";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<PrivateRoute> <AppLayout /> </PrivateRoute>} >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/usuarios" element={<Users />} />
        <Route path="/testes" element={<Tests />} />
        <Route path="/testes/cliente/:id" element={<ClientTestProfile />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
