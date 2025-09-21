'use client';

import React, { useEffect, useRef, useState } from 'react';
import echarts from '@/components/charts/echartsCore';
import type { TooltipComponentOption } from 'echarts/components'
import { formatPercent, formatPricePerMWh, tooltipLine } from '@/utils/format'
import { useAppStore } from '@/store/appStore'

interface CompetitorData {
  name: string;
  winRate: number;        // 中标率 %
  avgBidPrice: number;    // 平均报价 元/MWh
  marketShare: number;    // 市场份额 %
  bidCount: number;       // 报价次数
}

interface CompetitiveAnalysisChartProps {
  data: CompetitorData[];
  currentCompany?: string;
  height?: number;
  title?: string;
}

const CompetitiveAnalysisChart: React.FC<CompetitiveAnalysisChartProps> = ({ 
  data, 
  currentCompany = "我司",
  height = 400, 
  title = "竞争力分析 - 中标率对比"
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

    // 准备散点图数据
    const scatterData = data.map(item => ({
      value: [item.avgBidPrice, item.winRate, item.marketShare],
      name: item.name,
      itemStyle: {
        color: item.name === currentCompany ? '#00d4ff' : 
               item.winRate > 60 ? '#10b981' : 
               item.winRate > 30 ? '#f59e0b' : '#ef4444'
      }
    }));

    // 准备柱状图数据
    const barData = data.map(item => ({
      value: item.winRate,
      name: item.name,
      itemStyle: {
        color: item.name === currentCompany ? '#00d4ff' : '#64748b'
      }
    }));

    const option = {
      title: {
        text: title,
        left: 'center',
        textStyle: { fontSize: 18, fontWeight: 'bold' }
      },
      tooltip: {
        axisPointer: { type: 'cross' },
        formatter: function(params: unknown) {
          const param = params as { data: { name: string; value: number | number[] }; seriesType?: string };
          const data = param.data;
          const competitor = data.name;
          const winRate = Array.isArray(data.value) ? data.value[1] : data.value;
          const avgPrice = Array.isArray(data.value) ? data.value[0] : 0;
          const marketShare = Array.isArray(data.value) ? data.value[2] : 0;

          if (param.seriesType === 'scatter') {
            return `
              <div style="font-weight: bold; margin-bottom: 8px;">${competitor}</div>
              <div>中标率: ${winRate.toFixed(1)}%</div>
              <div>平均报价: ${avgPrice.toFixed(2)} 元/MWh</div>
              <div>市场份额: ${marketShare.toFixed(1)}%</div>
            `;
          } else {
            return `
              <div style="font-weight: bold; margin-bottom: 8px;">${competitor}</div>
              <div>中标率: ${winRate.toFixed(1)}%</div>
            `;
          }
        }
      },
      legend: { data: ['竞争对手分布', '中标率排名'], top: 40 },
      grid: [
        {
          left: '7%',
          right: '55%',
          top: '15%',
          bottom: '15%'
        },
        {
          left: '55%',
          right: '7%',
          top: '15%',
          bottom: '15%'
        }
      ],
      xAxis: [
        {
          type: 'value',
          gridIndex: 0,
          name: '平均报价 (元/MWh)',
          nameLocation: 'middle',
          nameGap: 30
        },
        {
          type: 'category',
          gridIndex: 1,
          data: data.map(item => item.name),
          axisLabel: { fontSize: 10, rotate: 45 }
        }
      ],
      yAxis: [
        {
          type: 'value',
          gridIndex: 0,
          name: '中标率 (%)',
          axisLabel: { fontSize: 12, formatter: '{value}%'}
        },
        {
          type: 'value',
          gridIndex: 1,
          name: '中标率 (%)',
          axisLabel: { fontSize: 12, formatter: '{value}%'}
        }
      ],
      series: [
        {
          name: '竞争对手分布',
          type: 'scatter',
          xAxisIndex: 0,
          yAxisIndex: 0,
          data: scatterData,
          symbolSize: function(data: number[]) {
            return Math.sqrt(data[2]) * 3; // 根据市场份额调整点的大小
          },
          emphasis: {
            scale: 1.5
          },
          label: { show: true, formatter: '{b}', position: 'top', fontSize: 10 }
        },
        {
          name: '中标率排名',
          type: 'bar',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: barData.sort((a, b) => b.value - a.value),
          barWidth: '60%',
          label: { show: true, position: 'top', formatter: '{c}%', fontSize: 10 }
        }
      ]
    };

    if (option && option.tooltip) {
      (option.tooltip as TooltipComponentOption).formatter = (params: unknown) => {
        const p = params as { data: { name: string; value: number | number[] }; seriesType?: string };
        const d = p.data
        const name = d.name
        const val = d.value
        const winRate = Array.isArray(val) ? Number(val[1]) : Number(val)
        const avgPrice = Array.isArray(val) ? Number(val[0]) : 0
        const marketShare = Array.isArray(val) ? Number(val[2]) : 0
        let result = `<div style=\"font-weight: bold; margin-bottom: 8px;\">${name}</div>`
        if (p.seriesType === 'scatter') {
          result += tooltipLine('中标率', formatPercent(winRate, { decimals: 1 }))
          result += tooltipLine('平均报价', formatPricePerMWh(avgPrice))
          result += tooltipLine('市场份额', formatPercent(marketShare, { decimals: 1 }))
        } else {
          result += tooltipLine('中标率', formatPercent(winRate, { decimals: 1 }))
        }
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
  }, [data, currentCompany, title, isDark]);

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

export { CompetitiveAnalysisChart };
export default CompetitiveAnalysisChart;
