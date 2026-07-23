/**
 * WorkHoursAnalysis Controller（类形式）
 * 负责工时分析页面的业务逻辑
 */

import { ref, computed, watch, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useWorkHoursStore, type WorkHoursRecord } from '../stores/workHoursStore';
import { useFunctionStore } from '../stores/functionStore';
import * as echarts from 'echarts';
import ExcelJS from 'exceljs';

export class WorkHoursAnalysisController {
  // 状态属性（使用 ref）
  attributesExpanded = ref(true);
  activeSubTab = ref<'import' | 'list' | 'chart'>('import'); // 初始值，构造函数中会重新设置
  fileInput = ref<HTMLInputElement>();
  selectedUserNames = ref<string[]>([]);
  selectedFunctionIds = ref<number[]>([]);
  selectedMonths = ref<string[]>([]);
  chartRef = ref<HTMLDivElement>();
  showFunctionIdsDialog = ref(false);
  chartType = ref<'line' | 'bar' | 'scatter' | 'pie' | 'radar'>('line');
  selectedUserForDetail = ref<string>('');
  detailChartType = ref<'line' | 'bar' | 'radar'>('line'); // 单人图表的图表类型
  detailChartRef = ref<HTMLDivElement>();
  private detailChartInstance: echarts.ECharts | null = null;
  
  // 私有属性
  private workHoursStore = useWorkHoursStore();
  private functionStore = useFunctionStore();
  private chartInstance: echarts.ECharts | null = null;
  private chartResizeObserver: ResizeObserver | null = null;
  private chartResizeFrame: number | null = null;
  // 用于跟踪鼠标是否指向数据点
  private hoveringDataPoint = ref(false);
  private hoveredSeriesName = ref<string | null>(null);
  // 导入日志
  public importLogs = ref<string[]>([]);
  // 当前悬停的用户名（用于显示在图表容器的 title 中）
  public currentHoveredUser = ref<string | null>(null);
  
  // 格式化时间范围（根据月份数组和dataZoom状态）
  public formatTimeRange = (months: string[], start: number, end: number): string => {
    if (months.length === 0) return '';
    if (start === 0 && end === 100) {
      // 显示全部时间范围
      return `${months[0]} ~ ${months[months.length - 1]}`;
    }
    // 计算实际显示的月份索引
    const startIndex = Math.floor((start / 100) * months.length);
    const endIndex = Math.ceil((end / 100) * months.length) - 1;
    const startMonth = months[Math.max(0, startIndex)] || months[0];
    const endMonth = months[Math.min(months.length - 1, endIndex)] || months[months.length - 1];
    return `${startMonth} ~ ${endMonth}`;
  };
  
  // 根据时间范围过滤月份
  private getFilteredMonths = (months: string[], start: number, end: number): string[] => {
    if (months.length === 0) return [];
    if (start === 0 && end === 100) {
      // 显示全部月份
      return months;
    }
    // 计算实际显示的月份索引
    const startIndex = Math.floor((start / 100) * months.length);
    const endIndex = Math.ceil((end / 100) * months.length) - 1;
    return months.slice(Math.max(0, startIndex), Math.min(months.length, endIndex + 1));
  };
  
  // 格式化滑块提示（将百分比转换为月份）
  public formatSliderTooltip = (value: number): string => {
    const stats = this.monthlyStatistics.value;
    if (stats.months.length === 0) return '';
    
    const index = Math.floor((value / 100) * stats.months.length);
    const monthIndex = Math.max(0, Math.min(stats.months.length - 1, index));
    return stats.months[monthIndex] || '';
  };
  
  // 计算属性（使用 computed）
  userNames = computed(() => this.workHoursStore.userNames);
  functionIds = computed(() => this.workHoursStore.functionIds);
  months = computed(() => this.workHoursStore.months);
  
  // 获取功能ID的显示文本（ID + 功能名）
  getFunctionDisplayText = (functionId: number): string => {
    const functionItem = this.functionStore.getFunctionById(functionId);
    if (functionItem && functionItem.function) {
      return `${functionId} - ${functionItem.function}`;
    }
    return `功能 ${functionId}`;
  };
  
  filteredRecords = computed(() => {
    return this.workHoursStore.filteredRecords({
      userNames: this.selectedUserNames.value.length > 0 ? this.selectedUserNames.value : undefined,
      functionIds: this.selectedFunctionIds.value.length > 0 ? this.selectedFunctionIds.value : undefined,
      months: this.selectedMonths.value.length > 0 ? this.selectedMonths.value : undefined,
    });
  });
  
