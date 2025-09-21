'use client';

import React, { useEffect, useRef, useState } from 'react';
import echarts from '@/components/charts/echartsCore';
import type { TooltipComponentOption } from 'echarts/components'
import { formatCurrency, formatPercent, tooltipLine } from '@/utils/format'
import { useAppStore } from '@/store/appStore'

interface ScenarioData {
  scenario: string;
  baseRevenue: number;    // 基础收益
  peakRevenue: number;    // 峰时收益
  valleyRevenue: number;  // 谷时收益
  totalRevenue: number;   // 总收益
  probability: number;    // 概率 %
}

interface RevenueSimulationChartProps {
  data: ScenarioData[];
  height?: number;
  title?: string;
  currency?: string;
}

const RevenueSimulationChart: React.FC<RevenueSimulationChartProps> = ({ 
  data, 
  height = 400, 
  title = "收益模拟分析 - 多场景对比",
  currency = "万元"
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const { theme } = useAppStore();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const calc = () => setIsDark(theme === 'system' ? mq.matches : theme === 'dark');
    calc();
    const onChange = () => calc();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => {
    if (!chartRef.current) return;

    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current, isDark ? 'dark' : undefined);

    // 准备堆叠柱状图数据
    const scenarios = data.map(item => item.scenario);
    const baseRevenueData = data.map(item => item.baseRevenue);
    const peakRevenueData = data.map(item => item.peakRevenue);
    const valleyRevenueData = data.map(item => item.valleyRevenue);
    const probabilityData = data.map(item => item.probability);

    const option = {
      title: { text: title, left: 'center', textStyle: { fontSize: 18, fontWeight: 'bold' } },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: function(params: unknown) {
          const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string }>;
          const scenario = paramArray[0].axisValue;
          const scenarioData = data.find(item => item.scenario === scenario);
          
          if (!scenarioData) return '';
          
          return `
            <div style="font-weight: bold; margin-bottom: 8px;">${scenario}</div>
            <div style="margin-bottom: 4px;">
              <span style="color: #00d4ff;">基础收益:</span> 
              <span style="font-weight: bold;">${scenarioData.baseRevenue.toFixed(1)} ${currency}</span>
            </div>
            <div style="margin-bottom: 4px;">
              <span style="color: #f59e0b;">峰时收益:</span> 
              <span style="font-weight: bold;">${scenarioData.peakRevenue.toFixed(1)} ${currency}</span>
            </div>
            <div style="margin-bottom: 4px;">
              <span style="color: #10b981;">谷时收益:</span> 
              <span style="font-weight: bold;">${scenarioData.valleyRevenue.toFixed(1)} ${currency}</span>
            </div>
            <div style="margin-bottom: 4px; border-top: 1px solid #334155; padding-top: 4px;">
              <span style="color: #e2e8f0;">总收益:</span> 
              <span style="font-weight: bold; color: #00d4ff;">${scenarioData.totalRevenue.toFixed(1)} ${currency}</span>
            </div>
            <div style="color: #94a3b8; font-size: 12px;">
              发生概率: ${scenarioData.probability.toFixed(1)}%
            </div>
          `;
        }
      },
      legend: { data: ['基础收益', '峰时收益', '谷时收益', '发生概率'], top: 40 },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: 80,
        containLabel: true
      },
      xAxis: { type: 'category', data: scenarios, axisLabel: { fontSize: 12, rotate: 30 } },
      yAxis: [
        {
          type: 'value',
          name: `收益 (${currency})`,
          position: 'left',
          splitLine: { show: true }
        },
        {
          type: 'value',
          name: '概率 (%)',
          position: 'right',
          axisLabel: { fontSize: 12, formatter: '{value}%' },
          splitLine: {
            show: false
          }
        }
      ],
      series: [
        {
          name: '基础收益',
          type: 'bar',
          stack: '收益',
          data: baseRevenueData,
          itemStyle: {
            color: '#00d4ff'
          },
          emphasis: {
            focus: 'series'
          }
        },
        {
          name: '峰时收益',
          type: 'bar',
          stack: '收益',
          data: peakRevenueData,
          itemStyle: {
            color: '#f59e0b'
          },
          emphasis: {
            focus: 'series'
          }
        },
        {
          name: '谷时收益',
          type: 'bar',
          stack: '收益',
          data: valleyRevenueData,
          itemStyle: {
            color: '#10b981'
          },
          emphasis: {
            focus: 'series'
          }
        },
        {
          name: '发生概率',
          type: 'line',
          yAxisIndex: 1,
          data: probabilityData,
          lineStyle: {
            color: '#8b5cf6',
            width: 3
          },
          itemStyle: {
            color: '#8b5cf6'
          },
          symbol: 'circle',
          symbolSize: 8,
          label: {
            show: true,
            position: 'top',
            formatter: '{c}%',
            color: '#8b5cf6',
            fontSize: 10
          }
        }
      ]
    };

    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color?: string; marker?: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        const scenario = paramArray[0].axisValue
        const scenarioData = data.find(item => item.scenario === scenario)
        if (!scenarioData) return ''
        let result = `<div style=\"font-weight: bold; margin-bottom: 8px;\">${scenario}</div>`
        result += tooltipLine('基础收益', formatCurrency(scenarioData.baseRevenue, '', { decimals: 1 }))
        result += tooltipLine('峰时收益', formatCurrency(scenarioData.peakRevenue, '', { decimals: 1 }))
        result += tooltipLine('谷时收益', formatCurrency(scenarioData.valleyRevenue, '', { decimals: 1 }))
        result += `<div style=\"margin-top:4px; padding-top:4px; border-top:1px solid #334155;\">${tooltipLine('总收益', formatCurrency(scenarioData.totalRevenue, '', { decimals: 1 }))}</div>`
        result += `<div style=\"color:#94a3b8; font-size:12px;\">发生概率: ${formatPercent(scenarioData.probability, { decimals: 1 })}</div>`
        return result
      }
    }

    chartInstance.current.setOption(option);

    // 响应式处理
    const handleResize = () => {
      chartInstance.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, [data, title, currency, isDark]);

  return (
    <div 
      ref={chartRef} 
      style={{ 
        width: '100%', 
        height: `${height}px`,
        background: 'transparent'
      }} 
    />
  );
};

export default RevenueSimulationChart;
