const userType = document.getElementById("userType");
const userGoal = document.getElementById("userGoal");
const userTime = document.getElementById("userTime");
const generatePlan = document.getElementById("generatePlan");
const resultBox = document.getElementById("resultBox");

const plans = {
  creator: {
    title: "口播账号起号路径",
    tools: "ChatGPT/豆包写脚本，Codex整理流程，剪映完成口播剪辑。",
    service: "适合承接到高智女孩口播选题生成器、7天内容实操营。"
  },
  office: {
    title: "职场效率提升路径",
    tools: "ChatGPT/Kimi做资料总结，DeepSeek做思路拆解，NotebookLM沉淀知识。",
    service: "适合承接到AI工具小白包、提示词模板和效率陪练课。"
  },
  offline: {
    title: "线下AI安装陪练路径",
    tools: "先配置常用AI工具，再给一份手机和电脑双端上手清单。",
    service: "适合承接到线下安装服务、1小时陪练和小班课。"
  },
  business: {
    title: "企业AI知识库路径",
    tools: "先整理企业资料、话术和案例，再搭建客服、销售或培训助手。",
    service: "适合承接到企业AI诊断、知识库搭建和团队培训。"
  }
};

const goalText = {
  start: "第一步别贪多，先选3个高频工具，把一个真实任务跑通。",
  content: "重点先搭内容流水线：选题、脚本、封面、录屏、剪辑、发布。",
  install: "先解决账号、网络、订阅、文件管理和常用模板，降低上手门槛。",
  knowledge: "先做资料盘点和问答边界，再决定用什么模型和知识库方案。"
};

const timeText = {
  15: "每天15分钟适合做轻量打卡，先完成工具熟悉和一个小任务。",
  30: "每天30分钟可以做7天计划，每天完成一个可复用模板。",
  60: "每天1小时以上可以直接进入项目制训练，边做边复盘。"
};

function generateSuggestion() {
  if (!userType || !userGoal || !userTime || !resultBox) {
    return;
  }

  const typePlan = plans[userType.value] || plans.creator;
  const goalPlan = goalText[userGoal.value] || goalText.start;
  const timePlan = timeText[userTime.value] || timeText["30"];

  resultBox.innerHTML = `
    <span>你的初步路径</span>
    <strong>${typePlan.title}</strong>
    <p>${goalPlan}</p>
    <p>${timePlan}</p>
    <p><b>推荐工具：</b>${typePlan.tools}</p>
    <p><b>后续承接：</b>${typePlan.service}</p>
  `;
}

if (generatePlan) {
  generatePlan.addEventListener("click", generateSuggestion);
}