  monthlyStatistics = computed(() => {
    const stats = new Map<string, Map<string, number>>(); // month -> userName -> hours
    
    this.filteredRecords.value.forEach(record => {
      // 提取月份
      const monthMatch = record.workDate.match(/(\d{4}年\d{1,2}月)/);
      if (!monthMatch || !monthMatch[1]) return;
      
      const month = monthMatch[1];
      const userName = record.userName;
      const hours = record.hours || 0;
      
      if (!stats.has(month)) {
        stats.set(month, new Map());
      }
      
      const userMap = stats.get(month)!;
      userMap.set(userName, (userMap.get(userName) || 0) + hours);
    });
    
    // 转换为数组格式，按时间排序（先按年份，再按月份）
    const monthList = Array.from(stats.keys()).sort((a, b) => {
      const matchA = a.match(/(\d{4})年(\d{1,2})月/);
      const matchB = b.match(/(\d{4})年(\d{1,2})月/);
      
      if (!matchA || !matchB || !matchA[1] || !matchA[2] || !matchB[1] || !matchB[2]) return 0;
      
      const yearA = parseInt(matchA[1], 10);
      const monthA = parseInt(matchA[2], 10);
      const yearB = parseInt(matchB[1], 10);
      const monthB = parseInt(matchB[2], 10);
      
      if (yearA !== yearB) {
        return yearA - yearB;
      }
      return monthA - monthB;
    });
    const userList = Array.from(new Set(
      this.filteredRecords.value.map(r => r.userName)
    )).sort();
    
    // 根据图表类型和月份数量决定使用哪种图表类型
    const effectiveChartType = monthList.length === 1 && this.chartType.value === 'line' ? 'bar' : this.chartType.value;
    
    // 饼图需要特殊处理
    if (effectiveChartType === 'pie') {
      // 饼图：根据时间范围过滤月份，然后按用户汇总总工时
      const savedTimeRange = this.workHoursStore.mainChartTimeRange;
      const filteredMonths = this.getFilteredMonths(
        monthList,
        savedTimeRange.start,
        savedTimeRange.end
      );
      
      const userTotalHours = new Map<string, number>();
      userList.forEach(userName => {
        const total = filteredMonths.reduce((sum, month) => {
          const userMap = stats.get(month);
          return sum + (userMap?.get(userName) || 0);
        }, 0);
        userTotalHours.set(userName, total);
      });
      
      const pieData = Array.from(userTotalHours.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
      
      return {
        months: monthList, // 保留所有月份用于时间范围计算
        users: userList,
        series: [{
          name: '工时分布',
          type: 'pie' as const,
          data: pieData,
          radius: ['40%', '70%'],
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        }],
        pieData,
        stats,
      };
    }
    
    // 雷达图需要特殊处理
    if (effectiveChartType === 'radar') {
      // 计算最大工时值用于雷达图指标
      let maxHours = 0;
      userList.forEach(userName => {
        monthList.forEach(month => {
          const userMap = stats.get(month);
          const hours = userMap?.get(userName) || 0;
          if (hours > maxHours) maxHours = hours;
        });
      });
      // 计算合理的最大值：至少是 10 的倍数，且留 20% 余量
      let maxValue = Math.ceil(maxHours * 1.2);
      // 如果 maxValue 太小，至少设为 10
      if (maxValue < 10) maxValue = 10;
      // 向上取整到最近的 10 的倍数，使刻度更易读
      maxValue = Math.ceil(maxValue / 10) * 10;
      // 确保 max 值能被 splitNumber (4) 整除，避免 alignTicks 警告
      // 使用 4 段分割，刻度间隔更合理
      const splitNumber = 4;
      // 计算理想的间隔值（向上取整）
      const idealInterval = Math.ceil(maxValue / splitNumber);
      // 确保 max 值能被 splitNumber 整除
      maxValue = idealInterval * splitNumber;
      // 如果 maxValue 小于原始计算值，再增加一个间隔
      if (maxValue < Math.ceil(maxHours * 1.2)) {
        maxValue = (idealInterval + 1) * splitNumber;
      }
      
      const indicator = monthList.map(month => ({ 
        name: month, 
        max: maxValue,
        min: 0, // 明确设置 min 为 0
      }));
      
      return {
        months: monthList,
        users: userList,
        series: userList.map(userName => ({
          name: userName,
          type: 'radar' as const,
          data: [{
            value: monthList.map(month => {
              const userMap = stats.get(month);
              return userMap?.get(userName) || 0;
            }),
            name: userName,
          }],
        })),
        indicator,
        stats,
      };
    }
    
    // 定义不同的点形状，用于区分不同用户（超过数量时会循环使用）
    // ECharts 原生支持的 symbol 类型有限，我们使用所有可用的类型
    // 如果需要更多区分度，可以通过组合颜色（已有）+ 形状来区分
    const symbolTypes: Array<string | 'circle' | 'rect' | 'roundRect' | 'triangle' | 'diamond' | 'pin' | 'arrow'> = [
      'circle',      // 圆形
      'rect',        // 矩形
      'roundRect',   // 圆角矩形
      'triangle',    // 三角形
      'diamond',     // 菱形
      'pin',         // 大头针
      'arrow',       // 箭头
      // 使用自定义 SVG path 创建更多形状
      'path://M0,0 L10,0 L5,10 Z',  // 倒三角形
      'path://M5,0 L10,5 L5,10 L0,5 Z',  // 五边形
      'path://M5,0 L10,3 L8,8 L2,8 L0,3 Z',  // 五角星（简化）
      'path://M0,5 L5,0 L10,5 L5,10 Z',  // 旋转的菱形
      'path://M5,0 L10,10 L0,10 Z',  // 正三角形
      'path://M0,0 L10,0 L10,10 L0,10 Z',  // 正方形（与rect类似但用path）
      'path://M5,0 L10,5 L5,10 L0,5 Z',  // 旋转的正方形
      'path://M0,5 L5,0 L10,5 L5,10 Z',  // 菱形（与diamond类似但用path）
      'path://M2,0 L8,0 L10,5 L8,10 L2,10 L0,5 Z',  // 六边形
      'path://M5,0 L10,2 L8,8 L2,8 L0,2 Z',  // 五边形（另一种）
      'path://M0,0 L10,0 L10,5 L5,10 L0,5 Z',  // 梯形
      'path://M5,0 L10,5 L5,10 L0,5 L5,0 Z',  // 星形（简化）
      'path://M0,5 L5,0 L10,5 L5,10 L0,5 Z',  // 菱形（另一种）
    ];
    
    // 注意：ECharts 原生只支持7种形状，我们通过自定义 SVG path 扩展到了20种
    // 如果用户数量超过20个，形状会循环使用
    // 结合颜色（10种）+ 形状（20种），最多可以区分 200 种组合
    
    // 折线图、柱状图、散点图
    const series = userList.map((userName, index) => ({
      name: userName,
      type: effectiveChartType,
      data: monthList.map(month => {
        const userMap = stats.get(month);
        return userMap?.get(userName) || 0;
      }),
      smooth: effectiveChartType === 'line',
      // 为不同用户分配不同的点形状
      symbol: effectiveChartType === 'scatter' || effectiveChartType === 'line' 
        ? symbolTypes[index % symbolTypes.length] 
        : undefined,
      symbolSize: effectiveChartType === 'scatter' ? 8 : (effectiveChartType === 'line' ? 6 : undefined),
      barWidth: effectiveChartType === 'bar' ? undefined : undefined, // 使用自适应宽度
      barMinWidth: effectiveChartType === 'bar' ? 5 : undefined, // 最小宽度5px
      barMaxWidth: effectiveChartType === 'bar' ? undefined : undefined, // 不设置最大宽度，让ECharts自动计算
    }));
    
    return {
      months: monthList,
      users: userList,
      series,
      stats,
    };
  });
  
  constructor() {
    // 初始化 tab（根据数据情况和上次访问位置）
    this.activeSubTab.value = this.getInitialTab();
    
    this.initializeWatchers();
    
    // 监听 tab 切换，保存到 localStorage
    watch(this.activeSubTab, (newTab) => {
      localStorage.setItem('workHoursAnalysis_activeTab', newTab);
    });
  }

  /**
   * 获取初始 tab
   * 优先级：1. localStorage 中保存的上次访问位置（如果有数据）
   *        2. 有数据时显示图表，无数据时显示导入
   */
  private getInitialTab(): 'import' | 'list' | 'chart' {
    const savedTab = localStorage.getItem('workHoursAnalysis_activeTab') as 'import' | 'list' | 'chart' | null;
    const hasData = this.workHoursStore.records.length > 0;
    
    // 如果有保存的 tab 且有效
    if (savedTab && (savedTab === 'import' || savedTab === 'list' || savedTab === 'chart')) {
      // 如果保存的是图表 tab 但没有数据，则显示导入 tab
      if (savedTab === 'chart' && !hasData) {
        return 'import';
      }
      return savedTab;
    }
    
    // 没有保存的 tab，根据数据情况决定
    return hasData ? 'chart' : 'import';
  }
  
  // 初始化 Watchers（私有）
  private initializeWatchers() {
    // 监听筛选条件变化，更新图表
    watch([this.selectedUserNames, this.selectedFunctionIds, this.selectedMonths, this.filteredRecords], () => {
      nextTick(() => {
        this.updateChart();
      });
    }, { deep: true });
    
    // 监听图表类型变化
    watch(this.chartType, () => {
      nextTick(() => {
        this.updateChart();
      });
    });
    
    // 监听主图表时间范围变化（用于雷达图的 dataZoom）
    watch(() => this.workHoursStore.mainChartTimeRange, () => {
      nextTick(() => {
        this.updateChart();
      });
    }, { deep: true });
    
    // 监听单人图表时间范围变化（用于雷达图的 dataZoom）
    watch(() => this.workHoursStore.detailChartTimeRange, () => {
      nextTick(() => {
        this.updateDetailChart();
      });
    }, { deep: true });
    
    // 监听用户列表变化，如果当前没有选中用户，默认选择第一个
    watch(this.userNames, (newUserNames) => {
      if (newUserNames.length > 0 && !this.selectedUserForDetail.value) {
        const firstUser = newUserNames[0];
        if (firstUser) {
          this.selectedUserForDetail.value = firstUser;
        }
      }
    }, { immediate: true });
    
    // 监听选中用户变化，更新单人图表
    watch(this.selectedUserForDetail, () => {
      nextTick(() => {
        this.updateDetailChart();
      });
    });
    
    // 监听单人图表类型变化，更新图表
    watch(this.detailChartType, () => {
      nextTick(() => {
        this.updateDetailChart();
      });
    });
    
    // 监听子 tab 切换
    watch(this.activeSubTab, (newTab) => {
      // 保存到 localStorage（已在 constructor 中处理，这里只处理图表初始化）
      if (newTab === 'chart') {
        nextTick(() => {
          this.initChart();
          this.initDetailChart();
          this.observeChartContainers();
          this.scheduleChartResize();
        });
      }
    });
    
    // 监听数据变化，如果从无数据变为有数据，且当前在导入 tab，则切换到图表 tab
    watch(() => this.workHoursStore.records.length, (newLength, oldLength) => {
      if (oldLength === 0 && newLength > 0 && this.activeSubTab.value === 'import') {
        // 首次导入数据后，自动切换到图表 tab
        this.activeSubTab.value = 'chart';
      }
    });
  }
  
  // 初始化生命周期（需要在 Vue 组件的 setup 中调用）
  public initializeLifecycle() {
      const handleResize = () => {
        this.scheduleChartResize();
      };

      if (typeof ResizeObserver !== 'undefined') {
        this.chartResizeObserver = new ResizeObserver(handleResize);
      }

      // 如果切换到图表页，初始化图表
      if (this.activeSubTab.value === 'chart') {
        nextTick(() => {
          this.initChart();
          this.initDetailChart();
          this.observeChartContainers();
          this.scheduleChartResize();
        });
      }
      
      // 监听窗口大小变化
      window.addEventListener('resize', handleResize);
      
    // 返回清理函数
    return () => {
        window.removeEventListener('resize', handleResize);
        this.chartResizeObserver?.disconnect();
        this.chartResizeObserver = null;
        if (this.chartResizeFrame !== null) {
          cancelAnimationFrame(this.chartResizeFrame);
          this.chartResizeFrame = null;
        }
        if (this.chartInstance) {
          this.chartInstance.dispose();
        }
      if (this.detailChartInstance) {
        this.detailChartInstance.dispose();
      }
    };
  }
  
  // 公共方法（使用箭头函数确保 this 绑定）
  handleImport = () => {
    this.fileInput.value?.click();
  };
  
  handleFileChange = async (e: Event) => {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;
    
    // 验证文件类型
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      ElMessage.error('只支持 .xlsx 和 .xls 格式的文件');
      target.value = '';
      return;
    }
    
    try {
      // 读取 Excel 文件
      const arrayBuffer = await file.arrayBuffer();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(arrayBuffer);
      
      // 获取第一个工作表
      const worksheet = workbook.worksheets[0];
      if (!worksheet) {
        ElMessage.error('Excel 文件中没有工作表');
        target.value = '';
        return;
      }
      
      // 读取所有行（保留单元格对象以便获取原始值和类型）
      const rows: Array<{ values: any[]; cells: any[] }> = [];
      worksheet.eachRow((row, _rowNumber) => {
        const rowData: any[] = [];
        const cellData: any[] = [];
        row.eachCell({ includeEmpty: true }, (cell) => {
          rowData.push(cell.value);
          cellData.push(cell);
        });
        rows.push({ values: rowData, cells: cellData });
      });
      
      if (rows.length < 2) {
        ElMessage.error('Excel 文件至少需要包含表头和一行数据');
        target.value = '';
        return;
      }
      
      // 解析表头
      const firstRow = rows[0];
      if (!firstRow || !firstRow.values) {
        ElMessage.error('Excel 文件表头格式错误');
        target.value = '';
        return;
      }
      
      const headers = firstRow.values.map((h: any) => {
        const value = h?.text || h?.toString() || '';
        return String(value).toLowerCase().trim();
      });
      
      // 查找列索引
      const monthIndex = headers.findIndex(h => 
        h === 'month' || h === 'workdate' || h === '日期' || h === '月份'
      );
      const nameIndex = headers.findIndex(h => 
        h === 'name' || h === 'username' || h === '姓名' || h === '用户名'
      );
      const hoursIndex = headers.findIndex(h => 
        h === 'hours' || h === '工时' || h === '小时'
      );
      const functionIdIndex = headers.findIndex(h => 
        h === 'functionid' || h === 'function_id' || h === '功能id' || h === '功能ID'
      );
      
      if (monthIndex === -1 || nameIndex === -1 || hoursIndex === -1) {
        ElMessage.error('Excel 文件必须包含以下列：month/workDate（月份）、name/userName（姓名）、hours（工时）');
        target.value = '';
        return;
      }
      
      // 将 Excel 日期序列号转换为日期字符串
      const convertExcelDate = (cell: any, value: any): string => {
        // 如果已经是 Date 对象
        if (value instanceof Date) {
          const year = value.getFullYear();
          const month = value.getMonth() + 1;
          const day = value.getDate();
          return `${year}年${month}月${day}日`;
        }
        
        // 如果是数字（可能是 Excel 日期序列号）
        if (typeof value === 'number') {
          // Excel 日期序列号范围：1 到 1000000（大约 2739 年）
          // 检查单元格格式是否为日期格式
          const isDateFormat = cell && cell.numFmt && (
            cell.numFmt.includes('yyyy') || 
            cell.numFmt.includes('mm') || 
            cell.numFmt.includes('dd') ||
            cell.numFmt.includes('m/d') ||
            cell.numFmt.includes('y/m')
          );
          
          // 如果格式是日期，或者数字在合理范围内，转换为日期
          if (isDateFormat || (value >= 1 && value <= 1000000)) {
            // Excel 日期序列号从 1900-01-01 开始（但 Excel 错误地认为 1900 是闰年）
            // 所以需要减去 1 天来修正（实际上是从 1899-12-30 开始）
            const excelEpoch = new Date(1899, 11, 30); // 1899-12-30
            const date = new Date(excelEpoch.getTime() + (value - 1) * 24 * 60 * 60 * 1000);
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const day = date.getDate();
            return `${year}年${month}月${day}日`;
          }
          // 如果数字不在合理范围内，当作普通数字处理
          return String(value);
        }
        
        // 如果是字符串
        if (typeof value === 'string') {
          return value.trim();
        }
        
        // 如果是对象（可能是 ExcelJS 的富文本对象）
        if (typeof value === 'object' && value !== null) {
          if ('text' in value) {
            return String(value.text || '').trim();
          }
          if ('richText' in value) {
            // 处理富文本
            return String(value.richText || '').trim();
          }
        }
        
        return String(value || '').trim();
      };
      
      // 解析数据
      const records: WorkHoursRecord[] = [];
      for (let i = 1; i < rows.length; i++) {
        const rowData = rows[i];
        if (!rowData || !rowData.values || rowData.values.length === 0) continue;
        
        const getCellValue = (index: number): any => {
          if (index === -1) return null;
          return rowData.values[index];
        };
        
        const getCell = (index: number): any => {
          if (index === -1) return null;
          return rowData.cells[index];
        };
        
        // 获取日期单元格的原始值和单元格对象
        const dateCell = getCell(monthIndex);
        const dateCellValue = getCellValue(monthIndex);
        let workDate = convertExcelDate(dateCell, dateCellValue);
        
        // 获取其他字段
        const nameCellValue = getCellValue(nameIndex);
        const userName = typeof nameCellValue === 'object' && nameCellValue !== null && 'text' in nameCellValue
          ? String(nameCellValue.text || '').trim()
          : String(nameCellValue || '').trim();
        
        const hoursCellValue = getCellValue(hoursIndex);
        const hoursStr = typeof hoursCellValue === 'object' && hoursCellValue !== null && 'text' in hoursCellValue
          ? String(hoursCellValue.text || '')
          : String(hoursCellValue || '');
        const hours = parseFloat(hoursStr) || 0;
        
        const functionIdCellValue = functionIdIndex !== -1 ? getCellValue(functionIdIndex) : null;
        const functionIdStr = typeof functionIdCellValue === 'object' && functionIdCellValue !== null && 'text' in functionIdCellValue
          ? String(functionIdCellValue.text || '')
          : String(functionIdCellValue || '0');
        const functionId = parseInt(functionIdStr) || 0;
        
        if (!workDate || !userName || hours <= 0) {
          continue; // 跳过无效数据
        }
        
        records.push({
          workDate,
          userName,
          hours,
          functionId,
        });
      }
      
      if (records.length === 0) {
        ElMessage.error('未能从 Excel 文件中解析出有效数据');
        target.value = '';
        return;
      }
      
      // 去重处理：相同人员+workDate 的记录，保留旧数据，抛弃新数据
      const existingRecords = this.workHoursStore.records;
      const existingKeys = new Set<string>();
      
      // 建立现有记录的 key 集合
      existingRecords.forEach(record => {
        const key = `${record.userName}_${record.workDate}`;
        existingKeys.add(key);
      });
      
      // 过滤出新记录（不重复的）
      const newRecords: WorkHoursRecord[] = [];
      let skippedCount = 0;
      const duplicateLogs: string[] = [];
      
      records.forEach((record, index) => {
        const key = `${record.userName}_${record.workDate}`;
        if (existingKeys.has(key)) {
          // 如果已存在，跳过（不累加，直接抛弃新数据）
          skippedCount++;
          // 记录重复数据的详细信息（行号从2开始，因为第1行是表头）
          duplicateLogs.push(`第 ${index + 2} 行数据重复：${record.userName} - ${record.workDate} - ${record.hours.toFixed(1)} 小时`);
        } else {
          // 新记录
          newRecords.push(record);
          existingKeys.add(key); // 添加到集合中，避免新记录之间重复
        }
      });
      
      // 更新导入日志
      this.importLogs.value = [];
      if (duplicateLogs.length > 0) {
        this.importLogs.value.push(`发现 ${duplicateLogs.length} 条重复数据：`);
        this.importLogs.value.push(...duplicateLogs);
      }
      if (newRecords.length > 0) {
        this.importLogs.value.push(`\n将导入 ${newRecords.length} 条新记录`);
      }
      
      if (newRecords.length === 0 && skippedCount > 0) {
        ElMessage.warning(`所有 ${records.length} 条记录都已存在，已跳过重复记录`);
        target.value = '';
        return;
      }
      
      // 确认导入
      try {
        const message = skippedCount > 0
          ? `将导入 ${newRecords.length} 条新记录，跳过 ${skippedCount} 条重复记录，是否继续？`
          : `将导入 ${newRecords.length} 条新记录，是否继续？`;
        
        await ElMessageBox.confirm(
          message,
          '确认导入',
          {
            type: 'info',
            confirmButtonText: '确认导入',
            cancelButtonText: '取消',
          }
        );
      } catch {
        target.value = '';
        return;
      }
      
      // 保存到 store（添加新记录）
      this.workHoursStore.addRecords(newRecords);
      
      const successMessage = skippedCount > 0
        ? `成功导入 ${newRecords.length} 条新记录，跳过 ${skippedCount} 条重复记录`
        : `成功导入 ${newRecords.length} 条新记录`;
      
      ElMessage.success(successMessage);
      
      // 切换到列表页
      this.activeSubTab.value = 'list';
      
      target.value = '';
    } catch (error: any) {
      console.error('导入失败:', error);
      ElMessage.error(`导入失败: ${error.message || '未知错误'}`);
      target.value = '';
    }
  };
  
