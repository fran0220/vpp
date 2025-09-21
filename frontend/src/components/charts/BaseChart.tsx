'use client'

import { useEffect, useRef, useImperativeHandle, forwardRef, useMemo, useState } from 'react'
import * as echarts from 'echarts/core'
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DatasetComponent,
  TransformComponent,
  DataZoomComponent,
  ToolboxComponent,
  BrushComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkPointComponent,
} from 'echarts/components'
import { LineChart, BarChart, PieChart, ScatterChart, RadarChart, HeatmapChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DatasetComponent,
  TransformComponent,
  DataZoomComponent,
  ToolboxComponent,
  BrushComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkPointComponent,
  LineChart,
  BarChart,
  PieChart,
  ScatterChart,
  RadarChart,
  HeatmapChart,
  CanvasRenderer,
])

// 新的接口（ECharts原生配置）
export interface BaseChartProps {
  option: echarts.EChartsCoreOption
  style?: React.CSSProperties
  className?: string
  theme?: string
  onChartReady?: (chart: echarts.ECharts) => void
  onEvents?: Record<string, (...args: unknown[]) => void>
}

// 兼容旧接口（高级封装）
export interface LegacyBaseChartProps {
  data: Record<string, unknown>[]
  type: 'line' | 'bar' | 'area' | 'pie'
  height?: string
  options?: {
    xAxis?: { dataKey: string }
    lines?: Array<{ dataKey: string; stroke: string; name: string; strokeDasharray?: string }>
    bars?: Array<{ dataKey: string; fill: string; name: string }>
  }
  className?: string
}

export interface BaseChartRef {
  getChart: () => echarts.EChartsType | null
  resize: () => void
  setOption: (option: echarts.EChartsCoreOption, notMerge?: boolean) => void
}

// 类型守卫函数
function isLegacyProps(props: BaseChartProps | LegacyBaseChartProps): props is LegacyBaseChartProps {
  return 'data' in props && 'type' in props
}

// 将旧接口转换为ECharts配置
function convertLegacyToOption(props: LegacyBaseChartProps): echarts.EChartsCoreOption {
  const { data, type, options } = props

  if (!data || data.length === 0) {
    return {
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

  const baseOption: echarts.EChartsCoreOption = {
    grid: { top: 60, right: 30, bottom: 60, left: 60 },
    tooltip: { trigger: 'axis' },
    legend: { top: 10 }
  }

  if (type === 'line' && options?.xAxis && options?.lines) {
    return {
      ...baseOption,
      xAxis: {
        type: 'category',
        data: data.map(item => item[options.xAxis!.dataKey] as string)
      },
      yAxis: { type: 'value' },
      series: options.lines.map(line => ({
        name: line.name,
        type: 'line',
        data: data.map(item => item[line.dataKey] as number),
        lineStyle: {
          color: line.stroke,
          type: line.strokeDasharray ? 'dashed' : 'solid'
        }
      }))
    }
  }

  return baseOption
}

const BaseChart = forwardRef<BaseChartRef, BaseChartProps | LegacyBaseChartProps>((props, ref) => {
  // 处理两种不同的props接口
  const finalOption = isLegacyProps(props) ? convertLegacyToOption(props) : props.option
  const style = isLegacyProps(props)
    ? { height: props.height || '400px', width: '100%' }
    : (props.style || { height: '400px', width: '100%' })
  const className = props.className || ''
  // 自动主题：若未传入 theme，则根据 html.dark 切换 'dark' 主题
  const [dynamicTheme, setDynamicTheme] = useState<string | undefined>(undefined)
  const providedTheme = isLegacyProps(props) ? undefined : props.theme
  const effectiveTheme = providedTheme ?? dynamicTheme
  const onChartReady = isLegacyProps(props) ? undefined : props.onChartReady
  const onEvents = useMemo(() =>
    isLegacyProps(props) ? {} : (props.onEvents || {}),
    [props]
  )
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.EChartsType | null>(null)

  useImperativeHandle(ref, () => ({
    getChart: () => chartInstance.current,
    resize: () => {
      if (chartInstance.current) {
        chartInstance.current.resize()
      }
    },
    setOption: (newOption: echarts.EChartsCoreOption, notMerge = false) => {
      if (chartInstance.current) {
        chartInstance.current.setOption(newOption, notMerge)
      }
    }
  }))

  // 监听 html.dark 变化以自动切换主题
  useEffect(() => {
    if (providedTheme) return // 由外部控制
    const applyTheme = () => {
      if (typeof document !== 'undefined') {
        const isDark = document.documentElement.classList.contains('dark')
        setDynamicTheme(isDark ? 'dark' : undefined)
      }
    }
    applyTheme()
    const observer = new MutationObserver(() => applyTheme())
    if (typeof document !== 'undefined') {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    }
    return () => observer.disconnect()
  }, [providedTheme])

  // 读取 CSS 变量中的默认图表配色
  const getDefaultChartColors = () => {
    if (typeof window === 'undefined') return undefined
    const styles = getComputedStyle(document.documentElement)
    const vars = [
      '--chart-series-1','--chart-series-2','--chart-series-3','--chart-series-4',
      '--chart-series-5','--chart-series-6','--chart-series-7','--chart-series-8'
    ]
    const colors = vars
      .map(v => styles.getPropertyValue(v).trim())
      .filter(Boolean)
    return colors.length ? colors : undefined
  }

  // 初始化/重建图表
  useEffect(() => {
    if (!chartRef.current) return

    // 先销毁旧实例（主题变化时重建）
    if (chartInstance.current) {
      chartInstance.current.dispose()
      chartInstance.current = null
    }

    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current, effectiveTheme)

    // 若未提供颜色，注入默认配色（来自 CSS 变量）
    const defaults = getDefaultChartColors()
    if (defaults && finalOption && !(finalOption as any).color) {
      chartInstance.current.setOption({ color: defaults }, false)
    }

    // 调用准备回调
    if (onChartReady && chartInstance.current) {
      onChartReady(chartInstance.current)
    }

    // 窗口大小变化时重新调整图表大小
    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize()
      }
    }

    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (chartInstance.current) {
        chartInstance.current.dispose()
        chartInstance.current = null
      }
    }
  }, [effectiveTheme, onChartReady])

  // 当配置项变化时更新图表（保留默认配色作为兜底）
  useEffect(() => {
    if (chartInstance.current && finalOption) {
      const defaults = getDefaultChartColors()
      const withDefaults = defaults && !(finalOption as any).color
        ? { color: defaults, ...finalOption }
        : finalOption
      chartInstance.current.setOption(withDefaults, true)
    }
  }, [finalOption])

  // 当事件配置变化时更新事件绑定
  useEffect(() => {
    if (!chartInstance.current) return

    // 清除所有事件监听器
    chartInstance.current.off()

    // 重新绑定事件
    if (onEvents) {
      Object.entries(onEvents).forEach(([eventName, handler]) => {
        if (chartInstance.current) {
          chartInstance.current.on(eventName, handler)
        }
      })
    }
  }, [onEvents])

  return (
    <div
      ref={chartRef}
      style={style}
      className={className}
    />
  )
})

BaseChart.displayName = 'BaseChart'

export { BaseChart }
export default BaseChart
