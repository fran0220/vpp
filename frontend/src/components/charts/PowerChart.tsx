'use client';

import React, { useEffect, useRef } from 'react';
import echarts from '@/components/charts/echartsCore';
import type { TooltipComponentOption } from 'echarts/components'
import { formatPower, tooltipLine } from '@/utils/format'

interface PowerData {
  timestamp: string;
  activePower: number;
  reactivePower?: number;
  capacity?: number;
}

interface PowerChartProps {
  data: PowerData[];
  title?: string;
  height?: number;
  showReactivePower?: boolean;
  showCapacity?: boolean;
  theme?: 'light' | 'dark';
}

const PowerChart: React.FC<PowerChartProps> = ({
  data,
  title = '功率曲线',
  height = 400,
  showReactivePower = false,
  showCapacity = false,
  theme = 'dark'
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current || !data.length) return;

    // 初始化图表
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current, theme);
    }

    // 准备数据
    const timestamps = data.map(item => {
      const date = new Date(item.timestamp);
      return date.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    });

    const activePowerData = data.map(item => item.activePower);
    const reactivePowerData = data.map(item => item.reactivePower || 0);
    const capacityData = data.map(item => item.capacity || 0);

    // 配置图表选项
    const option: echarts.EChartsCoreOption = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold',
          color: theme === 'dark' ? '#e2e8f0' : '#333'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          label: {
            backgroundColor: '#6a7985'
          }
        },
        formatter: function(params: unknown) {
          const paramArray = params as Array<{ axisValue: string; value: number | null; seriesName: string; color: string }>;
          let result = `<div style="margin-bottom: 5px;">${paramArray[0].axisValue}</div>`;
          paramArray.forEach((param: { axisValue: string; value: number | null; seriesName: string; color: string }) => {
            const value = param.value !== null ? param.value.toFixed(2) : 'N/A';
            result += `
              <div style="display: flex; align-items: center; margin-bottom: 2px;">
                <span style="display: inline-block; width: 10px; height: 10px; background-color: ${param.color}; border-radius: 50%; margin-right: 8px;"></span>
                <span style="margin-right: 8px;">${param.seriesName}:</span>
                <span style="font-weight: bold;">${value} MW</span>
              </div>
            `;
          });
          return result;
        }
      },
      legend: {
        data: [
          '有功功率',
          ...(showReactivePower ? ['无功功率'] : []),
          ...(showCapacity ? ['装机容量'] : [])
        ],
        top: 30,
        textStyle: {
          color: theme === 'dark' ? '#e2e8f0' : '#333'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: timestamps,
        axisLabel: {
          color: theme === 'dark' ? '#e2e8f0' : '#666',
          rotate: 45
        },
        axisLine: {
          lineStyle: {
            color: theme === 'dark' ? '#374151' : '#ddd'
          }
        }
      },
      yAxis: {
        type: 'value',
        name: '功率 (MW)',
        nameTextStyle: {
          color: theme === 'dark' ? '#e2e8f0' : '#666'
        },
        axisLabel: {
          color: theme === 'dark' ? '#e2e8f0' : '#666',
          formatter: '{value} MW'
        },
        axisLine: {
          lineStyle: {
            color: theme === 'dark' ? '#374151' : '#ddd'
          }
        },
        splitLine: {
          lineStyle: {
            color: theme === 'dark' ? '#374151' : '#f0f0f0'
          }
        }
      },
      series: [
        {
          name: '有功功率',
          type: 'line' as const,
          smooth: true,
          lineStyle: {
            width: 3,
            color: '#1890ff'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
              { offset: 1, color: 'rgba(24, 144, 255, 0.1)' }
            ])
          },
          data: activePowerData,
          symbol: 'circle',
          symbolSize: 6,
          emphasis: {
            focus: 'series' as const
          }
        },
        ...(showReactivePower ? [{
          name: '无功功率',
          type: 'line' as const,
          smooth: true,
          lineStyle: {
            width: 2,
            color: '#52c41a'
          },
          data: reactivePowerData,
          symbol: 'circle',
          symbolSize: 4,
          emphasis: {
            focus: 'series' as const
          }
        }] : []),
        ...(showCapacity ? [{
          name: '装机容量',
          type: 'line' as const,
          smooth: false,
          lineStyle: {
            width: 2,
            color: '#ff7875',
            type: 'dashed' as const
          },
          data: capacityData,
          symbol: 'none',
          emphasis: {
            focus: 'series' as const
          }
        }] : [])
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    };

    // 设置图表选项（统一 tooltip）
    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number | null; seriesName: string; color: string; marker?: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        let result = `<div style=\"margin-bottom: 5px; font-weight: bold;\">${paramArray[0].axisValue}</div>`
        paramArray.forEach((p) => {
          const v = p.value !== null ? formatPower(p.value, 'MW', { decimals: 2 }) : 'N/A'
          result += tooltipLine(p.seriesName, String(v), p.color, p.marker)
        })
        return result
      }
    }

    // 设置图表选项
    chartInstance.current.setOption(option, true);

    // 响应式处理
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, title, showReactivePower, showCapacity, theme]);

  useEffect(() => {
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []);

  return (
    <div 
      ref={chartRef} 
      style={{ 
        width: '100%', 
        height: `${height}px`,
        backgroundColor: theme === 'dark' ? '#1f1f1f' : '#fff'
      }} 
    />
  );
};

export default PowerChart;
