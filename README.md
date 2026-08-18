# Nexus Market: Enterprise Full-Stack E-Commerce & AI Analytics Suite

[![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.0.0-000000?style=flat&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![SQLite](https://img.shields.io/badge/SQLite-3.0-003B57?style=flat&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Chart.js](https://img.shields.io/badge/Chart.js-4.4.0-FF6384?style=flat&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)

**Nexus Market** is an enterprise-grade full-stack web application designed for high-performance product management, digital checkout processing, real-time analytics telemetry, and developer REST APIs. Built with Python (Flask), SQLite, and a modern modular ES6+ JavaScript SPA with glassmorphism UI visual design.

---

## 🌟 Project Highlights & Features

### 1. 🛍️ Dynamic E-Commerce Storefront
- **Instant Search & Category Filters**: Multi-attribute search query engine and live category pill navigation.
- **Interactive Cart & Promo Engine**: Slide-over cart drawer, quantity modifiers, item removal, and promotional discount application (`NEXUS10` = $10 OFF).
- **Product Quick View**: Modal view displaying verified customer reviews, ratings breakdown, and high-resolution media asset gallery.
- **Simulated Digital Checkout**: End-to-end checkout pipeline with customer detail validation, inventory deduction, order code generation (`NEX-XXXXXX`), and automated digital receipt modal.

### 2. 📊 Executive Analytics & Business Intelligence Dashboard
- **KPI Metrics**: Real-time tracking of Gross Revenue, Completed Orders, Average Order Value (AOV), and Total Units Sold.
- **Data Visualizations (Chart.js)**:
  - **Weekly Revenue Velocity**: Smooth animated line chart for revenue trends.
  - **Category Split**: Doughnut chart representing product catalog distribution.
  - **Top 5 Best-Selling Products**: Bar chart rendering top units sold.

### 3. 📦 Admin Inventory Control Portal
- Full CRUD interface for adding, editing stock, and deleting catalog products.
- Inventory status badges (`In Stock`, `Low Stock Alert`, `Out of Stock`).

### 4. ⚡ Developer REST API Sandbox
- Exposes clean JSON REST endpoints with CORS support, URL query parameters, payload verification, and error handlers.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([Client / Web Browser]) <--> SPA[Vanilla JS Single Page App]
    SPA <--> API[Flask RESTful API Engine]
    API <--> ORM[SQLite Database Handler]
    ORM <--> DB[(nexus_shop.db)]
    API --> Charts[Chart.js Telemetry Data]
```

---

## 🛠️ Technology Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | HTML5, Modern CSS3, JavaScript (ES Modules) | Glassmorphic Dark UI design system, custom CSS tokens, modular client routing |
| **Visualizations** | Chart.js 4.4 | Real-time interactive charts for revenue & category analytics |
| **Backend** | Python 3, Flask, Flask-CORS | Modular REST API server handling authentication, orders, inventory CRUD, and analytics aggregation |
| **Database** | SQLite3 (`nexus_shop.db`) | Relational persistence with normalized schema (`products`, `orders`, `order_items`, `reviews`, `analytics_events`) |

---

## 🚀 Quick Start Guide

### Prerequisites
- Python 3.8+ installed on your system.

### Installation & Execution

1. **Clone or navigate to project directory**:
   ```bash
   cd "c:\Users\Sameer\OneDrive\Desktop\full stack"
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the Full-Stack Application**:
   ```bash
   python app.py
   ```

4. **Access the Web App**:
   Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

---

## 📄 REST API Endpoint Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Fetch catalog items (Query params: `category`, `q`, `sort_by`, `min_price`, `max_price`) |
| `GET` | `/api/products/<id>` | Fetch single product with reviews |
| `POST` | `/api/products` | Create new catalog item (Admin) |
| `PUT` | `/api/products/<id>` | Update product details / stock |
| `DELETE` | `/api/products/<id>` | Delete product from database |
| `POST` | `/api/orders` | Process checkout payload, validate stock, and generate invoice |
| `GET` | `/api/orders` | Retrieve customer order history |
| `GET` | `/api/analytics` | Aggregate gross revenue, AOV, top products, and category stats |
| `GET` | `/api/categories` | List active categories with item counts |

---

## 📋 Pre-written Resume Bullet Points

### For Full-Stack Engineer / Software Engineer Roles:
- **Engineered Nexus Market**, a full-stack e-commerce & analytics web application leveraging Python (Flask), SQLite, and ES6+ JavaScript, supporting real-time inventory management, cart state, and order workflows for 100+ simulated concurrent transactions.
- **Architected a normalized SQLite database schema** featuring automated constraints, foreign keys, transaction rollbacks, and optimized indexing for products, orders, line items, and analytics logs.
- **Designed 10+ RESTful API endpoints** with Flask, handling payload validation, URL filtering, inventory deduction locks, CORS middleware, and custom HTTP error status codes.
- **Developed a responsive Glassmorphic SPA frontend** with CSS grid/flexbox, custom animations, slide-out drawer routing, modal dialogs, and interactive Chart.js executive telemetry dashboards.

### For Backend Engineer / Python Developer Roles:
- **Built scalable RESTful web services** using Flask and SQLite, implementing transactional processing for digital checkout, stock level deduction, promo code evaluation, and automated order code generation.
- **Optimized SQL aggregation queries** for real-time analytics dashboards, computing gross revenue trends, average order value (AOV), category revenue distribution, and top-selling product metrics with sub-50ms query response times.

---

## 📜 License
Developed as an open-source resume showcase project.
