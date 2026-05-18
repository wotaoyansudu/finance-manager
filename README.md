# 理财管家

一款专注于**银行理财产品管理**的 Android 应用，支持多银行账户管理、理财产品录入追踪、自动计算到期本息、图表统计和到期提醒。全部数据存储在本地，无需网络。

## 技术栈

| 层面 | 技术 |
|------|------|
| 框架 | Vue 3 (Composition API + `<script setup>`) |
| 构建 | Vite 8 |
| 移动端 | Capacitor 8 (Web → Android APK) |
| UI 组件 | Vant 4 |
| 本地存储 | Dexie.js (IndexedDB 封装) |
| 图表 | ECharts 5 |
| 路由 | Vue Router 4 (Hash 模式) |
| 状态管理 | Pinia |
| 日期处理 | dayjs |

## 功能

底部 Tab 导航，五个页面：📊概览 / 💰产品 / 📈图表 / 🏦账户 / 🧮计算

---

### 📊 概览

- 显示当天日期（年月日 + 星期）
- 总资产卡片：所有持有中产品的本金合计 + 预期收益合计
- 统计栏：持有中数量 / 已到期数量 / 即将到期（30 天内）数量
- 即将到期提醒：列出 30 天内到期的产品，红色标签高亮
- 最近添加：显示最新 5 条产品记录
- 产品卡片可直接删除

### 💰 产品

- Tab 切换：持有中 / 已到期，Tab 栏吸顶固定不随滚动
- 排序规则：持有中按到期日升序（越早到期越靠前）；已到期按到期日降序（最近到期的靠前）
- 产品名称可选填：不填则自动生成为 `银行名·本金元`
- 期限单位可切换：年 / 月
- 自动计算预览：填写本金、利率、存入日期、期限后，实时显示到期日、到期本息、预期收益
- 产品卡片信息：银行、本金、年化利率、期限、到期日、到期本息、持有进度条、备注
- 30 天内到期显示红色警告（剩余 X 天 / 今天到期）
- 添加后自动判断状态（到期日 ≤ 今天则直接标记为"已到期"）
- 进入页面时自动检测持有中产品是否已到期并更新状态

### 📈 图表

- **银行资产分布**：按银行汇总持有中产品的本金，圆盘饼图（外圈名称+金额，内圈百分比）
- **到期时间分布**：1个月内 / 1–3个月 / 4–6个月 / 7–12个月 / 1年以上
- 仅统计持有中的产品
- 柔和明亮配色

### 🏦 账户

- 银行账户增删改查
- 每张卡片显示：首字图标（彩色）、银行名称、卡类型、关联持有产品数、本金总额
- 点击卡片弹出该账户的产品列表（含持有中/已到期 Tab，Tab 吸顶）
- 编辑和删除按钮使用 `@click.stop` 阻止冒泡，不会误触弹出层

### 🧮 计算

- **计算收益**：输入本金、年化利率、期限 → 计算到期本息、预期收益、到期日
- **计算利率**：输入本金、收益、期限 → 反算年化利率
- 支持年/月两种期限单位

---

## 目录结构

```
理财/
├── src/
│   ├── main.js                 # 入口，挂载 App、Pinia、Router，配置状态栏
│   ├── App.vue                 # 根组件，底部 Tab 布局
│   ├── style.css               # 全局样式
│   ├── router/index.js         # 路由配置
│   ├── db/
│   │   └── index.js            # Dexie 数据库初始化
│   ├── stores/
│   │   ├── account.js          # 账户状态（CRUD）
│   │   └── product.js          # 产品状态（CRUD + 到期检测 + 排序 + 即将到期）
│   ├── views/
│   │   ├── Home.vue            # 概览页
│   │   ├── Product.vue         # 产品管理页
│   │   ├── Chart.vue           # 图表统计页
│   │   ├── Account.vue         # 银行账户页
│   │   └── Calculator.vue      # 计算器页
│   ├── components/
│   │   ├── ProductCard.vue     # 产品卡片
│   │   └── AccountCard.vue     # 账户卡片
│   └── utils/
│       └── calculator.js       # 核心计算函数
├── android/                    # Capacitor Android 工程
├── index.html
├── package.json
├── vite.config.js
└── capacitor.config.json
```

