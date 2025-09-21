'use client';

import React, { useEffect, useRef, useState } from 'react';
import echarts from '@/components/charts/echartsCore';
import { useAppStore } from '@/store/appStore'

interface EfficiencyData {
  timestamp: string;
  efficiency: number;
  availability?: number;
  capacityFactor?: number;
}

interface EfficiencyChartProps {
  data: EfficiencyData[];
  title?: string;
  height?: number;
  showAvailability?: boolean;
  showCapacityFactor?: boolean;
}

const EfficiencyChart: React.FC<EfficiencyChartProps> = ({
  data,
  title = '效率趋势',
  height = 400,
  showAvailability = true,
  showCapacityFactor = false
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
    if (!chartRef.current || !data.length) return;

    // 初始化图表
    if (chartInstance.current) {
      chartInstance.current.dispose();
    }
    chartInstance.current = echarts.init(chartRef.current, isDark ? 'dark' : undefined);

    // 准备数据
    const timestamps = data.map(item => {
      const date = new Date(item.timestamp);
      return date.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    });

    const efficiencyData = data.map(item => (item.efficiency * 100).toFixed(2));
    const availabilityData = data.map(item => item.availability?.toFixed(2) || 0);
    const capacityFactorData = data.map(item => item.capacityFactor?.toFixed(2) || 0);

    // 配置图表选项
    const option: echarts.EChartsCoreOption = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        formatter: function(params: unknown) {
          const paramArray = params as Array<{ axisValue: string; value: number | null; seriesName: string; color: string }>;
          let result = `<div style="margin-bottom: 5px;">${paramArray[0].axisValue}</div>`;
          paramArray.forEach((param: { axisValue: string; value: number | null; seriesName: string; color: string }) => {
            const value = param.value !== null ? param.value : 'N/A';
            result += `
              <div style="display: flex; align-items: center; margin-bottom: 2px;">
                <span style="display: inline-block; width: 10px; height: 10px; background-color: ${param.color}; border-radius: 50%; margin-right: 8px;"></span>
                <span style="margin-right: 8px;">${param.seriesName}:</span>
                <span style="font-weight: bold;">${value}%</span>
              </div>
            `;
          });
          return result;
        }
      },
      legend: {
        data: [
          '效率',
          ...(showAvailability ? ['可用率'] : []),
          ...(showCapacityFactor ? ['容量因子'] : [])
        ],
        top: 30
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
        axisLabel: { rotate: 45 }
      },
      yAxis: {
        type: 'value',
        name: '百分比 (%)',
        min: 0,
        max: 100,
        axisLabel: { formatter: '{value}%'}
      },
      series: [
        {
          name: '效率',
          type: 'line' as const,
          smooth: true,
          lineStyle: {
            width: 3,
            color: '#52c41a'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(82, 196, 26, 0.3)' },
              { offset: 1, color: 'rgba(82, 196, 26, 0.1)' }
            ])
          },
          data: efficiencyData,
          symbol: 'circle',
          symbolSize: 6,
          emphasis: {
            focus: 'series' as const
          },
          markLine: {
            data: [
              {
                yAxis: 90,
                name: '优秀线',
                lineStyle: {
                  color: '#52c41a',
                  type: 'dashed'
                },
                label: {
                  formatter: '优秀: 90%'
                }
              },
              {
                yAxis: 70,
                name: '良好线',
                lineStyle: {
                  color: '#faad14',
                  type: 'dashed'
                },
                label: {
                  formatter: '良好: 70%'
                }
              }
            ]
          }
        },
        ...(showAvailability ? [{
          name: '可用率',
          type: 'line' as const,
          smooth: true,
          lineStyle: {
            width: 2,
            color: '#1890ff'
          },
          data: availabilityData,
          symbol: 'circle',
          symbolSize: 4,
          emphasis: {
            focus: 'series' as const
          }
        }] : []),
        ...(showCapacityFactor ? [{
          name: '容量因子',
          type: 'line' as const,
          smooth: true,
          lineStyle: {
            width: 2,
            color: '#722ed1'
          },
          data: capacityFactorData,
          symbol: 'circle',
          symbolSize: 4,
          emphasis: {
            focus: 'series' as const
          }
        }] : [])
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    };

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
  }, [data, title, showAvailability, showCapacityFactor, isDark]);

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
      style={{ width: '100%', height: `${height}px` }}
    />
  );
};

export default EfficiencyChart;
