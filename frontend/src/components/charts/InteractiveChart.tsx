'use client'

import { useMemo, useState, useRef } from 'react'
import BaseChart, { BaseChartRef } from './BaseChart'
import * as echarts from 'echarts'
import type { TooltipComponentOption } from 'echarts/components'
import { formatNumber, tooltipLine } from '@/utils/format'

interface DataPoint {
  timestamp: string
  value: number
  category?: string
}

interface InteractiveChartProps {
  data: DataPoint[]
  title?: string
  height?: string
  type?: 'line' | 'bar' | 'area'
  enableZoom?: boolean
  enableBrush?: boolean
  enableDataZoom?: boolean
  className?: string
  onDataSelect?: (selectedData: DataPoint[]) => void
}

const InteractiveChart = ({ 
  data, 
  title = '交互式图表', 
  height = '400px',
  type = 'line',
  enableZoom = true,
  enableBrush = false,
  enableDataZoom = true,
  className = '',
  onDataSelect
}: InteractiveChartProps) => {
  const [selectedRange, setSelectedRange] = useState<[string, string] | null>(null)
  const [brushedData, setBrushedData] = useState<DataPoint[]>([])
  const chartRef = useRef<BaseChartRef>(null)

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
            fontSize: 14,
            fill: '#64748b'
          }
        }
      }
    }

    const times = data.map(item => new Date(item.timestamp).toLocaleString('zh-CN'))
    const values = data.map(item => item.value)

    const option: echarts.EChartsOption = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold' as const,
          color: '#e2e8f0'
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
        formatter: (params: unknown) => {
          const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
          if (Array.isArray(paramArray) && paramArray.length > 0) {
            const param = paramArray[0]
            return `<div style="margin-bottom: 4px; font-weight: bold;">${param.axisValue}</div>
                    <div style="color: ${param.color};">
                      ${param.marker} ${param.seriesName}: ${param.value.toLocaleString()}
                    </div>`
          }
          return ''
        }
      },
      legend: {
        data: ['数据'],
        top: 30,
        textStyle: {
          color: '#e2e8f0'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: enableDataZoom ? '15%' : '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: type === 'bar',
        data: times,
        axisLabel: {
          rotate: 45,
          fontSize: 12,
          color: '#e2e8f0'
        },
        axisLine: {
          lineStyle: {
            color: '#374151'
          }
        },
        axisTick: {
          lineStyle: {
            color: '#374151'
          }
        }
      },
      yAxis: {
        type: 'value',
        name: '数值',
        nameTextStyle: {
          color: '#e2e8f0'
        },
        axisLabel: {
          color: '#e2e8f0'
        },
        axisLine: {
          lineStyle: {
            color: '#374151'
          }
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: '#374151'
          }
        }
      },
      series: [
        {
          name: '数据',
          type: type === 'area' ? 'line' : type,
          smooth: type === 'line' || type === 'area',
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: (type === 'line' || type === 'area') ? {
            width: 3,
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#4f46e5' },
              { offset: 1, color: '#06b6d4' }
            ])
          } : undefined,
          areaStyle: type === 'area' ? {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(79, 70, 229, 0.3)' },
              { offset: 1, color: 'rgba(79, 70, 229, 0.05)' }
            ])
          } : undefined,
          itemStyle: type === 'bar' ? {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#4f46e5' },
              { offset: 1, color: '#06b6d4' }
            ])
          } : undefined,
          data: values,
          markPoint: {
            data: [
              { type: 'max', name: '最大值' },
              { type: 'min', name: '最小值' }
            ]
          },
          markLine: {
            data: [
              { type: 'average', name: '平均值' }
            ]
          }
        }
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    }

    // 添加数据缩放功能
    if (enableDataZoom) {
      option.dataZoom = [
        {
          type: 'inside',
          start: 0,
          end: 100
        },
        {
          start: 0,
          end: 100,
          handleIcon: 'M10.7,11.9v-1.3H9.3v1.3c-4.9,0.3-8.8,4.4-8.8,9.4c0,5,3.9,9.1,8.8,9.4v1.3h1.3v-1.3c4.9-0.3,8.8-4.4,8.8-9.4C19.5,16.3,15.6,12.2,10.7,11.9z M13.3,24.4H6.7V23.1h6.6V24.4z M13.3,19.6H6.7v-1.4h6.6V19.6z',
          handleSize: '80%',
          handleStyle: {
            color: '#fff',
            shadowBlur: 3,
            shadowColor: 'rgba(0, 0, 0, 0.6)',
            shadowOffsetX: 2,
            shadowOffsetY: 2
          }
        }
      ]
    }

    // 添加刷选功能
    if (enableBrush) {
      option.brush = {
        toolbox: ['rect', 'polygon', 'lineX', 'lineY', 'keep', 'clear'],
        xAxisIndex: 0
      }
    }

    // 添加工具箱
    option.toolbox = {
      feature: {
        dataZoom: enableZoom ? {
          yAxisIndex: 'none'
        } : undefined,
        restore: {},
        saveAsImage: {
          name: title.replace(/\s+/g, '_'),
          pixelRatio: 2
        },
        brush: enableBrush ? {
          type: ['rect', 'polygon', 'lineX', 'lineY', 'keep', 'clear']
        } : undefined
      }
    }

    if (option && option.tooltip) {
      (option.tooltip as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        const p = paramArray[0]
        let result = `<div style=\"margin-bottom: 4px; font-weight: bold;\">${p.axisValue}</div>`
        result += tooltipLine(p.seriesName, formatNumber(p.value, { decimals: 2, thousand: true }), p.color, p.marker)
        return result
      }
    }

    return option
  }, [data, title, type, enableZoom, enableBrush, enableDataZoom])

  const handleChartEvents = {
    click: (...args: unknown[]) => {
      console.log('Chart clicked:', args[0])
    },
    brushSelected: (...args: unknown[]) => {
      const params = args[0] as { batch?: Array<{ selected: Array<{ dataIndex: number[] }> }> };
      if (enableBrush && params.batch && params.batch.length > 0) {
        const selected = params.batch[0].selected[0]
        if (selected && selected.dataIndex) {
          const selectedData = selected.dataIndex.map((index: number) => data[index])
          setBrushedData(selectedData)
          onDataSelect?.(selectedData)
        }
      }
    },
    dataZoom: (...args: unknown[]) => {
      const params = args[0] as { start?: number; end?: number };
      if (params.start !== undefined && params.end !== undefined) {
        const startIndex = Math.floor((params.start / 100) * data.length)
        const endIndex = Math.ceil((params.end / 100) * data.length)
        const range: [string, string] = [data[startIndex]?.timestamp, data[endIndex - 1]?.timestamp]
        setSelectedRange(range)
      }
    }
  }

  return (
    <div className={`bg-background-card border border-border shadow-electric-md rounded-lg shadow p-4 ${className}`}>
      <BaseChart
        ref={chartRef}
        option={chartOption}
        style={{ height, width: '100%' }}
        onEvents={handleChartEvents}
      />
      
      {/* 选择信息显示 */}
      {(selectedRange || brushedData.length > 0) && (
        <div className="mt-4 p-3 bg-background-tertiary rounded-md">
          {selectedRange && (
            <div className="text-sm text-foreground-muted">
              <strong>选择范围:</strong> {selectedRange[0]} 至 {selectedRange[1]}
            </div>
          )}
          {brushedData.length > 0 && (
            <div className="text-sm text-foreground-muted mt-1">
              <strong>刷选数据:</strong> {brushedData.length} 个数据点
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default InteractiveChart
