/**
 * 数据导出工具库
 * 支持多种格式导出：Excel、CSV、PDF、JSON
 */

export interface ExportOptions {
  format: 'excel' | 'csv' | 'pdf' | 'json'
  filename?: string
  sheetName?: string
  includeHeaders?: boolean
  dateFormat?: string
  template?: ExportTemplate
}

export interface ExportTemplate {
  id: string
  name: string
  description: string
  format: 'excel' | 'csv' | 'pdf'
  columns: ExportColumn[]
  filters?: ExportFilter[]
  styling?: ExportStyling
  createdAt: string
  updatedAt: string
}

export interface ExportColumn {
  key: string
  label: string
  width?: number
  type?: 'text' | 'number' | 'date' | 'currency' | 'percentage'
  format?: string
  visible?: boolean
  sortable?: boolean
}

export interface ExportFilter {
  column: string
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'startsWith' | 'endsWith'
  value: string | number | boolean | null
}

export interface ExportStyling {
  headerStyle?: {
    backgroundColor?: string
    fontColor?: string
    fontSize?: number
    bold?: boolean
  }
  dataStyle?: {
    fontSize?: number
    alternateRowColor?: string
  }
  borderStyle?: {
    enabled?: boolean
    color?: string
    width?: number
  }
}

/**
 * 导出为 CSV 格式
 */
