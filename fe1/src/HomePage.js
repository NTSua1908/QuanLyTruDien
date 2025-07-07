import React from 'react';
import { Layout, Typography, Card } from 'antd';
import HeaderBar from './HeaderBar';

function HomePage({ user, onLogout }) {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <HeaderBar title="Quản lý trụ điện & dây điện" user={user} onLogout={onLogout} />
      <Layout.Content style={{ padding: 24, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Card style={{ minWidth: 350, boxShadow: '0 2px 8px #f0f1f2' }}>
          <Typography.Title level={4}>Chào mừng, {user.name}</Typography.Title>
          <p>Email: {user.email}</p>
        </Card>
      </Layout.Content>
    </Layout>
  );
}

export default HomePage; 