'use client';

import React, { useEffect, useRef, useState } from 'react';
import echarts from '@/components/charts/echartsCore';
import type { TooltipComponentOption } from 'echarts/components'
import { formatPercent, tooltipLine } from '@/utils/format'
import { useAppStore } from '@/store/appStore'

interface RiskData {
  time: string;
  var95: number;      // 95%置信度VaR
  var99: number;      // 99%置信度VaR
  actualPnL: number;  // 实际盈亏
  riskLimit: number;  // 风险限额
}

interface RiskExposureChartProps {
  data: RiskData[];
  height?: number;
  title?: string;
  riskThreshold?: number;
}

const RiskExposureChart: React.FC<RiskExposureChartProps> = ({ 
  data, 
  height = 400, 
  title = "风险敞口实时监控",
  riskThreshold = 5 // 5%预算触发警报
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

    const option = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 18,
          fontWeight: 'bold'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'line' },
        formatter: function(params: unknown) {
          const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string }>;
          let result = `<div style="font-weight: bold; margin-bottom: 8px;">${paramArray[0].axisValue}</div>`;
          paramArray.forEach((param: { axisValue: string; value: number; seriesName: string; color: string }) => {
            const value = param.value;
            const color = param.color;
            const name = param.seriesName;
            result += `
              <div style="display: flex; align-items: center; margin-bottom: 4px;">
                <span style="display: inline-block; width: 10px; height: 10px; background-color: ${color}; border-radius: 50%; margin-right: 8px;"></span>
                <span style="margin-right: 8px;">${name}:</span>
                <span style="font-weight: bold; color: ${color};">${value.toFixed(2)}%</span>
              </div>
            `;
          });
          return result;
        }
      },
      legend: {
        data: ['VaR 95%', 'VaR 99%', '实际盈亏', '风险限额', '警报线'],
        top: 40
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
        data: data.map(item => item.time)
      },
      yAxis: {
        type: 'value',
        name: '风险敞口 (%)',
        axisLabel: {
          formatter: '{value}%'
        }
      },
      series: [
        {
          name: 'VaR 95%',
          type: 'line',
          data: data.map(item => item.var95),
          smooth: true,
          lineStyle: {
            color: '#f59e0b',
            width: 2
          },
          itemStyle: {
            color: '#f59e0b'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(245, 158, 11, 0.2)' },
                { offset: 1, color: 'rgba(245, 158, 11, 0.05)' }
              ]
            }
          }
        },
        {
          name: 'VaR 99%',
          type: 'line',
          data: data.map(item => item.var99),
          smooth: true,
          lineStyle: {
            color: '#ef4444',
            width: 2
          },
          itemStyle: {
            color: '#ef4444'
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(239, 68, 68, 0.2)' },
                { offset: 1, color: 'rgba(239, 68, 68, 0.05)' }
              ]
            }
          }
        },
        {
          name: '实际盈亏',
          type: 'line',
          data: data.map(item => item.actualPnL),
          smooth: true,
          lineStyle: {
            color: '#10b981',
            width: 3
          },
          itemStyle: {
            color: '#10b981'
          }
        },
        {
          name: '风险限额',
          type: 'line',
          data: data.map(item => item.riskLimit),
          lineStyle: {
            color: '#8b5cf6',
            width: 2,
            type: 'dashed'
          },
          itemStyle: {
            color: '#8b5cf6'
          }
        },
        {
          name: '警报线',
          type: 'line',
          data: data.map(() => riskThreshold),
          lineStyle: {
            color: '#dc2626',
            width: 3,
            type: 'solid'
          },
          itemStyle: {
            color: '#dc2626'
          },
          markLine: {
            silent: true,
            lineStyle: {
              color: '#dc2626',
              type: 'solid',
              width: 2
            },
            data: [
              {
                yAxis: riskThreshold,
                label: {
                  formatter: `警报线 ${riskThreshold}%`,
                  position: 'end',
                  color: '#dc2626'
                }
              }
            ]
          }
        }
      ]
    };

    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker?: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        let result = `<div style=\"font-weight: bold; margin-bottom: 8px;\">${paramArray[0].axisValue}</div>`
        paramArray.forEach((p) => {
          result += tooltipLine(p.seriesName, formatPercent(p.value, { decimals: 2 }), p.color, p.marker)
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
  }, [data, title, riskThreshold, isDark]);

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

export default RiskExposureChart;
