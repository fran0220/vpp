'use client'

import { useMemo, useEffect, useRef, useState } from 'react'
import BaseChart, { BaseChartRef } from './BaseChart'
import * as echarts from 'echarts'
import type { TooltipComponentOption } from 'echarts/components'
import { formatNumber, tooltipLine } from '@/utils/format'
import { useAppStore } from '@/store/appStore'

interface RealtimeDataPoint {
  timestamp: string
  value: number
  status?: 'normal' | 'warning' | 'critical'
}

interface RealtimeChartProps {
  data: RealtimeDataPoint[]
  title?: string
  height?: string
  maxDataPoints?: number
  updateInterval?: number
  showThresholds?: boolean
  warningThreshold?: number
  criticalThreshold?: number
  className?: string
  onThresholdExceeded?: (type: 'warning' | 'critical', value: number) => void
}

const RealtimeChart = ({ 
  data, 
  title = '实时数据监控', 
  height = '400px',
  maxDataPoints = 50,
  updateInterval = 1000,
  showThresholds = true,
  warningThreshold = 80,
  criticalThreshold = 95,
  className = '',
  onThresholdExceeded
}: RealtimeChartProps) => {
  const { theme } = useAppStore()
  const [isDark, setIsDark] = useState(false)
  const [realtimeData, setRealtimeData] = useState<RealtimeDataPoint[]>(data.slice(-maxDataPoints))
  const [isPlaying, setIsPlaying] = useState(true)
  const chartRef = useRef<BaseChartRef>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const onThresholdExceededRef = useRef(onThresholdExceeded)

  // 保持回调函数引用最新
  useEffect(() => {
    onThresholdExceededRef.current = onThresholdExceeded
  }, [onThresholdExceeded])

  // 跟随主题变化
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const calc = () => setIsDark(theme === 'system' ? mq.matches : theme === 'dark')
    calc()
    const onChange = () => calc()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  // 更新实时数据
  useEffect(() => {
    if (data.length > 0) {
      setRealtimeData(prev => {
        const newData = [...prev, ...data.slice(prev.length)].slice(-maxDataPoints)
        
        // 检查阈值
        const latestValue = data[data.length - 1]?.value
        if (latestValue !== undefined) {
          if (criticalThreshold && latestValue >= criticalThreshold) {
            onThresholdExceededRef.current?.('critical', latestValue)
          } else if (warningThreshold && latestValue >= warningThreshold) {
            onThresholdExceededRef.current?.('warning', latestValue)
          }
        }
        
        return newData
      })
    }
  }, [data, maxDataPoints, warningThreshold, criticalThreshold])

  // 模拟实时数据更新（仅用于演示）
  useEffect(() => {
    if (isPlaying && intervalRef.current === null) {
      intervalRef.current = setInterval(() => {
        // 这里可以添加实际的数据获取逻辑
        // 现在只是为了演示效果
      }, updateInterval)
    } else if (!isPlaying && intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPlaying, updateInterval])

  const chartOption = useMemo(() => {
    if (!realtimeData || realtimeData.length === 0) {
      return {
        title: {
          text: title,
          left: 'center',
          textStyle: {
            fontSize: 16,
            fontWeight: 'bold' as const,
            color: '#e2e8f0'
          }
        },
        graphic: {
          type: 'text',
          left: 'center',
          top: 'middle',
          style: {
            text: '等待数据...',
            fontSize: 14,
            fill: '#64748b'
          }
        }
      }
    }

    const times = realtimeData.map(item => 
      new Date(item.timestamp).toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      })
    )
    const values = realtimeData.map(item => item.value)

    // 根据状态设置颜色
    const itemColors = realtimeData.map(item => {
      switch (item.status) {
        case 'critical': return '#ef4444'
        case 'warning': return '#f59e0b'
        default: return '#10b981'
      }
    })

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
          const paramArray = params as Array<{ dataIndex: number; axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
          if (Array.isArray(paramArray) && paramArray.length > 0) {
            const param = paramArray[0]
            const dataPoint = realtimeData[param.dataIndex]
            const statusText = dataPoint.status === 'critical' ? '严重' : 
                             dataPoint.status === 'warning' ? '警告' : '正常'
            return `<div style="margin-bottom: 4px; font-weight: bold;">${param.axisValue}</div>
                    <div style="color: ${param.color};">
                      ${param.marker} 数值: ${param.value}
                    </div>
                    <div style="color: ${itemColors[param.dataIndex]};">
                      状态: ${statusText}
                    </div>`
          }
          return ''
        }
      },
      legend: {
        data: ['实时数据'],
        top: 30,
        textStyle: {
          color: '#e2e8f0'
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
        data: times,
        axisLabel: {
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
          name: '实时数据',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            width: 3,
            color: '#10b981'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0.05)' }
            ])
          },
          data: values.map((value, _index) => ({
            value,
            itemStyle: {
              color: itemColors[_index]
            }
          })),
          markLine: showThresholds ? {
            silent: true,
            lineStyle: {
              color: '#f59e0b',
              type: 'dashed'
            },
            data: [
              ...(warningThreshold ? [{
                yAxis: warningThreshold,
                name: '警告线',
                label: {
                  formatter: '警告线: {c}'
                }
              }] : []),
              ...(criticalThreshold ? [{
                yAxis: criticalThreshold,
                name: '危险线',
                lineStyle: {
                  color: '#ef4444'
                },
                label: {
                  formatter: '危险线: {c}'
                }
              }] : [])
            ]
          } : undefined
        }
      ],
      animation: false // 实时图表通常不需要动画
    }

    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ dataIndex: number; axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
        if (!Array.isArray(paramArray) || paramArray.length === 0) return ''
        const p = paramArray[0]
        const dataPoint = realtimeData[p.dataIndex]
        const statusText = dataPoint?.status === 'critical' ? '严重' : dataPoint?.status === 'warning' ? '警告' : '正常'
        let result = `<div style=\"margin-bottom: 4px; font-weight: bold;\">${p.axisValue}</div>`
        result += tooltipLine('数值', formatNumber(p.value, { decimals: 2 }), p.color, p.marker)
        result += tooltipLine('状态', statusText, itemColors[p.dataIndex])
        return result
      }
    }

    return option
  }, [realtimeData, title, showThresholds, warningThreshold, criticalThreshold])

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying)
  }

  const clearData = () => {
    setRealtimeData([])
  }

  const latestValue = realtimeData[realtimeData.length - 1]?.value
  const getStatusColor = () => {
    if (criticalThreshold && latestValue >= criticalThreshold) return 'text-red-600'
    if (warningThreshold && latestValue >= warningThreshold) return 'text-yellow-600'
    return 'text-green-600'
  }

  return (
    <div className={`bg-background-card border border-border shadow-electric-md rounded-lg shadow p-4 ${className}`}>
      {/* 控制面板 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={togglePlayPause}
            className={`px-3 py-1 rounded text-sm font-medium ${
              isPlaying 
                ? 'bg-red-100 text-red-700 hover:bg-red-200' 
                : 'bg-green-100 text-green-700 hover:bg-green-200'
            }`}
          >
            {isPlaying ? '⏸️ 暂停' : '▶️ 播放'}
          </button>
          <button
            onClick={clearData}
            className="px-3 py-1 bg-background-secondary text-foreground rounded text-sm font-medium hover:bg-background-hover border border-border"
          >
            🗑️ 清空
          </button>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="text-sm text-foreground-muted">
            数据点: {realtimeData.length}/{maxDataPoints}
          </div>
          {latestValue !== undefined && (
            <div className={`text-sm font-medium ${getStatusColor()}`}>
              当前值: {latestValue.toFixed(2)}
            </div>
          )}
        </div>
      </div>

      <BaseChart
        ref={chartRef}
        option={chartOption}
        style={{ height, width: '100%' }}
        theme={isDark ? 'dark' : undefined}
        onEvents={{
          click: (...args: unknown[]) => {
            console.log('Realtime chart clicked:', args[0])
          }
        }}
      />
    </div>
  )
}

export default RealtimeChart
