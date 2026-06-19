## 1. 架构设计

```mermaid
graph TD
    A["React 前端应用"] --> B["Zustand 状态管理"]
    B --> C["业务 Store"]
    B --> D["UI Store"]
    A --> E["React Router 路由"]
    A --> F["Tailwind CSS 样式"]
    A --> G["Lucide React 图标"]
    B --> H["LocalStorage 持久化"]
    C --> I["额度模块"]
    C --> J["审批模块"]
    C --> K["发放模块"]
    C --> L["明细模块"]
```

## 2. 技术说明

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **样式方案**：Tailwind CSS 3
- **状态管理**：Zustand
- **路由管理**：React Router DOM 6
- **图标库**：Lucide React
- **数据持久化**：LocalStorage（纯前端 Mock）
- **项目模板**：react-ts

## 3. 路由定义

| 路由 | 页面 | 说明 |
|------|------|------|
| / | 首页/仪表盘 | 数据概览、快捷入口 |
| /quota | 额度管控 | 发放点额度管理、周期重置 |
| /records | 消费明细 | 发放记录查询、详情查看 |
| /approval | 多级审批 | 待办列表、审批操作、已办列表 |
| /distribution | 发放登记 | 新建申请、发放确认 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    DISTRIBUTION_POINT ||--o{ QUOTA : "has"
    QUOTA ||--o{ DISTRIBUTION_RECORD : "generates"
    DISTRIBUTION_RECORD ||--o{ APPROVAL_LOG : "has"
    RECIPIENT ||--o{ DISTRIBUTION_RECORD : "receives"

    DISTRIBUTION_POINT {
        string id PK
        string name
        string location
        string manager
        boolean isActive
        datetime createdAt
    }

    QUOTA {
        string id PK
        string distributionPointId FK
        string cycleType
        number totalQuota
        number usedQuota
        number remainingQuota
        string cycleStartDate
        string cycleEndDate
        number resetAmount
    }

    DISTRIBUTION_RECORD {
        string id PK
        string distributionPointId FK
        string recipientId FK
        string recipientName
        string recipientIdCard
        string materialName
        number quantity
        number unitValue
        number totalAmount
        number selfPayAmount
        string status
        string currentNode
        string applicantId
        string applicantName
        datetime applyTime
        datetime confirmTime
        string remark
    }

    APPROVAL_LOG {
        string id PK
        string recordId FK
        string node
        string operatorId
        string operatorName
        string action
        string opinion
        datetime operateTime
    }

    RECIPIENT {
        string id PK
        string name
        string idCard
        string phone
        string address
        datetime createdAt
    }
```

### 4.2 状态机定义

审批状态流转：

```
draft（草稿）→ pending_review（待复核）→ pending_approval（待主管审批）→ approved（已通过）→ distributed（已发放）
                                    ↓                    ↓
                              reviewing（复核中）   approving（主管审批中）
                                    ↓                    ↓
                               rejected（驳回）       rejected（驳回）
```

节点流转规则：
- 经办：可提交至复核，可保存草稿
- 复核：可通过至主管，或驳回到经办
- 主管：可终审通过，或驳回复核
- 已通过的申请可进行发放登记
- 驳回的申请由上一节点修改后重新提交

## 5. 项目结构

```
src/
├── components/          # 公共组件
│   ├── Layout/         # 布局组件
│   ├── StatusBadge/    # 状态标签
│   ├── DataCard/       # 数据卡片
│   └── Modal/          # 弹窗组件
├── pages/              # 页面组件
│   ├── Dashboard/      # 首页仪表盘
│   ├── Quota/          # 额度管控
│   ├── Records/        # 消费明细
│   ├── Approval/       # 多级审批
│   └── Distribution/   # 发放登记
├── store/              # Zustand 状态管理
│   ├── useQuotaStore.ts
│   ├── useApprovalStore.ts
│   ├── useRecordStore.ts
│   └── useUserStore.ts
├── types/              # TypeScript 类型定义
│   └── index.ts
├── utils/              # 工具函数
│   ├── storage.ts
│   ├── date.ts
│   └── validator.ts
├── data/               # Mock 数据
│   └── mockData.ts
├── App.tsx
├── main.tsx
└── index.css
```

## 6. 核心功能实现要点

### 6.1 额度管控
- 周期类型支持：月/季/年
- 额度重置：周期开始时自动重置为固定额度，不累加
- 超额处理：额度不足时提示，可选择自费超额部分
- 实时计算：审批通过即扣减额度

### 6.2 多级审批
- 三节点审批流：经办 → 复核 → 主管
- 支持逐级驳回，退回上一节点
- 驳回需填写理由
- 审批日志全程留痕

### 6.3 发放登记
- 领取人身份校验（身份证号）
- 周期内领取次数限制
- 防重复领取检测
- 超额自费金额计算

### 6.4 数据持久化
- 使用 localStorage 存储所有数据
- 页面刷新数据不丢失
- 支持数据导出（JSON 格式）
