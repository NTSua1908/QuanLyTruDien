import React, { useState, useEffect } from 'react';
import { Layout, Form, Input, Button, Typography, Card } from 'antd';
import { toast } from 'react-toastify';

function LoginPage({ onLogin }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  useEffect(() => { form.resetFields(); }, [form]);
  const handleFinish = async (values) => {
    setLoading(true);
    try {
      const api = require('./api').default;
      const res = await api.post('/login', values);
      localStorage.setItem('token', res.data.access_token);
      onLogin(res.data.user);
    } catch (err) {
    }
    setLoading(false);
  };
  const handleFinishFailed = (errorInfo) => {
    console.log('Validate Failed:', errorInfo);
  };
  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Layout.Content style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Card style={{ minWidth: 350, boxShadow: '0 2px 8px #f0f1f2' }}>
          <Typography.Title level={3} style={{ textAlign: 'center' }}>Đăng nhập</Typography.Title>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleFinish}
            onFinishFailed={handleFinishFailed}
            autoComplete="off"
          >
            <Form.Item
              label="Email"
              name="email"
              rules={[{ required: true, type: 'email', message: 'Nhập email hợp lệ!' }]}
            >
              <Input autoComplete="off" />
            </Form.Item>
            <Form.Item
              label="Mật khẩu"
              name="password"
              rules={[{ required: true, message: 'Nhập mật khẩu!' }]}
            >
              <Input.Password autoComplete="off" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>Đăng nhập</Button>
            </Form.Item>
          </Form>
        </Card>
      </Layout.Content>
    </Layout>
  );
}

export default LoginPage; 