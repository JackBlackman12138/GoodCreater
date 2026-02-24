// --- 全局状态 ---
const GAME_STATE = {
    money: 1000000,
    month: 1,
    employees: [],
    projects: [],
    employeeIdCounter: 1,
    projectIdCounter: 1,
    pendingFireId: null
};

// 预设数据
const ROLES = ["程序", "美术", "策划", "QA", "运营", "市场"];
const PLATFORMS = ["PC (Steam)", "PS主机", "iOS", "Android"];

// --- 初始化与DOM ---
document.addEventListener("DOMContentLoaded", () => {
    initGame();
    document.getElementById("next-month-btn").addEventListener("click", nextMonth);
    document.getElementById("cancel-fire-btn").addEventListener("click", () => closeModal('fire-modal'));
    document.getElementById("confirm-fire-btn").addEventListener("click", executeFire);
    document.getElementById("new-project-btn").addEventListener("click", createDummyProject); // 原型演示用快捷立项
    document.getElementById("hire-btn").addEventListener("click", createDummyEmployee);
});

function initGame() {
    updateHeader();
    renderEmployees();
    renderProjects();
    console.log("🎮 《超神制作人》底层框架加载完毕！没有屎山代码！");
}

function updateHeader() {
    document.getElementById("money-display").innerText = GAME_STATE.money.toLocaleString();
    document.getElementById("month-display").innerText = GAME_STATE.month;
}

// --- 核心循环：进入下个月 ---
function nextMonth() {
    // 1. 发工资
    let totalSalary = 0;
    GAME_STATE.employees.forEach(emp => {
        totalSalary += emp.salary;
        // 模拟工作状态自然上升（压力积累）
        emp.status = Math.min(100, emp.status + Math.floor(Math.random() * 10) + 5); 
    });
    GAME_STATE.money -= totalSalary;

    // 2. 推进项目进度
    GAME_STATE.projects.forEach(proj => {
        processProjectStage(proj);
    });

    // 3. 随机事件判定 (5%概率触发演示事件)
    if (Math.random() < 0.05 && GAME_STATE.projects.length > 0) {
        triggerEvent_ArtRunAway();
    }

    // 4. 破产判定
    if (GAME_STATE.money < 0) {
        alert("现金流断裂！你的公司破产了，游戏结束！");
        location.reload();
    }

    GAME_STATE.month++;
    updateHeader();
    renderEmployees();
    renderProjects();
}

// --- 员工系统 (阈值与赔偿) ---
function createDummyEmployee() {
    const role = ROLES[Math.floor(Math.random() * ROLES.length)];
    const emp = {
        id: GAME_STATE.employeeIdCounter++,
        name: `打工人${Math.floor(Math.random()*1000)}号`,
        role: role,
        salary: 10000 + Math.floor(Math.random() * 5000),
        status: 50 // 0-30摆烂, 31-85积极, 86-100猝死边缘
    };
    GAME_STATE.employees.push(emp);
    renderEmployees();
}

function renderEmployees() {
    const list = document.getElementById("employee-list");
    list.innerHTML = "";
    GAME_STATE.employees.forEach(emp => {
        let statusColor = "var(--active)";
        let statusText = "积极干活";
        let borderColor = "var(--active)";
        
        if (emp.status <= 30) { statusColor = "var(--lazy)"; statusText = "消极怠工"; borderColor = "var(--lazy)"; }
        else if (emp.status >= 86) { statusColor = "var(--overwork)"; statusText = "濒临猝死"; borderColor = "var(--overwork)"; }

        const card = document.createElement("div");
        card.className = "employee-card";
        card.style.borderLeftColor = borderColor;
        card.innerHTML = `
            <div class="emp-header">
                <strong>[${emp.role}] ${emp.name}</strong>
                <span style="color:${statusColor}">${statusText} (压力:${emp.status}%)</span>
            </div>
            <div class="status-bar-bg">
                <div class="status-bar-fill" style="width: ${emp.status}%; background-color: ${statusColor}"></div>
            </div>
            <div class="emp-controls">
                月薪: <input type="number" value="${emp.salary}" onchange="updateSalary(${emp.id}, this.value)">
                <button class="btn" onclick="giveVacation(${emp.id})">批年假</button>
                <button class="btn danger-btn" onclick="requestFire(${emp.id})">开除</button>
            </div>
        `;
        list.appendChild(card);
    });
}

