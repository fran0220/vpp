'use client'

import { useMemo } from 'react'
import BaseChart from './BaseChart'
import * as echarts from 'echarts'
import { formatPower, formatNumber, formatPercent, tooltipLine } from '@/utils/format'

interface UnitStatusData {
  status: string
  count: number
  capacity?: number
}

interface UnitStatusChartProps {
  data: UnitStatusData[]
  title?: string
  height?: string
  showCapacity?: boolean
  className?: string
}

const UnitStatusChart = ({ 
  data, 
  title = '机组状态分布', 
  height = '300px',
  showCapacity = false,
  className = ''
}: UnitStatusChartProps) => {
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

    const getStatusLabel = (status: string) => {
      switch (status) {
        case 'running': return '运行中'
        case 'standby': return '待机'
        case 'maintenance': return '维护中'
        default: return status
      }
    }

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'running': return '#10b981'
        case 'standby': return '#f59e0b'
        case 'maintenance': return '#ef4444'
        default: return '#6b7280'
      }
    }

    const pieData = data.map(item => ({
      name: getStatusLabel(item.status),
      value: showCapacity ? (item.capacity || 0) : item.count,
      itemStyle: {
        color: getStatusColor(item.status)
      },
      label: {
        formatter: showCapacity 
          ? '{b}: {c} MW ({d}%)'
          : '{b}: {c} 台 ({d}%)',
        color: '#e2e8f0'
      }
    }))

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
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { marker: string; name: string; value: number; percent: number; color?: string };
          const valueStr = showCapacity ? formatPower(p.value, 'MW', { decimals: 1 }) : `${formatNumber(p.value, { decimals: 0 })} 台`
          return `${tooltipLine(p.name, valueStr, p.color, p.marker)}${tooltipLine('占比', formatPercent(p.percent))}`
        }
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'middle',
        textStyle: {
          fontSize: 12,
          color: '#e2e8f0'
        }
      },
      series: [
        {
          name: showCapacity ? '容量分布' : '数量分布',
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['60%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 8,
            borderColor: '#374151',
            borderWidth: 2
          },
          label: {
            show: true,
            position: 'outside',
            fontSize: 12,
            fontWeight: 'bold' as const,
            color: '#e2e8f0'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold' as const,
              color: '#e2e8f0'
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          },
          labelLine: {
            show: true,
            length: 15,
            length2: 10,
            lineStyle: {
              color: '#64748b'
            }
          },
          data: pieData,
          animationType: 'scale',
          animationEasing: 'elasticOut',
          animationDelay: (_idx: number) => Math.random() * 200
        }
      ]
    }

    return option
  }, [data, title, showCapacity])

  return (
    <div className={`bg-background-card border border-border shadow-electric-md rounded-lg shadow p-4 ${className}`}>
      <BaseChart
        option={chartOption}
        style={{ height, width: '100%' }}
        onEvents={{
          click: (...args: unknown[]) => {
            console.log('Pie chart clicked:', args[0])
          }
        }}
      />
    </div>
  )
}

export default UnitStatusChart