  handleDeleteRecords = async (indices: number[]) => {
    try {
      await ElMessageBox.confirm(
        `确定要删除选中的 ${indices.length} 条记录吗？`,
        '确认删除',
        {
          type: 'warning',
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
        }
      );
      
      this.workHoursStore.removeRecords(indices);
      ElMessage.success('删除成功');
    } catch {
      // 用户取消
    }
  };
  
  handleClearAll = async () => {
    try {
      await ElMessageBox.confirm(
        '确定要清空所有工时记录吗？此操作不可恢复！',
        '确认清空',
        {
          type: 'warning',
          confirmButtonText: '确认清空',
          cancelButtonText: '取消',
        }
      );
      
      this.workHoursStore.clearRecords();
      ElMessage.success('已清空所有记录');
    } catch {
      // 用户取消
    }
  };

  handleSelectFunctionId = (functionId: number) => {
    if (!this.selectedFunctionIds.value.includes(functionId)) {
      this.selectedFunctionIds.value.push(functionId);
    }
    this.showFunctionIdsDialog.value = false;
    ElMessage.success(`已选择功能ID: ${functionId}`);
  };

  // 切换到上一个用户
  handlePreviousUser = () => {
    const userList = this.userNames.value;
    if (userList.length === 0) return;
    
    const currentIndex = userList.indexOf(this.selectedUserForDetail.value);
    if (currentIndex === -1) {
      // 如果当前没有选中用户，选择第一个
      const firstUser = userList[0];
      if (firstUser) {
        this.selectedUserForDetail.value = firstUser;
      }
    } else {
      // 选择上一个用户（循环）
      const prevIndex = currentIndex === 0 ? userList.length - 1 : currentIndex - 1;
      const prevUser = userList[prevIndex];
      if (prevUser) {
        this.selectedUserForDetail.value = prevUser;
      }
    }
  };

