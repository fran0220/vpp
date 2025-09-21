'use client'

import { useMemo } from 'react'
import BaseChart from './BaseChart'
import * as echarts from 'echarts'
import type { TooltipComponentOption } from 'echarts/components'
import { formatCurrency, tooltipLine } from '@/utils/format'

interface RevenueData {
  period: string
  revenue: number
  cost?: number
  profit?: number
  target?: number
}

interface RevenueChartProps {
  data: RevenueData[]
  title?: string
  height?: string
  showProfit?: boolean
  showTarget?: boolean
  className?: string
}

const RevenueChart = ({ 
  data, 
  title = '收益分析', 
  height = '400px',
  showProfit = true,
  showTarget = false,
  className = ''
}: RevenueChartProps) => {
  const chartOption = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        title: {
          text: title,
          left: 'center',
          textStyle: {
            fontSize: 16,
            fontWeight: 'bold' as const
          }
        },
        graphic: {
          type: 'text',
          left: 'center',
          top: 'middle',
          style: {
            text: '暂无数据',
            fontSize: 14
          }
        }
      }
    }

    const periods = data.map(item => item.period)
    const revenues = data.map(item => item.revenue)
    const costs = data.map(item => item.cost || 0)
    const _profits = data.map(item => item.profit || (item.revenue - (item.cost || 0)))
    const targets = data.map(item => item.target || 0)

    const series: Array<Record<string, unknown>> = [
      {
        name: '收入',
        type: 'bar',
        stack: 'total',
        data: revenues,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#10b981' },
            { offset: 1, color: '#059669' }
          ])
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
        }
      }
    ]

    if (showProfit && costs.some(cost => cost > 0)) {
      series.push({
        name: '成本',
        type: 'bar',
        stack: 'total',
        data: costs.map(cost => -cost), // 负值显示
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ef4444' },
            { offset: 1, color: '#dc2626' }
          ])
        }
      })
    }

    if (showTarget && targets.some(target => target > 0)) {
      series.push({
        name: '目标',
        type: 'line',
        data: targets,
        lineStyle: {
          color: '#f59e0b',
          width: 3,
          type: 'dashed'
        },
        symbol: 'diamond',
        symbolSize: 8,
        itemStyle: {
          color: '#f59e0b'
        }
      })
    }

    const legendData = ['收入']
    if (showProfit && costs.some(cost => cost > 0)) {
      legendData.push('成本')
    }
    if (showTarget && targets.some(target => target > 0)) {
      legendData.push('目标')
    }

    const option: echarts.EChartsOption = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold' as const
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params: unknown) => {
          const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
          if (Array.isArray(paramArray)) {
            let result = `<div style="margin-bottom: 4px; font-weight: bold;">${paramArray[0].axisValue}</div>`
            paramArray.forEach((param: { axisValue: string; value: number; seriesName: string; color: string; marker: string }) => {
              if (param.seriesName === '收入') {
                result += `<div style="color: ${param.color};">
                  ${param.marker} ${param.seriesName}: ¥${param.value.toLocaleString()}
                </div>`
              } else if (param.seriesName === '成本') {
                result += `<div style="color: ${param.color};">
                  ${param.marker} ${param.seriesName}: ¥${Math.abs(param.value).toLocaleString()}
                </div>`
              } else if (param.seriesName === '目标') {
                result += `<div style="color: ${param.color};">
                  ${param.marker} ${param.seriesName}: ¥${param.value.toLocaleString()}
                </div>`
              }
            })
            
            // 计算净利润
            const revenue = paramArray.find((p: { seriesName: string; value: number }) => p.seriesName === '收入')?.value || 0
            const cost = Math.abs(paramArray.find((p: { seriesName: string; value: number }) => p.seriesName === '成本')?.value || 0)
            const profit = revenue - cost
            
            if (showProfit && cost > 0) {
              result += `<div style="color: ${profit >= 0 ? '#10b981' : '#ef4444'}; font-weight: bold; border-top: 1px solid #eee; margin-top: 4px; padding-top: 4px;">
                净利润: ¥${profit.toLocaleString()}
              </div>`
            }
            
            return result
          }
          return ''
        }
      },
      legend: {
        data: legendData,
        top: 30
      },
      grid: {
        left: '5%',
        right: '5%',
        bottom: '8%',
        top: '18%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: periods,
        axisLabel: {
          rotate: 45,
          fontSize: 12,
          margin: 12
        }
      },
      yAxis: {
        type: 'value',
        name: '金额 (元)',
        axisLabel: {
          formatter: (value: number) => {
            if (Math.abs(value) >= 10000) {
              return `${(value / 10000).toFixed(1)}万`
            }
            return value.toLocaleString()
          }
        }
      },
      series,
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    }

    // 统一 tooltip 格式化
    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
        if (!Array.isArray(paramArray)) return ''
        let result = `<div style=\"margin-bottom: 4px; font-weight: bold;\">${paramArray[0].axisValue}</div>`
        paramArray.forEach((param) => {
          if (param.seriesName === '收入') {
            result += tooltipLine(param.seriesName, formatCurrency(param.value, '¥', { decimals: 0 }), param.color, param.marker)
          } else if (param.seriesName === '成本') {
            result += tooltipLine(param.seriesName, formatCurrency(Math.abs(param.value), '¥', { decimals: 0 }), param.color, param.marker)
          } else if (param.seriesName === '目标') {
            result += tooltipLine(param.seriesName, formatCurrency(param.value, '¥', { decimals: 0 }), param.color, param.marker)
          }
        })
        const revenue = paramArray.find((p) => p.seriesName === '收入')?.value || 0
        const cost = Math.abs(paramArray.find((p) => p.seriesName === '成本')?.value || 0)
        const profit = revenue - cost
        if (showProfit && cost > 0) {
          result += `<div style=\"color: ${profit >= 0 ? '#10b981' : '#ef4444'}; font-weight: bold; border-top: 1px solid #eee; margin-top: 4px; padding-top: 4px;\">\n                净利润: ${formatCurrency(profit, '¥', { decimals: 0 })}\n              </div>`
        }
        return result
      }
    }

    return option
  }, [data, title, showProfit, showTarget])

  return (
    <div className={`bg-background-card border border-border shadow-electric-md rounded-lg shadow p-4 ${className}`}>
      <BaseChart
        option={chartOption}
        style={{ height, width: '100%' }}
        onEvents={{
          click: (...args: unknown[]) => {
            console.log('Revenue chart clicked:', args[0])
          }
        }}
      />
    </div>
  )
}

export { RevenueChart }
export default RevenueChart
