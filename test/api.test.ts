/**
 * API 接口测试脚本
 * 使用 HTTP REST 进行接口测试
 */

import axios from 'axios';

// 配置
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:9201';
const API_BASE = `${BASE_URL}/api/function`;
const CONFIG_API_BASE = `${BASE_URL}/api/config`;
const DB_API_BASE = `${BASE_URL}/api/database`;

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message: string) {
  log(`✅ ${message}`, colors.green);
}

function logError(message: string) {
  log(`❌ ${message}`, colors.red);
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, colors.blue);
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, colors.yellow);
}

// 测试结果统计
const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: [] as string[],
};

// 测试辅助函数
async function test(name: string, testFn: () => Promise<void>) {
  testResults.total++;
  try {
    log(`\n${colors.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
    log(`测试: ${name}`, colors.cyan);
    log(`${colors.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
    await testFn();
    testResults.passed++;
    logSuccess(`测试通过: ${name}`);
  } catch (error: any) {
    testResults.failed++;
    const errorMsg = error.message || String(error);
    testResults.errors.push(`${name}: ${errorMsg}`);
    logError(`测试失败: ${name}`);
    logError(`错误: ${errorMsg}`);
    if (error.response) {
      logError(`响应状态: ${error.response.status}`);
      logError(`响应数据: ${JSON.stringify(error.response.data, null, 2)}`);
    }
  }
}

// 测试用例

/**
 * 1. 测试数据库状态
 */
async function testDatabaseStatus() {
  const response = await axios.get(`${DB_API_BASE}/status`);
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const data = response.data.data;
  logInfo(`数据库连接状态: ${data.connected ? '已连接' : '未连接'}`);
  logInfo(`数据库名称: ${data.database}`);
  logInfo(`数据库主机: ${data.host}`);
  logInfo(`当前记录数: ${data.totalRecords || 0}`);
  
  if (!data.connected) {
    logWarning('数据库未连接，将使用 JSON 文件存储');
  }
}

/**
 * 2. 测试拉取 JSON 数据
 */
async function testGetJsonData() {
  const response = await axios.get(`${API_BASE}/json`);
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const data = response.data.data;
  if (!Array.isArray(data)) {
    throw new Error('返回数据不是数组格式');
  }
  
  logInfo(`拉取到 ${data.length} 条数据`);
  
  if (data.length > 0) {
    const firstItem = data[0];
    logInfo(`第一条数据示例:`);
    logInfo(`  ID: ${firstItem.id || 'N/A'}`);
    logInfo(`  功能名称: ${firstItem.function || 'N/A'}`);
    logInfo(`  对标软件: ${firstItem.competitor || 'N/A'}`);
    logInfo(`  目标年份: ${firstItem.targetYear || 'N/A'}`);
  }
}

/**
 * 3. 测试获取列表数据（分页）
 */
async function testGetListData() {
  // 测试基本分页
  const response1 = await axios.get(`${API_BASE}/list`, {
    params: {
      page: 1,
      pageSize: 10,
    },
  });
  
  if (response1.data.code !== 200) {
    throw new Error(`状态码错误: ${response1.data.code}`);
  }
  
  const data1 = response1.data.data;
  logInfo(`分页查询结果:`);
  logInfo(`  当前页: ${data1.page}`);
  logInfo(`  每页大小: ${data1.pageSize}`);
  logInfo(`  总记录数: ${data1.total}`);
  logInfo(`  当前页记录数: ${data1.list.length}`);
  
  // 测试筛选
  const response2 = await axios.get(`${API_BASE}/list`, {
    params: {
      page: 1,
      pageSize: 5,
      clientGroup: data1.list[0]?.clientGroup || '',
    },
  });
  
  if (response2.data.code !== 200) {
    throw new Error(`筛选查询状态码错误: ${response2.data.code}`);
  }
  
  const data2 = response2.data.data;
  logInfo(`筛选查询结果 (clientGroup=${data1.list[0]?.clientGroup}):`);
  logInfo(`  总记录数: ${data2.total}`);
  logInfo(`  当前页记录数: ${data2.list.length}`);
  
  // 测试关键词搜索
  if (data1.list.length > 0 && data1.list[0].function) {
    const keyword = data1.list[0].function.substring(0, 3);
    const response3 = await axios.get(`${API_BASE}/list`, {
      params: {
        page: 1,
        pageSize: 10,
        keyword,
      },
    });
    
    if (response3.data.code !== 200) {
      throw new Error(`关键词搜索状态码错误: ${response3.data.code}`);
    }
    
    const data3 = response3.data.data;
    logInfo(`关键词搜索结果 (keyword=${keyword}):`);
    logInfo(`  总记录数: ${data3.total}`);
  }
}

/**
 * 4. 测试获取表格数据
 */
async function testGetTableData() {
  const response = await axios.get(`${API_BASE}/table`);
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const data = response.data.data;
  logInfo(`表格数据:`);
  logInfo(`  行数: ${data.rows?.length || 0}`);
  logInfo(`  列数: ${data.columns?.length || 0}`);
  logInfo(`  矩阵数据项数: ${Object.keys(data.matrix || {}).length}`);
}

/**
 * 5. 测试获取文件列表
 */
async function testGetFiles() {
  const response = await axios.get(`${API_BASE}/files`);
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const files = response.data.data;
  logInfo(`文件列表:`);
  logInfo(`  文件数量: ${files.length}`);
  
  if (files.length > 0) {
    logInfo(`  最新文件: ${files[0].name}`);
    logInfo(`  文件大小: ${(files[0].size / 1024).toFixed(2)} KB`);
  }
}

/**
 * 6. 测试加载文件
 */
async function testLoadFile() {
  // 先获取文件列表
  const filesResponse = await axios.get(`${API_BASE}/files`);
  const files = filesResponse.data.data;
  
  if (files.length === 0) {
    logWarning('没有可用的备份文件，跳过加载测试');
    return;
  }
  
  // 加载第一个 JSON 文件
  const jsonFile = files.find((f: any) => f.type === 'json');
  if (!jsonFile) {
    logWarning('没有找到 JSON 文件，跳过加载测试');
    return;
  }
  
  const response = await axios.get(`${API_BASE}/load`, {
    params: {
      filename: jsonFile.name,
    },
  });
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const data = response.data.data;
  logInfo(`加载文件: ${jsonFile.name}`);
  logInfo(`  数据条数: ${data.length}`);
}

/**
 * 7. 测试导入数据（如果数据库已连接）
 */
async function testImportData() {
  // 先检查数据库状态
  const statusResponse = await axios.get(`${DB_API_BASE}/status`);
  const status = statusResponse.data.data;
  
  if (!status.connected) {
    logWarning('数据库未连接，跳过导入测试');
    return;
  }
  
  // 获取文件列表
  const filesResponse = await axios.get(`${API_BASE}/files`);
  const files = filesResponse.data.data;
  
  if (files.length === 0) {
    logWarning('没有可用的备份文件，跳过导入测试');
    return;
  }
  
  // 使用最新的 JSON 文件进行导入测试
  const jsonFile = files.find((f: any) => f.type === 'json');
  if (!jsonFile) {
    logWarning('没有找到 JSON 文件，跳过导入测试');
    return;
  }
  
  logInfo(`准备导入文件: ${jsonFile.name}`);
  
  const response = await axios.post(`${API_BASE}/import`, {
    filename: jsonFile.name,
  });
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const result = response.data.data;
  logInfo(`导入结果:`);
  logInfo(`  总计: ${result.total} 条`);
  logInfo(`  新增: ${result.inserted} 条`);
  logInfo(`  更新: ${result.updated} 条`);
  logInfo(`  错误: ${result.errors.length} 条`);
  
  if (result.errors.length > 0) {
    logWarning('导入过程中有错误:');
    result.errors.forEach((err: string) => {
      logWarning(`  - ${err}`);
    });
  }
}

/**
 * 8. 测试保存数据
 */
async function testSaveData() {
  // 先获取一些数据
  const jsonResponse = await axios.get(`${API_BASE}/json`);
  const allData = jsonResponse.data.data;
  
  if (allData.length === 0) {
    logWarning('没有数据可保存，跳过保存测试');
    return;
  }
  
  // 只保存前 5 条作为测试
  const testData = allData.slice(0, 5);
  
  logInfo(`准备保存 ${testData.length} 条数据`);
  
  const response = await axios.post(`${API_BASE}/save`, {
    format: 'json',
    data: testData,
  });
  
  if (response.data.code !== 200) {
    throw new Error(`状态码错误: ${response.data.code}`);
  }
  
  const result = response.data.data;
  logInfo(`保存结果:`);
  logInfo(`  保存条数: ${result.count}`);
  if (result.jsonFile) {
    logInfo(`  文件名: ${result.jsonFile}`);
  }
}

// 主测试函数
async function runTests() {
  log(`\n${colors.cyan}╔═══════════════════════════════════════════════════════════╗${colors.reset}`);
  log(`${colors.cyan}║${colors.reset}           API 接口测试开始                          ${colors.cyan}║${colors.reset}`);
  log(`${colors.cyan}╚═══════════════════════════════════════════════════════════╝${colors.reset}`);
  log(`测试服务器: ${BASE_URL}\n`);
  
  try {
    // 运行所有测试
    await test('数据库状态检查', testDatabaseStatus);
    await test('拉取 JSON 数据', testGetJsonData);
    await test('获取列表数据（分页、筛选、搜索）', testGetListData);
    await test('获取表格数据', testGetTableData);
    await test('获取文件列表', testGetFiles);
    await test('加载文件', testLoadFile);
    await test('导入数据到数据库', testImportData);
    await test('保存数据', testSaveData);
    
  } catch (error: any) {
    logError(`测试执行出错: ${error.message}`);
  }
  
  // 输出测试结果摘要
  log(`\n${colors.cyan}╔═══════════════════════════════════════════════════════════╗${colors.reset}`);
  log(`${colors.cyan}║${colors.reset}           测试结果摘要                              ${colors.cyan}║${colors.reset}`);
  log(`${colors.cyan}╚═══════════════════════════════════════════════════════════╝${colors.reset}`);
  log(`总测试数: ${testResults.total}`);
  logSuccess(`通过: ${testResults.passed}`);
  if (testResults.failed > 0) {
    logError(`失败: ${testResults.failed}`);
  } else {
    log(`失败: ${testResults.failed}`, colors.reset);
  }
  
  if (testResults.errors.length > 0) {
    log(`\n${colors.red}错误详情:${colors.reset}`);
    testResults.errors.forEach((err, index) => {
      logError(`${index + 1}. ${err}`);
    });
  }
  
  // 退出码
  process.exit(testResults.failed > 0 ? 1 : 0);
}

// 运行测试
runTests().catch((error) => {
  logError(`测试运行失败: ${error.message}`);
  process.exit(1);
});