function updateSalary(id, newSalary) {
    const emp = GAME_STATE.employees.find(e => e.id === id);
    if(emp) {
        const old = emp.salary;
        emp.salary = parseInt(newSalary);
        // 降薪导致消极，加薪缓解压力并激发积极性
        if (emp.salary < old) emp.status = Math.max(0, emp.status - 30);
        else emp.status = 50; 
        renderEmployees();
    }
}

function giveVacation(id) {
    const emp = GAME_STATE.employees.find(e => e.id === id);
    if(emp) {
        emp.status = Math.max(0, emp.status - 40); // 休假大幅降压
        renderEmployees();
    }
}

// 核心功能：开除赔偿计算
function requestFire(id) {
    const emp = GAME_STATE.employees.find(e => e.id === id);
    GAME_STATE.pendingFireId = id;
    let desc = "";
    let cost = 0;

    if (emp.status <= 30) {
        cost = emp.salary; // N
        desc = `该员工严重消极怠工，依据劳动法开除只需支付补偿金 (N) = ￥${cost}`;
    } else if (emp.status <= 85) {
        cost = emp.salary * 2; // N+1 (按1个月代通知金算作N+1简化)
        desc = `该员工表现正常，属于常规裁员，需支付补偿金 (N+1) = ￥${cost}`;
    } else {
        cost = emp.salary * 3; // 2N+1 (恶意辞退孕育/过劳期员工)
        desc = `⚠️警告！该员工正处于疯狂加班的过劳状态，此时开除涉嫌恶意辞退，需支付高额赔偿金 (2N+1) = ￥${cost}`;
    }

    document.getElementById("fire-desc").innerText = desc;
    openModal("fire-modal");
}

function executeFire() {
    const empIndex = GAME_STATE.employees.findIndex(e => e.id === GAME_STATE.pendingFireId);
    const emp = GAME_STATE.employees[empIndex];
    
    let cost = emp.salary;
    if (emp.status > 30 && emp.status <= 85) cost = emp.salary * 2;
    else if (emp.status > 85) cost = emp.salary * 3;

    GAME_STATE.money -= cost;
    GAME_STATE.employees.splice(empIndex, 1);
    
    closeModal("fire-modal");
    updateHeader();
    renderEmployees();
}

// --- 项目与四阶段系统 ---
function createDummyProject() {
    const proj = {
        id: GAME_STATE.projectIdCounter++,
        name: "代号：深渊 (内购制)",
        type: "IAP", 
        stage: 1, // 1:研发, 2:发行准备, 3:正式上线, 4:长线运营
        progress: 0,
        quality: 10,
        cost: 0,
        revenue: 0,
        uaCost: 0, // 买量成本
        chartInstance: null,
        historyData: { labels: [], costs: [], profits: [], revs: [] }
    };
    GAME_STATE.projects.push(proj);
    renderProjects();
}

function processProjectStage(proj) {
    proj.cost += 50000; // 模拟每月固定研发/维护分摊成本

    if (proj.stage === 1) {
        proj.progress += 20; // 模拟研发进度
        proj.quality += Math.floor(Math.random() * 5);
        if (proj.progress >= 100) proj.stage = 2;
    } 
    else if (proj.stage === 2) {
        // 准备期，现实中这里需要玩家手动操作选平台，原型里模拟1个月后自动发售
        proj.stage = 3;
    }
    else if (proj.stage === 3 || proj.stage === 4) {
        // 上线及运营期：买量与收益计算
        if (proj.stage === 3) proj.stage = 4; // 首月OB后进入长线

        // 简易收入公式：基础流水 + 质量加成 + 买量加成
        let monthlyRev = 100000 + (proj.quality * 1000) + (proj.uaCost * 1.5);
        proj.revenue += monthlyRev;
        GAME_STATE.money += (monthlyRev - proj.uaCost);

        // 记录折线图数据
        proj.historyData.labels.push(`M${GAME_STATE.month}`);
        proj.historyData.costs.push(proj.cost + proj.uaCost);
        proj.historyData.revs.push(monthlyRev);
        proj.historyData.profits.push(monthlyRev - proj.uaCost);

        updateChart(proj);
    }
}

