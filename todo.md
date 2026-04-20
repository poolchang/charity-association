# 中華唯心慈善關懷協會 - 專案 TODO

## Phase 1: 資料庫 Schema 設計與遷移
- [x] 設計並建立 siteConfig 資料表（系統配置）
- [x] 設計並建立 aboutContent 資料表（關於協會內容）
- [x] 設計並建立 boardMembers 資料表（理監事成員）
- [x] 設計並建立 newsEvents 資料表（活動與消息）
- [x] 設計並建立 newsPhotos 資料表（活動照片）
- [x] 設計並建立 newsAttachments 資料表（活動附件）
- [x] 設計並建立 fundraisingProjects 資料表（募款專案）
- [x] 設計並建立 donations 資料表（捐款記錄）
- [x] 設計並建立 contactCategories 資料表（聯絡事項分類）
- [x] 設計並建立 contactMessages 資料表（聯絡訊息）
- [x] 設計並建立 bannerImages 資料表（輪播大圖）
- [x] 設計並建立 adminUsers 資料表（管理員帳號）
- [x] 執行資料庫遷移

## Phase 2: 後端 API - 系統配置、關於協會、活動訊息
- [x] siteConfig CRUD API
- [x] bannerImages CRUD API
- [x] aboutContent CRUD API
- [x] boardMembers CRUD API（含排序）
- [x] newsEvents CRUD API（含照片、附件上傳）

## Phase 3: 後端 API - 募款專案、捐款管理、聯絡訊息
- [x] fundraisingProjects CRUD API（含狀態切換）
- [x] donations API（提交、審核、匯出）
- [x] contactCategories CRUD API
- [x] contactMessages API（提交、標記已處理、匯出）
- [x] adminUsers API（新增、刪除、修改密碼）
- [x] 自動通知：新捐款提交通知
- [x] 自動通知：新聯絡訊息提交通知

## Phase 4: 全域樣式與前台版型
- [x] 設計溫和柔色調主題（粉米色、淺湖水藍）
- [x] 建立前台 Layout（Header + Footer）
- [x] Header：Logo 顯示、導覽選單、RWD 漢堡選單
- [x] Footer：協會資訊、FB 連結、電話、Email、地址、版權聲明
- [x] 首頁：輪播大圖 Banner
- [x] 首頁：最新消息摘要區塊
- [x] 首頁：進行中募款專案快報區塊

## Phase 5: 前台頁面 - 關於協會、活動消息、募款專案
- [x] 關於協會頁面：HTML 富文字內容顯示
- [x] 關於協會頁面：理監事卡片式佈局
- [x] 活動消息列表頁：主旨、日期、縮圖、50 字摘要
- [x] 活動消息內頁：完整內容、3 張可放大照片、檔案下載
- [x] 募款專案頁面：進行中／已結案分類頁籤
- [x] 募款專案卡片：圖片、摘要、目標金額、進度條

## Phase 6: 前台頁面 - 聯絡我們、捐款表單
- [x] 聯絡我們頁面：下拉選單、姓名、電話、Email、留言
- [x] 聯絡我們：個人資料保護聲明勾選框
- [x] 募款專案內頁：完整詳情
- [x] 捐款表單：姓名、電話、金額、匯款帳號末五碼

## Phase 7: 後台管理 - 登入、系統配置、關於協會
- [x] 後台登入頁面（帳號密碼驗證）
- [x] 後台 DashboardLayout（側邊欄導覽）
- [x] 系統配置：Logo 上傳與尺寸設定
- [x] 系統配置：協會基本資訊（名稱、FB、電話、Email、地址）
- [x] 系統配置：SEO 關鍵字與描述設定
- [x] 輪播大圖管理：新增、刪除
- [x] 關於協會：HTML 富文字編輯器
- [x] 理監事管理：新增、編輯、刪除、拖拽排序

## Phase 8: 後台管理 - 活動訊息、募款專案、捐款審核
- [x] 活動訊息管理：新增、編輯、刪除
- [x] 活動訊息：HTML 編輯器、最多 3 張照片上傳
- [x] 活動訊息：附件上傳（JPG/PDF/DOCX/PPTX，限 10MB）
- [x] 募款專案管理：新增、編輯、刪除
- [x] 募款專案：說明、目標金額、結束日期、狀態切換
- [x] 捐款名單：查看明細（姓名、金額、末五碼）
- [x] 捐款審核：入帳確認按鈕
- [x] 捐款清單：一鍵匯出 Excel (.xlsx)

## Phase 9: 後台管理 - 聯絡訊息、CSV 匯出、管理員帳號
- [x] 聯絡事項分類管理：新增、刪除
- [x] 聯絡訊息列表：已處理／未處理標記
- [x] 聯絡名單：一鍵匯出 Excel (.xlsx)
- [x] 管理員帳號管理：新增、刪除、修改密碼

## Phase 10: 測試與修復
- [x] 撰寫 Vitest 測試（16 個測試全部通過）
- [x] 前台 RWD 設計完成
- [x] 後台功能整合測試（登入、儀表板確認正常）


## Phase 11: 新增功能 - 捐款刪除
- [x] 後端 API：新增捐款刪除路由
- [x] 前端 UI：捐款列表新增刪除按鈕
- [x] 前端 UI：刪除確認對話框
- [x] 測試與驗證
