'use client'

import { useMemo, useEffect, useState } from 'react'
import BaseChart from './BaseChart'
import * as echarts from 'echarts'
import type { TooltipComponentOption } from 'echarts/components'
import { formatPricePerMWh, formatPower, tooltipLine } from '@/utils/format'
import { useAppStore } from '@/store/appStore'

interface PriceData {
  timestamp: string
  price: number
  volume?: number
}

interface PriceTrendChartProps {
  data: PriceData[]
  title?: string
  height?: string
  showVolume?: boolean
  className?: string
}

const PriceTrendChart = ({
  data, 
  title = '电价趋势', 
  height = '400px',
  showVolume = false,
  className = ''
}: PriceTrendChartProps) => {
  const { theme } = useAppStore()
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const calc = () => setIsDark(theme === 'system' ? mq.matches : theme === 'dark')
    calc()
    const onChange = () => calc()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])
  const chartOption = useMemo(() => {
    if (!data || data.length === 0) {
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
            text: '暂无数据',
            fontSize: 14,
            fill: '#64748b'
          }
        }
      }
    }

    const times = data.map(item => new Date(item.timestamp).toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }))
    const prices = data.map(item => item.price)
    const volumes = data.map(item => item.volume || 0)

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
          if (Array.isArray(paramArray)) {
            let result = `<div style="margin-bottom: 4px;">${paramArray[0].axisValue}</div>`
            paramArray.forEach((param: { axisValue: string; value: number; seriesName: string; color: string; marker: string }) => {
              if (param.seriesName === '电价') {
                result += `<div style="color: ${param.color};">
                  ${param.marker} ${param.seriesName}: ¥${param.value.toFixed(2)}/MWh
                </div>`
              } else if (param.seriesName === '交易量') {
                result += `<div style="color: ${param.color};">
                  ${param.marker} ${param.seriesName}: ${param.value.toFixed(1)} MW
                </div>`
              }
            })
            return result
          }
          return ''
        }
      },
      legend: {
        data: showVolume ? ['电价', '交易量'] : ['电价'],
        top: 30,
        textStyle: {
          color: '#e2e8f0'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: showVolume ? '20%' : '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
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
        },
      },
      yAxis: showVolume ? [
        {
          type: 'value',
          name: '电价 (元/MWh)',
          position: 'left',
          axisLabel: {
            formatter: '¥{value}',
            color: '#e2e8f0'
          },
          nameTextStyle: {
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
        {
          type: 'value',
          name: '交易量 (MW)',
          position: 'right',
          axisLabel: {
            formatter: '{value} MW',
            color: '#e2e8f0'
          },
          nameTextStyle: {
            color: '#e2e8f0'
          },
          axisLine: {
            lineStyle: {
              color: '#374151'
            }
          },
          splitLine: {
            show: false
          }
        }
      ] : {
        type: 'value',
        name: '电价 (元/MWh)',
        axisLabel: {
          formatter: '¥{value}',
          color: '#e2e8f0'
        },
        nameTextStyle: {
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
          name: '电价',
          type: 'line' as const,
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            width: 3,
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#4f46e5' },
              { offset: 1, color: '#06b6d4' }
            ])
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(79, 70, 229, 0.3)' },
              { offset: 1, color: 'rgba(79, 70, 229, 0.05)' }
            ])
          },
          data: prices,
          yAxisIndex: 0
        },
        ...(showVolume ? [{
          name: '交易量',
          type: 'bar' as const,
          data: volumes,
          yAxisIndex: 1,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(34, 197, 94, 0.8)' },
              { offset: 1, color: 'rgba(34, 197, 94, 0.3)' }
            ])
          },
          barWidth: '60%'
        }] : [])
      ],
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    }

    // 统一 tooltip 格式化
    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const paramArray = params as Array<{ axisValue: string; value: number; seriesName: string; color: string; marker: string }>;
        if (!Array.isArray(paramArray)) return ''
        let result = `<div style="margin-bottom: 4px; font-weight: bold;">${paramArray[0].axisValue}</div>`
        for (const p of paramArray) {
          if (p.seriesName === '电价') {
            result += tooltipLine(p.seriesName, formatPricePerMWh(p.value), p.color, p.marker)
          } else if (p.seriesName === '交易量') {
            result += tooltipLine(p.seriesName, formatPower(p.value, 'MW', { decimals: 1 }), p.color, p.marker)
          }
        }
        return result
      }
    }

    return option
  }, [data, title, showVolume])

  return (
    <div className={`bg-background-card rounded-lg shadow-electric-md border border-border p-4 ${className}`}>
      <BaseChart
        option={chartOption}
        style={{ height, width: '100%' }}
        theme={isDark ? 'dark' : undefined}
        onEvents={{
          click: (...args: unknown[]) => {
            console.log('Chart clicked:', args[0])
          }
        }}
      />
    </div>
  )
}

export default PriceTrendChart
