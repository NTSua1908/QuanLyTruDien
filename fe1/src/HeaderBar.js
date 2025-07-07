import React from 'react';
import { Layout, Button } from 'antd';

function HeaderBar({ title, user, onLogout }) {
  return (
    <Layout.Header style={{ background: '#1677ff', color: '#fff', fontSize: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span>{title}</span>
      {user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ marginRight: 16 }}>Xin chào, <b>{user.name}</b></span>
          {onLogout && <Button type="primary" danger onClick={onLogout}>Đăng xuất</Button>}
        </div>
      )}
    </Layout.Header>
  );
}

export default HeaderBar; 