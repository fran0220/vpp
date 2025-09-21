'use client'

import { useMemo, useState } from 'react'
import BaseChart from './BaseChart'
import * as echarts from 'echarts'
import type { TooltipComponentOption } from 'echarts/components'
import { formatNumber, tooltipLine } from '@/utils/format'

interface MultiDimensionalData {
  name: string
  dimensions: Record<string, number>
  category?: string
}

interface MultiDimensionalChartProps {
  data: MultiDimensionalData[]
  title?: string
  height?: string
  chartType?: 'radar' | 'parallel' | 'scatter3d' | 'heatmap'
  dimensions?: string[]
  className?: string
}

const MultiDimensionalChart = ({ 
  data, 
  title = '多维数据分析', 
  height = '400px',
  chartType = 'radar',
  dimensions,
  className = ''
}: MultiDimensionalChartProps) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // 获取所有维度
  const allDimensions = useMemo(() => {
    if (dimensions) return dimensions
    const dimensionSet = new Set<string>()
    data.forEach(item => {
      Object.keys(item.dimensions).forEach(dim => dimensionSet.add(dim))
    })
    return Array.from(dimensionSet)
  }, [data, dimensions])

  // 获取所有分类
  const categories = useMemo(() => {
    const categorySet = new Set<string>()
    data.forEach(item => {
      if (item.category) categorySet.add(item.category)
    })
    return Array.from(categorySet)
  }, [data])

  // 过滤数据
  const filteredData = useMemo(() => {
    if (selectedCategory === 'all') return data
    return data.filter(item => item.category === selectedCategory)
  }, [data, selectedCategory])

  const chartOption = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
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

    const option: echarts.EChartsOption = {
      title: {
        text: title,
        left: 'center',
        textStyle: {
          fontSize: 16,
          fontWeight: 'bold' as const
        }
      },
      tooltip: { trigger: 'item' },
      legend: {
        data: categories.length > 0 ? categories : ['数据'],
        top: 30
      }
    }

    // 统一 tooltip 格式化（简单展示数值）
    if (option && option.tooltip) {
      (option.tooltip as unknown as TooltipComponentOption).formatter = (params: unknown) => {
        const p = params as { name?: string; value?: unknown; marker?: string; color?: string };
        if (!p) return ''
        let result = ''
        if (p.name) {
          result += `<div style=\"margin-bottom: 4px; font-weight: bold;\">${p.name}</div>`
        }
        if (Array.isArray(p.value)) {
          // 多维数组，显示第一维数值
          const v = p.value[p.value.length - 1]
          if (typeof v === 'number') result += tooltipLine('值', formatNumber(v, { decimals: 2, thousand: true }), p.color, p.marker)
        }
        return result
      }
    }

    switch (chartType) {
      case 'radar':
        // 雷达图配置
        const maxValues = allDimensions.map(dim => 
          Math.max(...filteredData.map(item => item.dimensions[dim] || 0))
        )

        option.radar = {
          indicator: allDimensions.map((dim, index) => ({
            name: dim,
            max: maxValues[index] * 1.2 // 留一些余量
          })),
          radius: '60%',
          center: ['50%', '55%']
        }

        option.series = [{
          type: 'radar',
          data: filteredData.map(item => ({
            value: allDimensions.map(dim => item.dimensions[dim] || 0),
            name: item.name,
            areaStyle: {
              opacity: 0.3
            }
          }))
        }]
        break

      case 'parallel':
        // 平行坐标图配置
        option.parallelAxis = allDimensions.map((dim, index) => ({
          dim: index,
          name: dim,
          type: 'value'
        }))

        option.parallel = {
          left: '5%',
          right: '13%',
          bottom: '10%',
          top: '20%'
        }

        option.series = [{
          type: 'parallel',
          lineStyle: {
            width: 2,
            opacity: 0.7
          },
          data: filteredData.map(item => ({
            value: allDimensions.map(dim => item.dimensions[dim] || 0),
            name: item.name
          }))
        }]
        break

      case 'heatmap':
        // 热力图配置
        const heatmapData: Array<[number, number, number]> = []
        filteredData.forEach((item, itemIndex) => {
          allDimensions.forEach((dim, dimIndex) => {
            heatmapData.push([dimIndex, itemIndex, item.dimensions[dim] || 0])
          })
        })

        option.grid = {
          height: '50%',
          top: '20%'
        }

        option.xAxis = {
          type: 'category',
          data: allDimensions,
          splitArea: {
            show: true
          }
        }

        option.yAxis = {
          type: 'category',
          data: filteredData.map(item => item.name),
          splitArea: {
            show: true
          }
        }

        option.visualMap = {
          min: 0,
          max: Math.max(...heatmapData.map(item => item[2])),
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: '5%',
          inRange: {
            color: ['#313695', '#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#ffffbf', '#fee090', '#fdae61', '#f46d43', '#d73027', '#a50026']
          }
        }

        option.series = [{
          type: 'heatmap',
          data: heatmapData,
          label: {
            show: true,
            formatter: (params: unknown) => {
              const param = params as { value: [number, number, number] };
              return param.value[2].toFixed(1);
            }
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          }
        }]
        break

      case 'scatter3d':
        // 3D散点图（需要前三个维度）
        if (allDimensions.length >= 3) {
          option.grid3D = {
            boxWidth: 200,
            boxHeight: 200,
            boxDepth: 200,
            viewControl: {
              projection: 'perspective'
            }
          }

          option.xAxis3D = {
            name: allDimensions[0],
            type: 'value'
          }

          option.yAxis3D = {
            name: allDimensions[1],
            type: 'value'
          }

          option.zAxis3D = {
            name: allDimensions[2],
            type: 'value'
          }

          option.series = [{
            type: 'scatter',
            data: filteredData.map(item => [
              item.dimensions[allDimensions[0]] || 0,
              item.dimensions[allDimensions[1]] || 0,
              item.dimensions[allDimensions[2]] || 0
            ]),
            symbolSize: 8,
            itemStyle: {
              opacity: 0.8
            },
            emphasis: {}
          }]
        }
        break
    }

    return option
  }, [filteredData, title, chartType, allDimensions, categories])

  const getChartTypeDisplayName = (type: string) => {
    switch (type) {
      case 'radar': return '雷达图'
      case 'parallel': return '平行坐标'
      case 'scatter3d': return '3D散点图'
      case 'heatmap': return '热力图'
      default: return type
    }
  }

  return (
    <div className={`bg-background-card border border-border shadow-electric-md rounded-lg shadow p-4 ${className}`}>
      {/* 控制面板 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <span className="text-sm font-medium text-foreground-muted">图表类型:</span>
          <span className="text-sm text-electric-blue">{getChartTypeDisplayName(chartType)}</span>
        </div>
        
        {categories.length > 0 && (
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-foreground-muted">分类:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-sm border border-border bg-background-secondary text-foreground rounded px-2 py-1 focus-ring"
            >
              <option value="all">全部</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <BaseChart
        option={chartOption}
        style={{ height, width: '100%' }}
        onEvents={{
          click: (...args: unknown[]) => {
            console.log('Multi-dimensional chart clicked:', args[0])
          }
        }}
      />

      {/* 维度信息 */}
      <div className="mt-4 p-3 bg-background-secondary border border-border rounded-md">
        <div className="text-sm text-foreground-muted">
          <strong className="text-foreground">维度:</strong> {allDimensions.join(', ')}
        </div>
        <div className="text-sm text-foreground-muted mt-1">
          <strong className="text-foreground">数据点:</strong> {filteredData.length} 个
        </div>
      </div>
    </div>
  )
}

export default MultiDimensionalChart
