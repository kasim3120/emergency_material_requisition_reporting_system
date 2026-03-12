# 緊急領料回報系統 (emergency_material_requisition_reporting_system)

## 專案概述

人員進行緊急領料時，由倉庫人員登記領料資料，生管可透過此系統查看尚未確認的緊急領料記錄，並進行確認。

## 業務流程

人員領料 → 倉庫人員登記領料資料 → 保存領料資料至系統 → 生管查看待確認領料單 → 生管確認後標記為「生管已確認」

## 技術架構

| 層級 | 技術 |
|------|------|
| 前端 | React + TypeScript + Vite + Tailwind CSS v4（port 5177） |
| 後端 | Python + FastAPI（port 8003） |
| 資料庫 | PostgreSQL（192.168.20.99:5432） |

---

## 環境設定

### 後端環境變數

複製範本並填入實際值：

```bash
cp backend/.env.example backend/.env
```

`backend/.env` 內容：

```env
DB_HOST=192.168.20.99
DB_PORT=5432
DB_NAME=emergency_material_requisition_reporting_system
DB_USER=postgres
DB_PASS=your_password
```

### 前端環境變數

複製範本並填入實際值：

```bash
cp frontend/.env.example frontend/.env
```

`frontend/.env` 內容：

```env
VITE_API_URL=http://192.168.20.22:8003
```

---

## 啟動方式

### 後端

```bash
cd backend
pip install -r requirements.txt
python main.py
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

---

## API 端點

### 領料單 `/api/material-orders/`

| 方法 | 路由 | 說明 |
|------|------|------|
| GET | `/api/material-orders/` | 取得所有領料單 |
| POST | `/api/material-orders/` | 新增領料單 |
| GET | `/api/material-orders/{id}` | 取得單筆領料單 |
| PUT | `/api/material-orders/{id}` | 更新領料單狀態 |
| DELETE | `/api/material-orders/{id}` | 刪除領料單 |

### 料件 `/api/material/`

| 方法 | 路由 | 說明 |
|------|------|------|
| GET | `/api/material/` | 取得所有料件 |
| POST | `/api/material/` | 新增料件 |
| GET | `/api/material/{id}` | 取得單筆料件 |
| PUT | `/api/material/{id}` | 更新料件 |
| DELETE | `/api/material/{id}` | 刪除料件 |
| POST | `/api/material/{id}/material-order` | 由料件建立領料單 |

---

## 狀態定義

| 狀態值 | 顯示文字 |
|--------|----------|
| `pending` | 待生管確認 |
| `reported` | 生管已確認 |
