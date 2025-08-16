import React from "react";
import { Menu } from "antd";
import { Link, useLocation } from "react-router-dom";
import {
  HomeOutlined,
  EnvironmentOutlined,
  ClusterOutlined,
  ThunderboltOutlined,
  CompassOutlined,
  HistoryOutlined,
  LogoutOutlined,
  CommentOutlined,
} from "@ant-design/icons";

function MenuBar({ user, onLogout }) {
  const location = useLocation();
  const items = [
    { key: "/", icon: <HomeOutlined />, label: <Link to="/">Dashboard</Link> },
    {
      key: "/map",
      icon: <EnvironmentOutlined />,
      label: <Link to="/map">Bản đồ</Link>,
    },
    {
      key: "/poles",
      icon: <ClusterOutlined />,
      label: <Link to="/poles">Quản lý trụ điện</Link>,
    },
    {
      key: "/lines",
      icon: <ThunderboltOutlined />,
      label: <Link to="/lines">Quản lý tuyến điện</Link>,
    },
    {
      key: "/pathfinding",
      icon: <CompassOutlined />,
      label: <Link to="/pathfinding">Tìm đường đi</Link>,
    },
    {
      key: "/feedback",
      icon: <CommentOutlined />,
      label: <Link to="/feedback">Feedback</Link>,
    },
    {
      key: "/audit-logs",
      icon: <HistoryOutlined />,
      label: <Link to="/audit-logs">Nhật ký hoạt động</Link>,
    },
  ];
  if (user && onLogout) {
    items.push({
      key: "logout",
      icon: <LogoutOutlined />,
      label: <span onClick={onLogout}>Đăng xuất</span>,
      danger: true,
    });
  }
  return (
    <Menu mode="horizontal" selectedKeys={[location.pathname]} items={items} />
  );
}

export default MenuBar;
