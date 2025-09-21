'use client';

import React, { useEffect, useRef } from 'react';
import echarts from '@/components/charts/echartsCore';
import type { TooltipComponentOption } from 'echarts/components'
import { formatPower, formatPricePerMWh, tooltipLine } from '@/utils/format'

interface BiddingSegment {
  quantity: number;  // MW
  price: number;     // 元/MWh
  type: 'base' | 'peak' | 'valley';
}

interface BiddingStrategyChartProps {
  segments: BiddingSegment[];
  height?: number;
  title?: string;
  maxCapacity?: number;
}

const BiddingStrategyChart: React.FC<BiddingStrategyChartProps> = ({ 
  segments, 
  height = 400, 
  title = "分段报价策略 (量-价对)",
  maxCapacity = 100
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current, 'dark');

    // 构建阶梯数据
    const stepData: [number, number][] = [];
    let cumulativeQuantity = 0;
    
    segments.forEach((segment, index) => {
      if (index === 0) {
        stepData.push([0, segment.price]);
      }
      stepData.push([cumulativeQuantity, segment.price]);
      cumulativeQuantity += segment.quantity;
      stepData.push([cumulativeQuantity, segment.price]);
    });

    // 散点数据（每个分段的中点）
    const scatterData = segments.map((segment, _index) => {
      const prevQuantity = segments.slice(0, _index).reduce((sum, s) => sum + s.quantity, 0);
      const midPoint = prevQuantity + segment.quantity / 2;
      return {
        value: [midPoint, segment.price],
        itemStyle: {
          color: segment.type === 'base' ? '#00d4ff' : 
                 segment.type === 'peak' ? '#f59e0b' : '#10b981'
        },
        label: {
          show: true,
          formatter: `${segment.quantity}MW\n${segment.price}元/MWh`,
          position: 'top',
          color: '#e2e8f0',
          fontSize: 10
        }
      };
    });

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
        formatter: function(params: Array<{ value: [number, number] }>) {
          if (params.length > 0) {
            const quantity = params[0].value[0];
            const price = params[0].value[1];
            return `
              <div style="font-weight: bold; margin-bottom: 8px;">报价策略</div>
              <div>容量: ${quantity.toFixed(1)} MW</div>
              <div>价格: ${price.toFixed(2)} 元/MWh</div>
            `;
          }
          return '';
        }
      },
      legend: {
        data: ['报价曲线', '分段点'],
        top: 40,
        textStyle: {
          color: '#94a3b8'
        }
      },
      grid: {
        left: '10%',
        right: '10%',
        bottom: '15%',
        top: 80,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: '容量 (MW)',
        nameLocation: 'middle',
        nameGap: 30,
        nameTextStyle: {
          color: '#94a3b8',
          fontSize: 14
        },
        min: 0,
        max: maxCapacity,
        axisLine: {
          lineStyle: {
            color: '#334155'
          }
        },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 12
        },
        splitLine: {
          lineStyle: {
            color: '#1e293b',
            type: 'dashed'
          }
        }
      },
      yAxis: {
        type: 'value',
        name: '价格 (元/MWh)',
        nameTextStyle: {
          color: '#94a3b8',
          fontSize: 14
        },
        axisLine: {
          lineStyle: {
            color: '#334155'
          }
        },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 12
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
          name: '报价曲线',
          type: 'line',
          data: stepData,
          step: 'end',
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
          name: '分段点',
          type: 'scatter',
          data: scatterData,
          symbolSize: 12,
          emphasis: {
            scale: 1.5
          }
        }
      ]
    };

    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramsArr = params as Array<{ value: [number, number]; seriesName?: string; color?: string; marker?: string }>
        if (!paramsArr || !Array.isArray(paramsArr) || paramsArr.length === 0) return ''
        const q = paramsArr[0].value[0]
        const p = paramsArr[0].value[1]
        let result = `<div style=\"font-weight: bold; margin-bottom: 8px;\">报价策略</div>`
        result += tooltipLine('容量', formatPower(q, 'MW', { decimals: 1 }))
        result += tooltipLine('价格', formatPricePerMWh(p))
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
  }, [segments, title, maxCapacity]);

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

export default BiddingStrategyChart;