## 数据库

### accounts（银行账户）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | 自增 | 主键 |
| name | string | 银行名称 |
| type | string | 卡类型 |
| createdAt | ISO string | 创建时间 |

### products（理财产品）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | 自增 | 主键 |
| name | string | 产品名称（可自动生成） |
| accountId | number | 关联银行账户 |
| principal | number | 本金（元） |
| annualRate | number | 年化利率（%） |
| startDate | string | 存入日期 (YYYY-MM-DD) |
| periodValue | number | 期限数值 |
| periodUnit | string | 期限单位（年 / 月） |
| endDate | string | 到期日期（自动计算） |
| maturityAmount | number | 到期本息（自动计算） |
| status | string | 状态（holding / matured） |
| note | string | 备注 |
| createdAt | ISO string | 创建时间 |

## 核心计算

采用**单利**公式：

- 到期日 = 存入日 + 期限天数（年 × 365，月 × 30）
- 年化比例 = 年 → `periodValue / 1`，月 → `periodValue / 12`
- 预期收益 = 本金 × (年化利率 ÷ 100) × 年化比例
- 到期本息 = 本金 + 预期收益
- 剩余天数 = 到期日 − 今天
- 持有进度 = 已过天数 ÷ 总天数 × 100%

## 开发指南（从零开始）

以下步骤适用于 Windows 系统，macOS/Linux 大同小异。

---

### 第一步：安装必需软件

在开始之前，电脑上需要安装以下工具：

**1. Node.js（版本 18 或以上）**

- 打开浏览器，访问 https://nodejs.org
- 下载左侧的 LTS 版本（长期支持版）
- 双击安装包，一路点"下一步"完成安装
- 安装完成后，打开终端（Win+R 输入 `cmd` 回车），验证安装：

```bash
node -v     # 会显示版本号，如 v18.20.0
npm -v      # 会显示版本号，如 10.5.0
```

**2. Java JDK 17**

- 访问 https://adoptium.net 下载 JDK 17（选择 `.msi` 安装包）
- 安装时勾选"设置 JAVA_HOME 环境变量"
- 验证安装：

```bash
java -version    # 会显示 openjdk version "17.0.x"
```

**3. Android SDK（仅打包 APK 时需要）**

> 如果只是在浏览器中开发预览，可以跳过这一步。只有需要生成 APK 安装包时才需要。

- 下载 Android SDK Command-line Tools：
  https://developer.android.com/studio#command-line-tools-downloads
- 解压到某个目录，例如 `C:\Android\cmdline-tools\`
- 设置环境变量 `ANDROID_HOME` 指向 `C:\Android\`
- 通过 SDK Manager 安装必要组件：

```bash
sdkmanager "platforms;android-35" "build-tools;35.0.0" "platform-tools"
```

---

### 第二步：打开项目并安装依赖

在终端中进入项目目录：

```bash
cd \理财
```

安装所有项目依赖（需要联网，约 2–5 分钟）：

```bash
npm install
```

看到类似 `added 500 packages` 的提示即为成功。如果下载速度慢，可以临时使用国内镜像：

```bash
npm install --registry=https://registry.npmmirror.com
```

---

### 第三步：启动开发服务器（浏览器中预览）

```bash
npm run dev
```

启动后会输出类似：

```
  VITE v8.x.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

在浏览器打开 `http://localhost:5173` 即可看到应用。此时对代码的任何修改保存后浏览器都会**自动刷新**。

按 `Ctrl+C` 可停止开发服务器。

---

### 第四步：构建 Web 产物

当开发完成、准备打包 APK 时，首先构建 Web 产物：

```bash
npm run build
```

完成后会在项目根目录生成 `dist/` 文件夹，里面是所有网页资源（HTML、JS、CSS）。

---

### 第五步：同步到 Android 工程

将 Web 产物复制到 Android 工程中：

```bash
npx cap copy
```

这条命令会把 `dist/` 的内容拷贝到 `android/app/src/main/assets/` 目录下。

