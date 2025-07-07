import React, { useState, useEffect } from 'react';
import { 
  Layout, Card, Table, Space, Button, Select, DatePicker, Input, 
  Tag, Modal, Descriptions, Divider, Statistic, Row, Col, 
  Typography, Alert, Spin, Tooltip, Badge 
} from 'antd';
import { 
  HistoryOutlined, SearchOutlined, FilterOutlined, 
  DownloadOutlined, EyeOutlined, CalendarOutlined,
  UserOutlined, DatabaseOutlined, BarChartOutlined
} from '@ant-design/icons';
import api from './api';
import dayjs from 'dayjs';

const { Content } = Layout;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0
  });

  // Filters
  const [filters, setFilters] = useState({
    table_name: '',
    action: '',
    user_id: '',
    pole_id: '',
    date_from: '',
    date_to: '',
    search: ''
  });

  // Load data
  useEffect(() => {
    fetchLogs();
    fetchStatistics();
  }, [filters, pagination.current]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        page: pagination.current,
        per_page: pagination.pageSize
      };
      
      const response = await api.get('/audit-logs', { params });
      setLogs(response.data.data.data || []);
      setPagination(prev => ({
        ...prev,
        total: response.data.data.total || 0
      }));
    } catch (error) {
      console.error('Lỗi tải nhật ký:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const params = {
        date_from: filters.date_from,
        date_to: filters.date_to
      };
      
      const response = await api.get('/audit-logs/statistics', { params });
      setStatistics(response.data.data);
    } catch (error) {
      console.error('Lỗi tải thống kê:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleDateRangeChange = (dates) => {
    if (dates) {
      setFilters(prev => ({
        ...prev,
        date_from: dates[0]?.format('YYYY-MM-DD'),
        date_to: dates[1]?.format('YYYY-MM-DD')
      }));
    } else {
      setFilters(prev => ({
        ...prev,
        date_from: '',
        date_to: ''
      }));
    }
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      table_name: '',
      action: '',
      user_id: '',
      pole_id: '',
      date_from: '',
      date_to: '',
      search: ''
    });
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const showLogDetail = async (logId) => {
    try {
      const response = await api.get(`/audit-logs/${logId}`);
      setSelectedLog(response.data.data);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Lỗi tải chi tiết:', error);
    }
  };

  const exportLogs = async () => {
    try {
      const params = { ...filters };
      const response = await api.get('/audit-logs/export', { params });
      
      // Tạo file download
      const dataStr = JSON.stringify(response.data.data, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = response.data.filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Lỗi export:', error);
    }
  };

  // Table columns
  const columns = [
    {
      title: 'Thời gian',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (text) => dayjs(text).format('DD/MM/YYYY HH:mm:ss'),
      sorter: true
    },
    {
      title: 'Hành động',
      dataIndex: 'action',
      key: 'action',
      width: 120,
      render: (action) => {
        const colors = {
          create: 'green',
          update: 'blue',
          delete: 'red'
        };
        const labels = {
          create: 'Thêm mới',
          update: 'Cập nhật',
          delete: 'Xóa'
        };
        return <Tag color={colors[action]}>{labels[action]}</Tag>;
      }
    },
    {
      title: 'Bảng',
      dataIndex: 'table_name',
      key: 'table_name',
      width: 120,
      render: (tableName) => {
        const labels = {
          poles: 'Trụ điện',
          power_lines: 'Tuyến điện'
        };
        return <Tag color="purple">{labels[tableName] || tableName}</Tag>;
      }
    },
    {
      title: 'ID bản ghi',
      dataIndex: 'record_id',
      key: 'record_id',
      width: 100
    },
    {
      title: 'Người thao tác',
      dataIndex: 'user_name',
      key: 'user_name',
      width: 150,
      render: (text) => (
        <Space>
          <UserOutlined />
          {text || 'Hệ thống'}
        </Space>
      )
    },
    {
      title: 'IP',
      dataIndex: 'ip_address',
      key: 'ip_address',
      width: 120,
      render: (text) => text || '-'
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text) => (
        <Tooltip title={text}>
          <Text ellipsis style={{ maxWidth: 200 }}>
            {text}
          </Text>
        </Tooltip>
      )
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Button 
          type="link" 
          icon={<EyeOutlined />}
          onClick={() => showLogDetail(record.id)}
        >
          Chi tiết
        </Button>
      )
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: 24 }}>
        <Card style={{ marginBottom: 16 }}>
          <Title level={2}>
            <HistoryOutlined style={{ marginRight: 8 }} />
            Nhật ký hoạt động
          </Title>
        </Card>

        {/* Thống kê */}
        {statistics && (
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={6}>
                <Statistic
                  title="Tổng số thao tác"
                  value={statistics.total_actions}
                  prefix={<BarChartOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Thêm mới"
                  value={statistics.actions_by_type?.find(s => s.action === 'create')?.count || 0}
                  valueStyle={{ color: '#3f8600' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Cập nhật"
                  value={statistics.actions_by_type?.find(s => s.action === 'update')?.count || 0}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="Xóa"
                  value={statistics.actions_by_type?.find(s => s.action === 'delete')?.count || 0}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Col>
            </Row>
          </Card>
        )}

        {/* Filters */}
        <Card style={{ marginBottom: 16 }}>
          <Space wrap style={{ width: '100%', marginBottom: 16 }}>
            <Select
              placeholder="Chọn bảng"
              style={{ width: 150 }}
              value={filters.table_name}
              onChange={(value) => handleFilterChange('table_name', value)}
              allowClear
            >
              <Option value="poles">Trụ điện</Option>
              <Option value="power_lines">Tuyến điện</Option>
            </Select>

            <Select
              placeholder="Chọn hành động"
              style={{ width: 150 }}
              value={filters.action}
              onChange={(value) => handleFilterChange('action', value)}
              allowClear
            >
              <Option value="create">Thêm mới</Option>
              <Option value="update">Cập nhật</Option>
              <Option value="delete">Xóa</Option>
            </Select>

            <RangePicker
              placeholder={['Từ ngày', 'Đến ngày']}
              onChange={handleDateRangeChange}
              format="DD/MM/YYYY"
            />

            <Input
              placeholder="Tìm kiếm..."
              style={{ width: 200 }}
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              prefix={<SearchOutlined />}
            />

            <Button 
              icon={<FilterOutlined />}
              onClick={clearFilters}
            >
              Xóa bộ lọc
            </Button>

            <Button 
              type="primary" 
              icon={<DownloadOutlined />}
              onClick={exportLogs}
            >
              Xuất dữ liệu
            </Button>
          </Space>
        </Card>

        {/* Table */}
        <Card>
          <Table
            columns={columns}
            dataSource={logs}
            rowKey="id"
            loading={loading}
            pagination={{
              ...pagination,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) => 
                `${range[0]}-${range[1]} của ${total} bản ghi`,
              onChange: (page, pageSize) => {
                setPagination(prev => ({ 
                  ...prev, 
                  current: page, 
                  pageSize: pageSize 
                }));
              }
            }}
            scroll={{ x: 1200 }}
          />
        </Card>

        {/* Modal chi tiết */}
        <Modal
          title="Chi tiết nhật ký"
          open={showDetailModal}
          onCancel={() => setShowDetailModal(false)}
          footer={null}
          width={800}
        >
          {selectedLog && (
            <div>
              <Descriptions column={2} bordered>
                <Descriptions.Item label="Thời gian">
                  {dayjs(selectedLog.created_at).format('DD/MM/YYYY HH:mm:ss')}
                </Descriptions.Item>
                <Descriptions.Item label="Hành động">
                  <Tag color={
                    selectedLog.action === 'create' ? 'green' : 
                    selectedLog.action === 'update' ? 'blue' : 'red'
                  }>
                    {selectedLog.action_description}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Bảng">
                  <Tag color="purple">{selectedLog.table_name_description}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="ID bản ghi">
                  {selectedLog.record_id}
                </Descriptions.Item>
                <Descriptions.Item label="Người thao tác">
                  {selectedLog.user_name || 'Hệ thống'}
                </Descriptions.Item>
                <Descriptions.Item label="IP">
                  {selectedLog.ip_address || '-'}
                </Descriptions.Item>
                <Descriptions.Item label="User Agent" span={2}>
                  <Text code style={{ fontSize: 12 }}>
                    {selectedLog.user_agent || '-'}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Mô tả" span={2}>
                  {selectedLog.description}
                </Descriptions.Item>
              </Descriptions>

              {(selectedLog.old_values || selectedLog.new_values) && (
                <>
                  <Divider />
                  <Title level={4}>Chi tiết thay đổi</Title>
                  
                  {selectedLog.old_values && (
                    <div style={{ marginBottom: 16 }}>
                      <Text strong>Giá trị cũ:</Text>
                      <pre style={{ 
                        backgroundColor: '#f5f5f5', 
                        padding: 8, 
                        borderRadius: 4,
                        fontSize: 12 
                      }}>
                        {JSON.stringify(selectedLog.old_values, null, 2)}
                      </pre>
                    </div>
                  )}

                  {selectedLog.new_values && (
                    <div>
                      <Text strong>Giá trị mới:</Text>
                      <pre style={{ 
                        backgroundColor: '#f0f8ff', 
                        padding: 8, 
                        borderRadius: 4,
                        fontSize: 12 
                      }}>
                        {JSON.stringify(selectedLog.new_values, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </Modal>
      </Content>
    </Layout>
  );
}

export default AuditLogPage; 