  // 切换到下一个用户
  handleNextUser = () => {
    const userList = this.userNames.value;
    if (userList.length === 0) return;
    
    const currentIndex = userList.indexOf(this.selectedUserForDetail.value);
    if (currentIndex === -1) {
      // 如果当前没有选中用户，选择第一个
      const firstUser = userList[0];
      if (firstUser) {
        this.selectedUserForDetail.value = firstUser;
      }
    } else {
      // 选择下一个用户（循环）
      const nextIndex = currentIndex === userList.length - 1 ? 0 : currentIndex + 1;
      const nextUser = userList[nextIndex];
      if (nextUser) {
        this.selectedUserForDetail.value = nextUser;
      }
    }
  };
  
  // 处理雷达图时间范围滑块变化（主图表）
  handleRadarTimeRangeChange = (value: number | [number, number]) => {
    const range = Array.isArray(value) ? value : [0, 100];
    this.workHoursStore.updateMainChartTimeRange({
      start: range[0],
      end: range[1],
    });
    // 更新图表（使用防抖，避免频繁更新）
    nextTick(() => {
      this.updateChart();
    });
  };
  
  // 处理雷达图时间范围滑块变化（单人图表）
  handleDetailRadarTimeRangeChange = (value: number | [number, number]) => {
    const range = Array.isArray(value) ? value : [0, 100];
    this.workHoursStore.updateDetailChartTimeRange({
      start: range[0],
      end: range[1],
    });
    // 更新图表（使用防抖，避免频繁更新）
    nextTick(() => {
      this.updateDetailChart();
    });
  };

