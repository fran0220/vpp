'use client'

import { useEffect, useRef, useState } from 'react'
import { ExportOptions, ExportTemplate, PRESET_TEMPLATES, exportData } from '@/lib/dataExport'
import ModalFocusTrap from '@/components/utils/ModalFocusTrap'

interface DataExportModalProps {
  isOpen: boolean
  onClose: () => void
  data: Record<string, string | number | boolean | null>[]
  title?: string
  defaultFilename?: string
}

const DataExportModal = ({ 
  isOpen, 
  onClose, 
  data, 
  title = '数据导出',
  defaultFilename = 'export'
}: DataExportModalProps) => {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'excel',
    filename: defaultFilename,
    includeHeaders: true
  })
  const [selectedTemplate, setSelectedTemplate] = useState<ExportTemplate | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  // 初始聚焦到关闭按钮，便于键盘操作
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => closeButtonRef.current?.focus(), 0)
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleExport = async () => {
    if (!data || data.length === 0) {
      alert('没有数据可导出')
      return
    }

    setIsExporting(true)
    
    try {
      const options: ExportOptions = {
        ...exportOptions,
        template: selectedTemplate || undefined
      }
      
      await exportData(data, options)
      alert('导出成功！')
      onClose()
    } catch (_error) {
      console.error('导出失败:', _error)
      alert(`导出失败: ${_error instanceof Error ? _error.message : '未知错误'}`)
    } finally {
      setIsExporting(false)
    }
  }

  const handleFormatChange = (format: ExportOptions['format']) => {
    setExportOptions(prev => ({ ...prev, format }))
    
    // 根据格式选择合适的模板
    const compatibleTemplate = PRESET_TEMPLATES.find(t => t.format === format)
    if (compatibleTemplate) {
      setSelectedTemplate(compatibleTemplate)
    } else {
      setSelectedTemplate(null)
    }
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'excel': return '📊'
      case 'csv': return '📄'
      case 'pdf': return '📋'
      case 'json': return '🔧'
      default: return '📁'
    }
  }

  const getFormatDescription = (format: string) => {
    switch (format) {
      case 'excel': return '适合数据分析和进一步处理'
      case 'csv': return '通用格式，兼容性好'
      case 'pdf': return '适合打印和分享'
      case 'json': return '适合程序处理'
      default: return ''
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" aria-modal="true" aria-labelledby="data-export-title" onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <ModalFocusTrap onEscape={onClose}>
      <div
        className="bg-background-card rounded-lg shadow-electric-lg border border-border max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
        ref={dialogRef}
        tabIndex={-1}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            onClose()
          }
        }}
      >
        <div className="p-6">
          {/* 标题 */}
          <div className="flex items-center justify-between mb-6">
            <h2 id="data-export-title" className="text-heading-3 text-foreground">{title}</h2>
            <button
              onClick={onClose}
              type="button"
              aria-label="关闭"
              className="text-foreground-muted hover:text-foreground focus-ring rounded"
              ref={closeButtonRef}
            >
              ✕
            </button>
          </div>

          {/* 数据信息 */}
          <div className="mb-6 p-4 bg-background-tertiary rounded-md">
            <div className="text-sm text-foreground-muted">
              <div>数据行数: <span className="font-medium">{data.length}</span></div>
              {data.length > 0 && (
                <div>数据列数: <span className="font-medium">{Object.keys(data[0]).length}</span></div>
              )}
            </div>
          </div>

          {/* 导出格式选择 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              选择导出格式
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['excel', 'csv', 'pdf', 'json'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => handleFormatChange(format)}
                  type="button"
                  className={`p-4 border rounded-lg text-left transition-colors focus-ring ${
                    exportOptions.format === format
                      ? 'border-electric-blue bg-electric-blue/10 text-electric-blue'
                      : 'border-border hover:border-electric-blue/40'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{getFormatIcon(format)}</span>
                    <div>
                      <div className="font-medium text-foreground">{format.toUpperCase()}</div>
                      <div className="text-xs text-foreground-muted">
                        {getFormatDescription(format)}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 文件名设置 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-2">
              文件名
            </label>
            <input
              type="text"
              value={exportOptions.filename}
              onChange={(e) => setExportOptions(prev => ({ ...prev, filename: e.target.value }))}
              className="w-full px-3 py-2 border border-border rounded-md focus-ring"
              placeholder="请输入文件名"
            />
          </div>

          {/* 模板选择 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              导出模板（可选）
            </label>
            <div className="space-y-2">
              <button
                onClick={() => setSelectedTemplate(null)}
                type="button"
                className={`w-full p-3 border rounded-lg text-left transition-colors focus-ring ${
                  !selectedTemplate
                    ? 'border-electric-blue bg-electric-blue/10 text-electric-blue'
                    : 'border-border hover:border-electric-blue/40'
                }`}
              >
                <div className="font-medium">默认模板</div>
                <div className="text-sm text-foreground-muted">使用原始数据结构</div>
              </button>
              
              {PRESET_TEMPLATES
                .filter(template => template.format === exportOptions.format)
                .map((template) => (
                <button
                  key={template.id}
                  onClick={() => setSelectedTemplate(template)}
                  type="button"
                  className={`w-full p-3 border rounded-lg text-left transition-colors focus-ring ${
                    selectedTemplate?.id === template.id
                      ? 'border-electric-blue bg-electric-blue/10 text-electric-blue'
                      : 'border-border hover:border-electric-blue/40'
                  }`}
                >
                  <div className="font-medium">{template.name}</div>
                  <div className="text-sm text-foreground-muted">{template.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 高级选项 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              高级选项
            </label>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={exportOptions.includeHeaders}
                  onChange={(e) => setExportOptions(prev => ({ ...prev, includeHeaders: e.target.checked }))}
                  className="rounded border-border text-electric-blue focus-ring"
                />
                <span className="ml-2 text-sm text-foreground">包含列标题</span>
              </label>
              
              {exportOptions.format === 'excel' && (
                <div>
                  <label className="block text-sm text-foreground mb-1">工作表名称</label>
                  <input
                    type="text"
                    value={exportOptions.sheetName || 'Sheet1'}
                    onChange={(e) => setExportOptions(prev => ({ ...prev, sheetName: e.target.value }))}
                    className="w-full px-3 py-2 border border-border rounded-md focus-ring"
                    placeholder="Sheet1"
                  />
                </div>
              )}
            </div>
          </div>

          {/* 模板详情 */}
          {selectedTemplate && (
            <div className="mb-6 p-4 bg-background-tertiary rounded-md">
              <div className="text-sm font-medium text-foreground mb-2">模板详情</div>
              <div className="text-sm text-foreground-muted space-y-1">
                <div>列数: {selectedTemplate.columns.length}</div>
                <div>列名: {selectedTemplate.columns.map(col => col.label).join(', ')}</div>
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex items-center justify-end space-x-3">
            <button
              onClick={onClose}
              type="button"
              className="px-4 py-2 text-foreground border border-border rounded-md hover:bg-background-hover focus-ring"
              disabled={isExporting}
            >
              取消
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting || !exportOptions.filename}
              type="button"
              className="px-4 py-2 bg-electric-blue text-background rounded-md hover:bg-electric-cyan disabled:opacity-50 disabled:cursor-not-allowed focus-ring"
            >
              {isExporting ? '导出中...' : '开始导出'}
            </button>
          </div>
        </div>
      </div>
      </ModalFocusTrap>
    </div>
  )
}

export default DataExportModal