export function exportToCSV(data: Record<string, unknown>[], options: ExportOptions = { format: 'csv' }): void {
  if (!data || data.length === 0) {
    throw new Error('没有数据可导出')
  }

  const { filename = 'export', includeHeaders = true } = options
  
  // 获取列名
  const headers = Object.keys(data[0])
  
  // 构建 CSV 内容
  let csvContent = ''
  
  if (includeHeaders) {
    csvContent += headers.join(',') + '\n'
  }
  
  data.forEach(row => {
    const values = headers.map(header => {
      const value = row[header]
      // 处理包含逗号或引号的值
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`
      }
      return value || ''
    })
    csvContent += values.join(',') + '\n'
  })
  
  // 创建并下载文件
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  downloadFile(blob, `${filename}.csv`)
}

/**
 * 导出为 Excel 格式（使用 SheetJS）
 */
export async function exportToExcel(data: Record<string, unknown>[], options: ExportOptions = { format: 'excel' }): Promise<void> {
  try {
    // 动态导入 SheetJS
    const XLSX = await import('xlsx')
    
    if (!data || data.length === 0) {
      throw new Error('没有数据可导出')
    }

    const { filename = 'export', sheetName = 'Sheet1', template } = options
    
    let processedData = data
    
    // 如果有模板，应用模板设置
    if (template) {
      processedData = applyTemplate(data, template)
    }
    
    // 创建工作簿
    const workbook = XLSX.utils.book_new()
    
    // 创建工作表
    const worksheet = XLSX.utils.json_to_sheet(processedData)
    
    // 设置列宽
    if (template?.columns) {
      const colWidths = template.columns.map(col => ({ wch: col.width || 15 }))
      worksheet['!cols'] = colWidths
    }
    
    // 添加工作表到工作簿
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
    
    // 导出文件
    XLSX.writeFile(workbook, `${filename}.xlsx`)
    
  } catch (_error) {
    console.error('Excel 导出失败:', _error)
    throw new Error('Excel 导出失败，请检查数据格式')
  }
}

/**
 * 导出为 PDF 格式（使用 jsPDF）
 */
export async function exportToPDF(data: Record<string, unknown>[], options: ExportOptions = { format: 'pdf' }): Promise<void> {
  try {
    // 动态导入 jsPDF
    const { jsPDF } = await import('jspdf')
    await import('jspdf-autotable')
    
    if (!data || data.length === 0) {
      throw new Error('没有数据可导出')
    }

    const { filename = 'export', template } = options
    
    const doc = new jsPDF()
    
    // 设置中文字体支持
    doc.setFont('helvetica')
    
    // 添加标题
    doc.setFontSize(16)
    doc.text('数据导出报告', 20, 20)
    
    // 添加导出时间
    doc.setFontSize(10)
    doc.text(`导出时间: ${new Date().toLocaleString('zh-CN')}`, 20, 30)
    
    let processedData = data
    let columns = Object.keys(data[0]).map(key => ({ header: key, dataKey: key }))
    
    // 如果有模板，应用模板设置
    if (template) {
      processedData = applyTemplate(data, template)
      columns = template.columns
        .filter(col => col.visible !== false)
        .map(col => ({ header: col.label, dataKey: col.key }))
    }
    
    // 添加表格
    ;(doc as typeof doc & { autoTable: (options: Record<string, unknown>) => void }).autoTable({
      columns,
      body: processedData,
      startY: 40,
      styles: {
        fontSize: 8,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [66, 139, 202],
        textColor: 255,
        fontSize: 9,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245]
      }
    })
    
    // 保存文件
    doc.save(`${filename}.pdf`)
    
  } catch (_error) {
    console.error('PDF 导出失败:', _error)
    throw new Error('PDF 导出失败，请检查数据格式')
  }
}

/**
 * 导出为 JSON 格式
 */
export function exportToJSON(data: Record<string, unknown>[], options: ExportOptions = { format: 'json' }): void {
  if (!data || data.length === 0) {
    throw new Error('没有数据可导出')
  }

  const { filename = 'export', template } = options
  
  let processedData = data
  
  // 如果有模板，应用模板设置
  if (template) {
    processedData = applyTemplate(data, template)
  }
  
  const jsonContent = JSON.stringify(processedData, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json' })
  downloadFile(blob, `${filename}.json`)
}

/**
 * 应用导出模板
 */
function applyTemplate(data: Record<string, unknown>[], template: ExportTemplate): Record<string, unknown>[] {
  return data.map(row => {
    const processedRow: Record<string, unknown> = {}
    
    template.columns.forEach(col => {
      if (col.visible !== false) {
        let value = row[col.key]
        
        // 根据类型格式化数据
        switch (col.type) {
          case 'currency':
            value = typeof value === 'number' ? `¥${value.toFixed(2)}` : value
            break
          case 'percentage':
            value = typeof value === 'number' ? `${(value * 100).toFixed(2)}%` : value
            break
          case 'date':
            if (value && col.format && (typeof value === 'string' || typeof value === 'number' || value instanceof Date)) {
              value = new Date(value).toLocaleDateString('zh-CN')
            }
            break
          case 'number':
            if (typeof value === 'number' && col.format) {
              const decimals = parseInt(col.format) || 2
              value = value.toFixed(decimals)
            }
            break
        }
        
        processedRow[col.label || col.key] = value
      }
    })
    
    return processedRow
  })
}

/**
 * 下载文件
 */
function downloadFile(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

/**
 * 通用导出函数
 */
export async function exportData(data: Record<string, unknown>[], options: ExportOptions): Promise<void> {
  try {
    switch (options.format) {
      case 'csv':
        exportToCSV(data, options)
        break
      case 'excel':
        await exportToExcel(data, options)
        break
      case 'pdf':
        await exportToPDF(data, options)
        break
      case 'json':
        exportToJSON(data, options)
        break
      default:
        throw new Error(`不支持的导出格式: ${options.format}`)
    }
  } catch (_error) {
    console.error('数据导出失败:', _error)
    throw _error
  }
}

/**
 * 预设导出模板
 */
export const PRESET_TEMPLATES: ExportTemplate[] = [
  {
    id: 'market_data',
    name: '市场数据报告',
    description: '标准市场数据导出模板',
    format: 'excel',
    columns: [
      { key: 'timestamp', label: '时间', type: 'date', width: 20 },
      { key: 'price', label: '价格(元/MWh)', type: 'currency', width: 15 },
      { key: 'volume', label: '交易量(MW)', type: 'number', width: 15 },
      { key: 'change', label: '涨跌幅', type: 'percentage', width: 12 }
    ],
    createdAt: '2025-01-22',
    updatedAt: '2025-01-22'
  },
  {
    id: 'unit_status',
    name: '机组状态报告',
    description: '机组运行状态导出模板',
    format: 'excel',
    columns: [
      { key: 'unitId', label: '机组编号', type: 'text', width: 15 },
      { key: 'status', label: '运行状态', type: 'text', width: 12 },
      { key: 'currentOutput', label: '当前出力(MW)', type: 'number', width: 18 },
      { key: 'efficiency', label: '效率', type: 'percentage', width: 12 },
      { key: 'timestamp', label: '更新时间', type: 'date', width: 20 }
    ],
    createdAt: '2025-01-22',
    updatedAt: '2025-01-22'
  }
]