function renderProjects() {
    const list = document.getElementById("project-list");
    list.innerHTML = "";
    GAME_STATE.projects.forEach(proj => {
        const card = document.createElement("div");
        card.className = "project-card";
        
        let stagesHTML = `
            <div class="project-stages">
                <span class="stage-step ${proj.stage >= 1 ? 'active' : ''}">1. 研发(进度${proj.progress}%)</span>
                <span class="stage-step ${proj.stage >= 2 ? 'active' : ''}">2. 提审准备</span>
                <span class="stage-step ${proj.stage >= 3 ? 'active' : ''}">3. 正式OB</span>
                <span class="stage-step ${proj.stage >= 4 ? 'active' : ''}">4. 长线运营</span>
            </div>
        `;

        let controlHTML = "";
        if (proj.stage >= 3) {
            controlHTML = `
                <div style="margin-top:10px;">
                    <p>总流水: ￥${proj.revenue.toLocaleString()} | 当前质量分: ${proj.quality}</p>
                    <label>单月买量预算: </label>
                    <select onchange="updateUACost(${proj.id}, this.value)">
                        <option value="0">0 (不买量)</option>
                        <option value="30000">3万 (低烈度)</option>
                        <option value="100000">10万 (中烈度)</option>
                    </select>
                </div>
                <div class="chart-container">
                    <canvas id="chart-${proj.id}"></canvas>
                </div>
            `;
        }

        card.innerHTML = `
            <h3>${proj.name}</h3>
            ${stagesHTML}
            ${controlHTML}
        `;
        list.appendChild(card);

        // 如果项目在线，重绘图表
        if (proj.stage >= 3) {
            setTimeout(() => initOrUpdateChart(proj), 0);
        }
    });
}

function updateUACost(id, val) {
    const proj = GAME_STATE.projects.find(p => p.id === id);
    if(proj) proj.uaCost = parseInt(val);
}

// --- 图表系统 (Chart.js) ---
function initOrUpdateChart(proj) {
    const canvas = document.getElementById(`chart-${proj.id}`);
    if (!canvas) return;

    if (proj.chartInstance) {
        proj.chartInstance.data.labels = proj.historyData.labels;
        proj.chartInstance.data.datasets[0].data = proj.historyData.costs;
        proj.chartInstance.data.datasets[1].data = proj.historyData.revs;
        proj.chartInstance.data.datasets[2].data = proj.historyData.profits;
        proj.chartInstance.update();
    } else {
        const ctx = canvas.getContext('2d');
        proj.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: proj.historyData.labels,
                datasets: [
                    { label: '总成本', data: proj.historyData.costs, borderColor: '#ff5e5e', tension: 0.1 },
                    { label: '流水', data: proj.historyData.revs, borderColor: '#4ecca3', tension: 0.1 },
                    { label: '净利润', data: proj.historyData.profits, borderColor: '#ffb347', tension: 0.1 }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, color: '#e0e0e0' }
        });
    }
}

// --- 随机事件系统：地狱笑话 ---
function triggerEvent_ArtRunAway() {
    document.getElementById("event-title").innerText = "🚨 主美带队跑路";
    document.getElementById("event-desc").innerText = "薪资谈判破裂，主美带着半个美术组集体离职，并删除了部分本地未提交的代码！你打算怎么办？";
    
    const optionsContainer = document.getElementById("event-options");
    optionsContainer.innerHTML = `
        <button class="btn" onclick="resolveEvent(1)">A. 砸钱挖牛人 (-10万资金，质量+20)</button>
        <button class="btn" onclick="resolveEvent(2)">B. 内部提拔新人 (免费，但质量-15)</button>
        <button class="btn" onclick="resolveEvent(3)">C. 破罐破摔用AI画图 (50%大成，50%被喷退款)</button>
    `;
    openModal("event-modal");
}

function resolveEvent(choice) {
    let targetProject = GAME_STATE.projects[0]; // 简化：作用于第一个项目
    if (!targetProject) targetProject = { quality: 0 }; 

    if (choice === 1) {
        GAME_STATE.money -= 100000;
        targetProject.quality += 20;
    } else if (choice === 2) {
        targetProject.quality = Math.max(0, targetProject.quality - 15);
    } else if (choice === 3) {
        if (Math.random() > 0.5) {
            alert("大成功！AI抽象画风引领新潮流！项目质量暴增30！");
            targetProject.quality += 30;
        } else {
            alert("大失败！被全网抵制“劣质敷衍”，扣除5万公关费！");
            GAME_STATE.money -= 50000;
            targetProject.quality -= 10;
        }
    }
    
    updateHeader();
    closeModal("event-modal");
}

// --- 工具函数 ---
function openModal(id) { document.getElementById(id).classList.remove("hidden"); }
function closeModal(id) { document.getElementById(id).classList.add("hidden"); }