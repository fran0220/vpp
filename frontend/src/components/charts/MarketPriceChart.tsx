'use client';

import React, { useEffect, useRef, useState } from 'react';
import echarts from '@/components/charts/echartsCore';
import { formatPricePerMWh, tooltipLine } from '@/utils/format'
import type { TooltipComponentOption } from 'echarts/components'
import { useAppStore } from '@/store/appStore'

interface MarketPriceData {
  time: string;
  dayAheadPrice: number;
  realtimePrice: number;
  clearingPrice: number;
}

interface MarketPriceChartProps {
  data: MarketPriceData[];
  height?: number;
  title?: string;
}

const MarketPriceChart: React.FC<MarketPriceChartProps> = ({ 
  data, 
  height = 400, 
  title = "市场电价趋势分析" 
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const { theme } = useAppStore();
  const [isDark, setIsDark] = useState(false);

  // 监听主题变化（包括 system 情况）
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const calc = () => {
      const dark = theme === 'system' ? mq.matches : theme === 'dark';
      setIsDark(dark);
    };
    calc();
    const onChange = () => calc();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => {
    if (!chartRef.current) return;

    // 若已有实例，先销毁（切换主题时需要重新初始化）
    if (chartInstance.current) {
      chartInstance.current.dispose();
    }
    // 初始化图表：暗黑模式使用 'dark'，否则使用默认主题
    chartInstance.current = echarts.init(chartRef.current, isDark ? 'dark' : undefined);

    const option = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          color: '#e2e8f0',
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#334155',
        textStyle: {
          color: '#e2e8f0'
        },
        formatter: function(params: unknown) {
          const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string }>;
          if (!paramArray || !Array.isArray(paramArray) || paramArray.length === 0) {
            return '';
          }
          let result = `<div style="font-weight: bold; margin-bottom: 8px;">${paramArray[0]?.axisValue || ''}</div>`;
          paramArray.forEach((param: { axisValue: string; value: number; seriesName: string; color: string }) => {
            if (param && typeof param.value === 'number') {
              result += `
                <div style="display: flex; align-items: center; margin-bottom: 4px;">
                  <span style="display: inline-block; width: 10px; height: 10px; background-color: ${param.color}; border-radius: 50%; margin-right: 8px;"></span>
                  <span style="margin-right: 8px;">${param.seriesName}:</span>
                  <span style="font-weight: bold; color: ${param.color};">${param.value.toFixed(2)} 元/MWh</span>
                </div>
              `;
            }
          });
          return result;
        }
      },
      legend: {
        data: ['日前电价', '实时电价', '出清电价'],
        top: 40,
        textStyle: {
          color: '#94a3b8'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: 80,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map(item => item.time),
        axisLine: {
          lineStyle: {
            color: '#334155'
          }
        },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 12
        }
      },
      yAxis: {
        type: 'value',
        name: '电价 (元/MWh)',
        nameTextStyle: {
          color: '#94a3b8'
        },
        axisLine: {
          lineStyle: {
            color: '#334155'
          }
        },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 12,
          formatter: '{value}'
        },
        splitLine: {
          lineStyle: {
            color: '#1e293b',
            type: 'dashed'
          }
        }
      },
      series: [
        {
          name: '日前电价',
          type: 'line',
          data: data.map(item => item.dayAheadPrice),
          smooth: true,
          lineStyle: {
            color: '#00d4ff',
            width: 3
          },
          itemStyle: {
            color: '#00d4ff'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(0, 212, 255, 0.3)' },
                { offset: 1, color: 'rgba(0, 212, 255, 0.05)' }
              ]
            }
          }
        },
        {
          name: '实时电价',
          type: 'line',
          data: data.map(item => item.realtimePrice),
          smooth: true,
          lineStyle: {
            color: '#10b981',
            width: 3
          },
          itemStyle: {
            color: '#10b981'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
                { offset: 1, color: 'rgba(16, 185, 129, 0.05)' }
              ]
            }
          }
        },
        {
          name: '出清电价',
          type: 'line',
          data: data.map(item => item.clearingPrice),
          smooth: true,
          lineStyle: {
            color: '#f59e0b',
            width: 3,
            type: 'dashed'
          },
          itemStyle: {
            color: '#f59e0b'
          }
        }
      ]
    };

    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        let result = `<div style=\"font-weight: bold; margin-bottom: 8px;\">${paramArray[0]?.axisValue || ''}</div>`
        paramArray.forEach((p) => {
          if (p && typeof p.value === 'number') {
            result += tooltipLine(p.seriesName, formatPricePerMWh(p.value), p.color)
          }
        })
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
  }, [data, title, isDark]);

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

export { MarketPriceChart };
export default MarketPriceChart;