---

### 第六步：修复 Capacitor 生成的配置文件（重要）

> ⚠️ 每次执行 `npx cap sync` 或 `npx cap add android` 后，Capacitor 会自动重写部分 Gradle 文件，导致编译出错。以下三步修复**每次都要做**。

**修复 1：android/app/capacitor.build.gradle**

打开该文件，找到 `JavaVersion.VERSION_21`，改为 `VERSION_17`（文件中有两处）。

**修复 2：android/capacitor-cordova-android-plugins/build.gradle**

打开文件，在顶部 `buildscript { repositories {` 块中添加阿里云镜像：

```groovy
maven { url 'https://maven.aliyun.com/repository/public' }
maven { url 'https://maven.aliyun.com/repository/google' }
maven { url 'https://maven.aliyun.com/repository/gradle-plugin' }
maven { url 'https://maven.aliyun.com/repository/central' }
```

同样将该文件中的 `JavaVersion.VERSION_21` 改为 `VERSION_17`。

**修复 3：node_modules/@capacitor/status-bar/android/build.gradle**

同样添加上述 4 行阿里云镜像，并将 `VERSION_21` 改为 `VERSION_17`。

---

### 第七步：配置 Gradle（国内网络加速）

由于国内网络访问 Google 和 Gradle 官方源较慢，需要给 Gradle 配置镜像。

打开 Gradle 配置目录 `C:\Users\<你的用户名>\.gradle\`，新建文件 `init.gradle`（如果不存在），写入：

```groovy
allprojects {
    repositories {
        maven { url 'https://maven.aliyun.com/repository/public' }
        maven { url 'https://maven.aliyun.com/repository/google' }
        maven { url 'https://maven.aliyun.com/repository/gradle-plugin' }
        maven { url 'https://maven.aliyun.com/repository/central' }
        google()
        mavenCentral()
    }
}
```

同时在 `gradle/wrapper/gradle-wrapper.properties` 中将 `distributionUrl` 改为华为镜像：

```
distributionUrl=https\://mirrors.huaweicloud.com/gradle/gradle-8.14.3-bin.zip
```

---

### 第八步：修改版本号（每次打包前必做）

打开 [android/app/build.gradle](android/app/build.gradle)，递增版本号：

```groovy
versionCode 3          // 每次 +1
versionName "1.2"      // 只递增第二位数字（1.1 → 1.2 → 1.3 → ...）
```

---

### 第九步：打包 APK

在项目根目录下执行：

```bash
cd android
./gradlew assembleDebug
```

首次打包会下载 Gradle 和依赖包，需等待 5–15 分钟（视网速而定）。看到 `BUILD SUCCESSFUL` 即为成功。

生成的 APK 文件位于：
```
android/app/build/outputs/apk/debug/app-debug.apk
```

将此文件传输到手机即可安装。

---

### 第十步：安装到手机

- **方式一（USB 连接）**：手机开启 USB 调试模式，连接电脑后执行：
  ```bash
  adb install android/app/build/outputs/apk/debug/app-debug.apk
  ```
- **方式二（直接传输）**：通过微信、QQ 等方式将 APK 发送到手机，点击安装（需允许"安装未知来源应用"）。

---

### 常用命令速查

| 命令 | 作用 |
|------|------|
| `npm install` | 安装项目依赖 |
| `npm run dev` | 启动浏览器开发预览 |
| `npm run build` | 构建 Web 产物（输出到 dist/） |
| `npx cap copy` | 同步 Web → Android |
| `npx cap sync` | 同步 Web + 更新插件（会重置 Gradle 配置！） |
| `./gradlew assembleDebug` | 打包 Debug APK |
| `./gradlew clean` | 清理构建缓存 |

## 版本记录

| 版本 | versionCode | 说明 |
|------|-------------|------|
| 1.0 | 1 | 初始版本 |
| 1.1 | 2 | 图表优化、产品排序、账户交互修复 |
| 1.2 | 3 | 概览页移除点击跳转、日期限制、详细 README |
| 1.3 | 4 | 即将到期改为 30 天、图表标签换行、圆盘 65% |
