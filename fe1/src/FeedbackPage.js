import React, { useState, useEffect } from "react";
import {
  Layout,
  Card,
  Form,
  Input,
  Button,
  Upload,
  message,
  Table,
  Tag,
  Space,
  Modal,
  Divider,
  Row,
  Col,
  Avatar,
  Typography,
  Rate,
} from "antd";
import {
  CommentOutlined,
  UploadOutlined,
  PlusOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import api from "./api";
import "./FeedbackPage.css";

const { Content } = Layout;
const { TextArea } = Input;
const { Title, Text } = Typography;

// Fake data cho danh sách feedback
const fakeFeedbacks = [
  {
    id: 1,
    user_id: 1,
    user_name: "Nguyễn Văn An",
    title: "Giao diện bản đồ cần cải thiện",
    content:
      "Tôi thấy giao diện bản đồ hiện tại khó sử dụng, các icon quá nhỏ và không rõ ràng. Đề xuất làm to hơn và thêm màu sắc phân biệt.",
    status: "pending",
    rating: 4,
    images: ["https://www.brpower.coop/power-pole-wires-transformers.jpg"],
    created_at: "2025-01-15 10:30:00",
    updated_at: "2025-01-15 10:30:00",
  },
  {
    id: 2,
    user_id: 2,
    user_name: "Trần Thị Bình",
    title: "Tính năng tìm đường đi rất hữu ích",
    content:
      "Tôi rất thích tính năng tìm đường đi giữa các trụ điện. Rất tiện lợi cho công việc kiểm tra. Tuy nhiên, hy vọng có thể thêm tính năng lưu lại các tuyến đường thường dùng.",
    status: "reviewed",
    rating: 5,
    images: [],
    created_at: "2025-01-14 14:20:00",
    updated_at: "2025-01-15 09:15:00",
  },
  {
    id: 3,
    user_id: 3,
    user_name: "Lê Minh Cường",
    title: "Lỗi hiển thị dữ liệu trụ điện",
    content:
      "Khi tải danh sách trụ điện, đôi khi dữ liệu không hiển thị đầy đủ. Một số trụ bị thiếu thông tin tọa độ.",
    status: "resolved",
    rating: 3,
    images: ["/api/placeholder/200/150", "/api/placeholder/200/150"],
    created_at: "2025-01-13 16:45:00",
    updated_at: "2025-01-14 11:30:00",
  },
  {
    id: 4,
    user_id: 4,
    user_name: "Phạm Thị Dung",
    title: "Đề xuất thêm tính năng báo cáo",
    content:
      "Mong muốn hệ thống có thêm tính năng báo cáo tự động về tình trạng các trụ điện, tuyến dây. Điều này sẽ giúp quản lý dễ dàng hơn.",
    status: "pending",
    rating: 4,
    images: [],
    created_at: "2025-01-12 08:15:00",
    updated_at: "2025-01-12 08:15:00",
  },
  {
    id: 5,
    user_id: 5,
    user_name: "Hoàng Văn Em",
    title: "Hiệu suất tải dữ liệu chậm",
    content:
      "Khi truy cập vào trang danh sách trụ điện, thời gian tải dữ liệu khá chậm, đặc biệt khi có nhiều dữ liệu. Đề xuất tối ưu hiệu suất.",
    status: "reviewed",
    rating: 2,
    images: ["/api/placeholder/200/150"],
    created_at: "2025-01-11 13:25:00",
    updated_at: "2025-01-12 10:45:00",
  },
];

function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState(fakeFeedbacks);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState([]);

  // Columns cho bảng feedback
  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 60,
    },
    {
      title: "Người gửi",
      dataIndex: "user_name",
      key: "user_name",
      render: (text) => (
        <Space>
          <Avatar icon={<UserOutlined />} size="small" />
          <Text strong>{text}</Text>
        </Space>
      ),
    },
    {
      title: "Tiêu đề",
      dataIndex: "title",
      key: "title",
      ellipsis: true,
      render: (text) => <Text>{text}</Text>,
    },
    {
      title: "Đánh giá",
      dataIndex: "rating",
      key: "rating",
      width: 120,
      render: (rating) => (
        <div className="feedback-rating">
          <Rate disabled defaultValue={rating} style={{ fontSize: 12 }} />
        </div>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status) => {
        let color = "default";
        let text = status;

        switch (status) {
          case "pending":
            color = "orange";
            text = "Chờ xử lý";
            break;
          case "reviewed":
            color = "blue";
            text = "Đã xem";
            break;
          case "resolved":
            color = "green";
            text = "Đã giải quyết";
            break;
        }

        return (
          <Tag className="feedback-status-tag" color={color}>
            {text}
          </Tag>
        );
      },
    },
    {
      title: "Ngày tạo",
      dataIndex: "created_at",
      key: "created_at",
      width: 120,
      render: (date) => (
        <Text type="secondary">
          {new Date(date).toLocaleDateString("vi-VN")}
        </Text>
      ),
    },
    {
      title: "Hành động",
      key: "action",
      width: 120,
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => showFeedbackDetail(record)}
          >
            Xem
          </Button>
        </Space>
      ),
    },
  ];

  // Xử lý upload file
  const handleUpload = ({ fileList: newFileList }) => {
    setFileList(newFileList);
  };

  // Gửi feedback mới
  const handleSubmit = async (values) => {
    try {
      setLoading(true);

      // Tạo feedback mới (fake API call)
      const newFeedback = {
        id: feedbacks.length + 1,
        user_id: 1, // Current user ID
        user_name: "Người dùng hiện tại",
        title: values.title,
        content: values.content,
        status: "pending",
        rating: values.rating || 5,
        images: fileList.map(
          (file) => file.response?.url || "/api/placeholder/200/150"
        ),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Thêm vào danh sách
      setFeedbacks([newFeedback, ...feedbacks]);

      message.success("Gửi feedback thành công!");
      form.resetFields();
      setFileList([]);
      setShowForm(false);
    } catch (error) {
      message.error("Có lỗi xảy ra khi gửi feedback");
    } finally {
      setLoading(false);
    }
  };

  // Hiển thị chi tiết feedback
  const showFeedbackDetail = (feedback) => {
    setSelectedFeedback(feedback);
    setShowDetailModal(true);
  };

  // Upload props
  const uploadProps = {
    name: "file",
    multiple: true,
    fileList,
    onChange: handleUpload,
    beforeUpload: () => false, // Prevent auto upload
    listType: "picture-card",
  };

  return (
    <Layout className="feedback-page" style={{ minHeight: "100vh" }}>
      <Content style={{ padding: 24 }}>
        <Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 24,
            }}
          >
            <Title level={2}>
              <CommentOutlined style={{ marginRight: 8 }} />
              Quản lý Feedback
            </Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? "Ẩn form" : "Gửi feedback mới"}
            </Button>
          </div>

          {/* Form gửi feedback */}
          {showForm && (
            <Card
              className="feedback-form-card"
              style={{ marginBottom: 24, backgroundColor: "#fafafa" }}
            >
              <Title level={4}>Gửi feedback mới</Title>
              <Form form={form} layout="vertical" onFinish={handleSubmit}>
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      label="Tiêu đề"
                      name="title"
                      rules={[
                        { required: true, message: "Vui lòng nhập tiêu đề" },
                      ]}
                    >
                      <Input placeholder="Nhập tiêu đề feedback" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item label="Đánh giá" name="rating">
                      <Rate className="feedback-custom-rate" />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  label="Nội dung"
                  name="content"
                  rules={[
                    { required: true, message: "Vui lòng nhập nội dung" },
                  ]}
                >
                  <TextArea
                    rows={4}
                    placeholder="Mô tả chi tiết vấn đề hoặc đề xuất của bạn"
                    className="feedback-textarea"
                  />
                </Form.Item>

                <Form.Item label="Hình ảnh minh họa">
                  <Upload {...uploadProps} className="feedback-upload-area">
                    <div>
                      <PlusOutlined />
                      <div style={{ marginTop: 8 }}>Tải lên</div>
                    </div>
                  </Upload>
                </Form.Item>

                <Form.Item>
                  <Space>
                    <Button type="primary" htmlType="submit" loading={loading}>
                      Gửi feedback
                    </Button>
                    <Button onClick={() => setShowForm(false)}>Hủy</Button>
                  </Space>
                </Form.Item>
              </Form>
            </Card>
          )}

          {/* Danh sách feedback */}
          <Card title="Danh sách Feedback" className="feedback-table-card">
            <Table
              className="feedback-table"
              columns={columns}
              dataSource={feedbacks}
              rowKey="id"
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total, range) =>
                  `${range[0]}-${range[1]} của ${total} feedback`,
              }}
            />
          </Card>
        </Card>

        {/* Modal chi tiết feedback */}
        <Modal
          title="Chi tiết Feedback"
          open={showDetailModal}
          onCancel={() => setShowDetailModal(false)}
          footer={null}
          width={800}
          className="feedback-detail-modal"
        >
          {selectedFeedback && (
            <div>
              <div className="feedback-user-info">
                <Avatar icon={<UserOutlined />} />
                <div>
                  <Text strong>{selectedFeedback.user_name}</Text>
                  <br />
                  <Text type="secondary">
                    <CalendarOutlined style={{ marginRight: 4 }} />
                    {new Date(selectedFeedback.created_at).toLocaleString(
                      "vi-VN"
                    )}
                  </Text>
                </div>
              </div>

              <Title level={4}>{selectedFeedback.title}</Title>

              <div style={{ marginBottom: 16 }}>
                <Text>Đánh giá: </Text>
                <Rate
                  disabled
                  defaultValue={selectedFeedback.rating}
                  className="feedback-custom-rate"
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <Text>Trạng thái: </Text>
                <Tag
                  className="feedback-status-tag"
                  color={
                    selectedFeedback.status === "pending"
                      ? "orange"
                      : selectedFeedback.status === "reviewed"
                      ? "blue"
                      : "green"
                  }
                >
                  {selectedFeedback.status === "pending"
                    ? "Chờ xử lý"
                    : selectedFeedback.status === "reviewed"
                    ? "Đã xem"
                    : "Đã giải quyết"}
                </Tag>
              </div>

              <Divider />

              <Title level={5}>Nội dung:</Title>
              <div className="feedback-content">
                <Text>{selectedFeedback.content}</Text>
              </div>

              {selectedFeedback.images &&
                selectedFeedback.images.length > 0 && (
                  <>
                    <Divider />
                    <Title level={5}>Hình ảnh:</Title>
                    <div className="feedback-images">
                      {selectedFeedback.images.map((image, index) => (
                        <img
                          key={index}
                          src={image}
                          alt={`Feedback ${index + 1}`}
                          className="feedback-image"
                        />
                      ))}
                    </div>
                  </>
                )}
            </div>
          )}
        </Modal>
      </Content>
    </Layout>
  );
}

export default FeedbackPage;