  // 将日期字符串转换为 Date 对象用于排序
  private parseDateString(dateStr: string): Date | null {
    if (!dateStr) return null;
    
    // 匹配格式：YYYY年M月D日 或 YYYY年M月
    const match = dateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})?日?/);
    if (!match || !match[1] || !match[2]) return null;
    
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1; // 月份从 0 开始
    const day = match[3] ? parseInt(match[3], 10) : 1; // 如果没有日期，默认为 1
    
    return new Date(year, month, day);
  }

  // 日期排序方法
  sortByDate = (a: WorkHoursRecord, b: WorkHoursRecord): number => {
    const dateA = this.parseDateString(a.workDate);
    const dateB = this.parseDateString(b.workDate);
    
    if (!dateA && !dateB) return 0;
    if (!dateA) return 1;
    if (!dateB) return -1;
    
    return dateA.getTime() - dateB.getTime();
  };
  
  // 私有方法
  private observeChartContainers = () => {
    if (!this.chartResizeObserver) return;
    if (this.chartRef.value) this.chartResizeObserver.observe(this.chartRef.value);
    if (this.detailChartRef.value) this.chartResizeObserver.observe(this.detailChartRef.value);
  };

  private scheduleChartResize = () => {
    if (this.chartResizeFrame !== null) {
      cancelAnimationFrame(this.chartResizeFrame);
    }

    this.chartResizeFrame = requestAnimationFrame(() => {
      this.chartResizeFrame = null;
      if (this.chartInstance && this.chartRef.value?.clientWidth) {
        this.chartInstance.resize();
      }
      if (this.detailChartInstance && this.detailChartRef.value?.clientWidth) {
        this.detailChartInstance.resize();
      }
    });
  };

  private initChart = () => {
    if (!this.chartRef.value) return;
    
    // 检查 DOM 元素的尺寸，如果为 0 则延迟初始化
    if (this.chartRef.value.clientWidth === 0 || this.chartRef.value.clientHeight === 0) {
      // 延迟初始化，等待 DOM 渲染完成
      setTimeout(() => {
        if (this.chartRef.value && this.chartRef.value.clientWidth > 0 && this.chartRef.value.clientHeight > 0) {
          this.initChart();
        }
      }, 100);
      return;
    }
    
    if (this.chartInstance) {
      this.chartInstance.dispose();
    }
    
    this.chartInstance = echarts.init(this.chartRef.value);
    
    // 监听鼠标事件，检测是否指向数据点或曲线
    this.chartInstance.on('mouseover', (params: any) => {
      // 如果鼠标指向系列（数据点或曲线）
      if (params && params.componentType === 'series') {
        this.hoveringDataPoint.value = true;
        // 对于饼图，用户名在 params.name 中；对于其他图表，用户名在 params.seriesName 中
        const userName = this.chartType.value === 'pie' ? (params.name || params.seriesName) : params.seriesName;
        this.hoveredSeriesName.value = userName;
        this.currentHoveredUser.value = userName; // 更新当前悬停的用户
      } else {
        // 鼠标在坐标轴或其他区域
        this.hoveringDataPoint.value = false;
        this.hoveredSeriesName.value = null;
        this.currentHoveredUser.value = null;
      }
    });
    
    // 监听鼠标移动事件，检测是否在曲线上（折线图的线条）
    // 在 item 模式下，mousemove 事件会在鼠标接近数据点或曲线时触发
    this.chartInstance.on('mousemove', (params: any) => {
      // 如果鼠标在系列上（数据点或曲线）
      if (params && params.componentType === 'series') {
        this.hoveringDataPoint.value = true;
        // 对于饼图，用户名在 params.name 中；对于其他图表，用户名在 params.seriesName 中
        const userName = this.chartType.value === 'pie' ? (params.name || params.seriesName) : params.seriesName;
        this.hoveredSeriesName.value = userName;
        this.currentHoveredUser.value = userName; // 更新当前悬停的用户
      } else {
        // 鼠标不在系列上
        this.hoveringDataPoint.value = false;
        this.hoveredSeriesName.value = null;
        this.currentHoveredUser.value = null;
      }
    });
    
    // 监听点击事件，点击曲线后切换到单人图表
    this.chartInstance.on('click', (params: any) => {
      if (params && params.componentType === 'series') {
        // 对于饼图，用户名在 params.name 中；对于其他图表，用户名在 params.seriesName 中
        let userName: string | null = null;
        
        if (this.chartType.value === 'pie') {
          // 饼图：用户名在 params.name 中
          userName = params.name || null;
        } else {
          // 其他图表：用户名在 params.seriesName 中
          userName = params.seriesName || null;
        }
        
        if (userName) {
          // 获取当前主图表的时间范围并传递给单人图表
          const currentOption = this.chartInstance?.getOption() as any;
          if (currentOption && currentOption.dataZoom && currentOption.dataZoom.length > 0) {
            const sliderZoom = currentOption.dataZoom.find((dz: any) => dz.type === 'slider');
            if (sliderZoom) {
              const timeRange = {
                start: sliderZoom.start || 0,
                end: sliderZoom.end || 100,
              };
              // 保存到store，这样单人图表会使用这个时间范围
              this.workHoursStore.updateDetailChartTimeRange(timeRange);
            }
          }
          // 设置选中的用户，切换到单人图表
          this.selectedUserForDetail.value = userName;
          // 显示提示信息
          ElMessage.success(`已切换到 ${userName} 的详细图表`);
        }
      }
    });
    
    // 监听dataZoom事件，保存时间范围
    this.chartInstance.on('datazoom', (params: any) => {
      if (params && params.start !== undefined && params.end !== undefined) {
        this.workHoursStore.updateMainChartTimeRange({
          start: params.start,
          end: params.end,
        });
      }
    });
    
    this.chartInstance.on('mouseout', () => {
      // 清除状态
      this.hoveringDataPoint.value = false;
      this.hoveredSeriesName.value = null;
      this.currentHoveredUser.value = null;
    });
    
    // 监听全局鼠标离开事件，确保鼠标离开图表时清除状态
    if (this.chartRef.value) {
      this.chartRef.value.addEventListener('mouseleave', () => {
        this.hoveringDataPoint.value = false;
        this.hoveredSeriesName.value = null;
      });
    }
    
    this.updateChart();
  };
  
  public updateChart = () => {
    if (!this.chartInstance) return;
    
    const stats = this.monthlyStatistics.value;
    
    if (stats.months.length === 0 || stats.users.length === 0) {
      this.chartInstance.setOption({
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'middle',
          textStyle: {
            color: '#999',
            fontSize: 16,
          },
        },
      });
      return;
    }
    
    // 生成颜色列表（为每个用户分配不同颜色）
    const colors = [
      '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
      '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#ff9f7f',
    ];
    
    let option: echarts.EChartsOption;
    
    // 获取时间范围（用于显示在title中）
    const timeRange = this.formatTimeRange(
      stats.months,
      this.workHoursStore.mainChartTimeRange.start,
      this.workHoursStore.mainChartTimeRange.end
    );
    
    // 饼图配置
    if (this.chartType.value === 'pie' && 'pieData' in stats) {
      const pieData = (stats as any).pieData;
      // 为每个用户分配不同颜色
      const pieDataWithColors = pieData.map((item: any, index: number) => ({
        ...item,
        itemStyle: {
          color: colors[index % colors.length],
        },
      }));
      
      option = {
        title: {
          text: timeRange ? `工时分布（饼图）\n${timeRange}` : '工时分布（饼图）',
          left: 'center',
          textStyle: {
            fontSize: 16,
            fontWeight: 'bold',
          },
          subtextStyle: {
            fontSize: 12,
            color: '#666',
          },
        },
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} 小时 ({d}%)',
        },
        legend: {
          orient: 'vertical',
          left: 'left',
          data: stats.users,
        },
        series: [{
          name: '工时分布',
          type: 'pie',
          radius: ['40%', '70%'],
          data: pieDataWithColors,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        }],
      };
    }
    // 雷达图配置
    else if (this.chartType.value === 'radar' && 'indicator' in stats) {
      // 恢复保存的时间范围
      const savedTimeRange = this.workHoursStore.mainChartTimeRange;
      
      // 根据时间范围过滤月份
      const filteredMonths = this.getFilteredMonths(
        stats.months,
        savedTimeRange.start,
        savedTimeRange.end
      );
      
      // 根据过滤后的月份重新构建indicator和series数据
      // 先提取过滤后的数据值，然后根据这些值重新计算 max
      const filteredSeriesData = stats.series.map((s: any) => {
        const originalValues = s.data[0].value;
        return filteredMonths.map(month => {
          const monthIndex = stats.months.indexOf(month);
          return monthIndex >= 0 ? originalValues[monthIndex] : 0;
        });
      });
      
      // 根据过滤后的数据重新计算最大工时值
      let maxHours = 0;
      filteredSeriesData.forEach(values => {
        const max = Math.max(...values, 0);
        if (max > maxHours) maxHours = max;
      });
      
      // 计算合理的最大值：至少是 10 的倍数，且留 20% 余量
      let maxValue = Math.ceil(maxHours * 1.2);
      // 如果 maxValue 太小，至少设为 10
      if (maxValue < 10) maxValue = 10;
      // 向上取整到最近的 10 的倍数，使刻度更易读
      maxValue = Math.ceil(maxValue / 10) * 10;
      // 确保 max 值能被 splitNumber (4) 整除，避免 alignTicks 警告
      // 使用 4 段分割，刻度间隔更合理
      const splitNumber = 4;
      // 计算理想的间隔值（向上取整）
      const idealInterval = Math.ceil(maxValue / splitNumber);
      // 确保 max 值能被 splitNumber 整除
      maxValue = idealInterval * splitNumber;
      // 如果 maxValue 小于原始计算值，再增加一个间隔
      if (maxValue < Math.ceil(maxHours * 1.2)) {
        maxValue = (idealInterval + 1) * splitNumber;
      }
      
      const filteredIndicator = filteredMonths.map(month => ({
        name: month,
        max: maxValue,
        min: 0, // 明确设置 min 为 0
      }));
      
      const filteredSeries = stats.series.map((s: any, index: number) => {
        return {
          ...s,
          data: [{
            value: filteredSeriesData[index],
            name: s.name,
          }],
          itemStyle: {
            color: colors[index % colors.length],
          },
        };
      });
      
      option = {
        title: {
          text: timeRange ? `工时分布（雷达图）\n${timeRange}` : '工时分布（雷达图）',
          left: 'center',
          top: 10,
          textStyle: {
            fontSize: 16,
            fontWeight: 'bold',
          },
          subtextStyle: {
            fontSize: 12,
            color: '#666',
          },
        },
        tooltip: {
          trigger: 'item',
        },
        legend: {
          data: stats.users,
          top: timeRange ? 60 : 40,
        },
        radar: {
          indicator: filteredIndicator,
          radius: '70%', // 设置雷达图半径为容器的70%，使其更大
          center: ['50%', timeRange ? '58%' : '55%'], // 调整中心位置，稍微下移以容纳标题和图例
          splitNumber: 4, // 使用 4 段分割，与 max 值计算保持一致
          axisName: {
            show: true,
          },
          axisLine: {
            show: true,
          },
          splitArea: {
            show: true,
          },
        },
        series: filteredSeries,
      };
    }
    // 折线图、柱状图、散点图配置
    else {
      // 恢复保存的时间范围
      const savedTimeRange = this.workHoursStore.mainChartTimeRange;
      
      option = {
      title: {
        text: timeRange ? `工时趋势分析\n${timeRange}` : '工时趋势分析',
        left: 'center',
        top: 10,
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold',
        },
        subtextStyle: {
          fontSize: 12,
          color: '#666',
        },
      },
      tooltip: {
          trigger: 'item', // 使用 item 模式，可以检测数据点和曲线
        axisPointer: {
          type: 'cross',
            label: {
              backgroundColor: '#6a7985',
            },
        },
        formatter: (params: any) => {
            // item 模式下，params 是单个对象
            if (params && !Array.isArray(params)) {
              // 显示当前系列的信息（包括曲线上的点）
              return `${params.axisValue || params.name || ''}<br/>${params.marker}${params.seriesName}: ${params.value.toFixed(1)} 小时`;
            }
            return '';
          },
          triggerOn: 'mousemove',
          confine: true,
          // 确保在曲线上也能显示 tooltip
          enterable: true,
      },
      legend: {
        data: stats.users,
        top: timeRange ? 60 : 40,
        type: 'scroll',
        orient: 'horizontal',
          // 移除 selectedMode: 'single'，允许显示所有曲线
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: timeRange ? '20%' : '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
          boundaryGap: this.chartType.value === 'bar',
        data: stats.months,
        axisLabel: {
          rotate: 45,
        },
      },
      yAxis: {
        type: 'value',
        name: '工时（小时）',
        axisLabel: {
          formatter: '{value}',
        },
      },
        series: stats.series.map((s, index) => {
          const seriesConfig: any = {
        ...s,
        itemStyle: {
          color: colors[index % colors.length],
        },
            emphasis: {
              focus: 'series', // 鼠标悬停时只高亮当前系列
              blurScope: 'coordinateSystem', // 其他系列变淡
              lineStyle: s.type === 'line' ? {
                width: 4, // 高亮时线条加粗
                shadowBlur: 10,
                shadowColor: colors[index % colors.length],
              } : undefined,
              itemStyle: {
                shadowBlur: 10,
                shadowColor: colors[index % colors.length],
              },
            },
            blur: {
              // 非激活状态的样式
              lineStyle: s.type === 'line' ? {
                opacity: 0.15, // 其他线条变淡
              } : undefined,
              itemStyle: {
                opacity: 0.15, // 其他点变淡
              },
            },
          };
          
          // 柱状图设置最小宽度
          if (s.type === 'bar') {
            seriesConfig.barMinWidth = 5;
            // 不设置 barWidth，让 ECharts 自动计算宽度
            seriesConfig.emphasis = {
              focus: 'series',
              blurScope: 'coordinateSystem',
            };
            seriesConfig.blur = {
              itemStyle: {
                opacity: 0.1,
              },
            };
          }
          
          // 折线图设置线条样式
          if (s.type === 'line') {
            seriesConfig.lineStyle = {
          width: 2,
            };
            // 确保折线图可以触发 tooltip（包括曲线上的点）
            seriesConfig.triggerLineEvent = true; // 允许在曲线上触发事件
            // symbol 和 symbolSize 已经在 monthlyStatistics 中设置，这里不覆盖
            if (!seriesConfig.symbolSize) {
              seriesConfig.symbolSize = 6; // 如果没有设置，使用默认大小
            }
            // symbol 已经在 monthlyStatistics 中根据用户索引分配，这里不覆盖
          }
          
          return seriesConfig;
        }),
        dataZoom: this.chartType.value !== 'pie' && this.chartType.value !== 'radar' ? [
          {
            type: 'slider',
            show: true,
            xAxisIndex: [0],
            start: savedTimeRange.start,
            end: savedTimeRange.end,
          },
          {
            type: 'inside',
            xAxisIndex: [0],
            start: savedTimeRange.start,
            end: savedTimeRange.end,
          },
        ] : undefined,
      };
    }
    
    this.chartInstance.setOption(option, true);
    
    // 更新单人图表
    this.updateDetailChart();
  };
  
  // 初始化单人图表
  private initDetailChart = () => {
    if (!this.detailChartRef.value) return;
    
    // 检查 DOM 元素的尺寸，如果为 0 则延迟初始化
    if (this.detailChartRef.value.clientWidth === 0 || this.detailChartRef.value.clientHeight === 0) {
      // 延迟初始化，等待 DOM 渲染完成
      setTimeout(() => {
        if (this.detailChartRef.value && this.detailChartRef.value.clientWidth > 0 && this.detailChartRef.value.clientHeight > 0) {
          this.initDetailChart();
        }
      }, 100);
      return;
    }
    
    if (this.detailChartInstance) {
      this.detailChartInstance.dispose();
    }
    
    this.detailChartInstance = echarts.init(this.detailChartRef.value);
    
    // 监听dataZoom事件，保存时间范围
    this.detailChartInstance.on('datazoom', (params: any) => {
      if (params && params.start !== undefined && params.end !== undefined) {
        this.workHoursStore.updateDetailChartTimeRange({
          start: params.start,
          end: params.end,
        });
      }
    });
    
    this.updateDetailChart();
  };
  
  // 更新单人图表
  public updateDetailChart = () => {
    if (!this.detailChartInstance || !this.selectedUserForDetail.value) return;
    
    const stats = this.monthlyStatistics.value;
    
    if (stats.months.length === 0) {
      this.detailChartInstance.setOption({
        title: {
          text: '请选择用户查看详细数据',
          left: 'center',
          top: 'middle',
          textStyle: {
            color: '#999',
            fontSize: 14,
          },
        },
      });
      return;
    }
    
    const userName = this.selectedUserForDetail.value;
    // 直接从 monthlyStatistics 计算单人数据
    const monthStats = new Map<string, number>(); // month -> hours for selected user
    
    this.filteredRecords.value.forEach(record => {
      if (record.userName === userName) {
        const monthMatch = record.workDate.match(/(\d{4}年\d{1,2}月)/);
        if (monthMatch && monthMatch[1]) {
          const month = monthMatch[1];
          monthStats.set(month, (monthStats.get(month) || 0) + (record.hours || 0));
        }
      }
    });
    
    // 重新计算用户数据
    const userHoursData: number[] = [];
    stats.months.forEach(month => {
      const monthStats = new Map<string, number>();
      this.filteredRecords.value.forEach(record => {
        const monthMatch = record.workDate.match(/(\d{4}年\d{1,2}月)/);
        if (monthMatch && monthMatch[1] === month && record.userName === userName) {
          monthStats.set(userName, (monthStats.get(userName) || 0) + record.hours);
        }
      });
      userHoursData.push(monthStats.get(userName) || 0);
    });
    
    let option: echarts.EChartsOption;
    
    // 获取时间范围（用于显示在title中）
    const detailTimeRange = this.formatTimeRange(
      stats.months,
      this.workHoursStore.detailChartTimeRange.start,
      this.workHoursStore.detailChartTimeRange.end
    );
    
    // 根据图表类型生成不同的配置
    if (this.detailChartType.value === 'radar') {
      // 雷达图配置
      // 恢复保存的时间范围
      const savedDetailTimeRange = this.workHoursStore.detailChartTimeRange;
      
      // 根据时间范围过滤月份
      const filteredMonths = this.getFilteredMonths(
        stats.months,
        savedDetailTimeRange.start,
        savedDetailTimeRange.end
      );
      
      // 根据过滤后的月份提取对应的工时数据
      const filteredUserHoursData = filteredMonths.map(month => {
        const monthIndex = stats.months.indexOf(month);
        return monthIndex >= 0 ? userHoursData[monthIndex] : 0;
      });
      
      // 计算最大工时值：使用所有月份的数据，而不是过滤后的数据，确保 max 值稳定
      // 这样即使拖动滑块过滤月份，max 值也不会变化，避免刻度警告
      const allUserHoursData = stats.months.map(month => {
        const monthIndex = stats.months.indexOf(month);
        return monthIndex >= 0 ? userHoursData[monthIndex] : 0;
      });
      const maxHours = Math.max(...allUserHoursData, 0);
      
      // 计算合理的最大值：至少是 10 的倍数，且留 20% 余量
      let maxValue = Math.ceil(maxHours * 1.2);
      // 如果 maxValue 太小，至少设为 10
      if (maxValue < 10) maxValue = 10;
      // 向上取整到最近的 10 的倍数，使刻度更易读
      maxValue = Math.ceil(maxValue / 10) * 10;
      // 确保 max 值能被 splitNumber (4) 整除，避免 alignTicks 警告
      // 使用 4 段分割，刻度间隔更合理
      const splitNumber = 4;
      // 计算理想的间隔值（向上取整）
      const idealInterval = Math.ceil(maxValue / splitNumber);
      // 确保 max 值能被 splitNumber 整除
      maxValue = idealInterval * splitNumber;
      // 如果 maxValue 小于原始计算值，再增加一个间隔
      if (maxValue < Math.ceil(maxHours * 1.2)) {
        maxValue = (idealInterval + 1) * splitNumber;
      }
      
      const indicator = filteredMonths.map(month => ({
        name: month,
        max: maxValue,
        min: 0, // 明确设置 min 为 0
      }));
      
      option = {
        title: {
          text: detailTimeRange ? `${userName} - 工时详情（雷达图）\n${detailTimeRange}` : `${userName} - 工时详情（雷达图）`,
          left: 'center',
          top: 10,
          textStyle: {
            fontSize: 14,
            fontWeight: 'bold',
          },
          subtextStyle: {
            fontSize: 12,
            color: '#666',
          },
        },
        tooltip: {
          trigger: 'item',
        },
        radar: {
          indicator: indicator,
          radius: '70%', // 设置雷达图半径为容器的70%，使其更大
          center: ['50%', detailTimeRange ? '58%' : '55%'], // 调整中心位置
          splitNumber: 4, // 使用 4 段分割，与 max 值计算保持一致
          axisName: {
            show: true,
          },
          axisLine: {
            show: true,
          },
          splitArea: {
            show: true,
          },
        },
        series: [{
          name: userName,
          type: 'radar',
          data: [{
            value: filteredUserHoursData,
            name: userName,
          }],
          itemStyle: {
            color: '#5470c6',
          },
        }],
      };
    } else {
      // 折线图和柱状图配置
      const chartType = this.detailChartType.value;
      // 恢复保存的时间范围
      const savedDetailTimeRange = this.workHoursStore.detailChartTimeRange;
      
      option = {
        title: {
          text: detailTimeRange ? `${userName} - 工时详情\n${detailTimeRange}` : `${userName} - 工时详情`,
          left: 'center',
          textStyle: {
            fontSize: 14,
            fontWeight: 'bold',
          },
          subtextStyle: {
            fontSize: 12,
            color: '#666',
          },
        },
        tooltip: {
          trigger: 'axis',
          formatter: (params: any) => {
            if (!Array.isArray(params)) return '';
            const param = params[0];
            return `${param.axisValue}<br/>${param.marker}${param.seriesName}: ${param.value.toFixed(1)} 小时`;
          },
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          top: '15%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          boundaryGap: chartType === 'bar',
          data: stats.months,
          axisLabel: {
            rotate: 45,
          },
        },
        yAxis: {
          type: 'value',
          name: '工时（小时）',
        },
        series: [{
          name: userName,
          type: chartType,
          data: userHoursData,
          smooth: chartType === 'line',
          symbol: chartType === 'line' ? 'circle' : undefined,
          symbolSize: chartType === 'line' ? 6 : undefined,
          barMinWidth: chartType === 'bar' ? 5 : undefined,
          itemStyle: {
            color: '#5470c6',
          },
          emphasis: {
            itemStyle: {
              color: '#3ba272',
            },
          },
          lineStyle: chartType === 'line' ? {
            width: 2,
          } : undefined,
        }],
      dataZoom: [
        {
          type: 'slider',
          show: true,
          xAxisIndex: [0],
          start: savedDetailTimeRange.start,
          end: savedDetailTimeRange.end,
        },
        {
          type: 'inside',
          xAxisIndex: [0],
          start: savedDetailTimeRange.start,
          end: savedDetailTimeRange.end,
        },
      ],
    };
    }
    
    this.detailChartInstance.setOption(option, true);
  };
}

// 工厂函数（用于向后兼容）
export function useWorkHoursAnalysis() {
  return new WorkHoursAnalysisController();
}
