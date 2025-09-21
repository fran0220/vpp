'use client'

import Layout from '@/components/layout/Layout'
import { useState } from 'react'

export default function TestConsistencyPage() {
  const [activeTab, setActiveTab] = useState('components')

  return (
    <Layout>
      <div className="page-content">
        <div className="page-header fade-in-up">
          <div>
            <h1 className="page-title">视觉一致性测试</h1>
            <p className="page-subtitle">测试所有电力主题组件和样式的一致性</p>
          </div>
        </div>

        {/* 标签页导航 */}
        <div className="card-electric fade-in-up mb-6" style={{animationDelay: '0.1s'}}>
          <div className="p-6">
            <div className="flex space-x-4 border-b border-electric-blue/30 pb-4">
              {[
                { id: 'components', label: '组件测试' },
                { id: 'colors', label: '颜色系统' },
                { id: 'animations', label: '动画效果' },
                { id: 'responsive', label: '响应式设计' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-lg transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-electric-cyan/20 text-electric-cyan border border-electric-cyan/30'
                      : 'text-electric-blue hover:bg-electric-blue/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 组件测试 */}
        {activeTab === 'components' && (
          <div className="space-y-6 fade-in-up" style={{animationDelay: '0.2s'}}>
            {/* 按钮测试 */}
            <div className="card-electric">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-electric-blue mb-4">按钮组件</h3>
                <div className="flex flex-wrap gap-4">
                  <button className="btn-electric btn-electric-blue">主要按钮</button>
                  <button className="btn-electric btn-electric-cyan">次要按钮</button>
                  <button className="btn-electric btn-electric-green">成功按钮</button>
                  <button className="btn-electric btn-electric-yellow">警告按钮</button>
                  <button className="btn-electric btn-electric-red">危险按钮</button>
                  <button className="btn-electric btn-electric-gray">灰色按钮</button>
                </div>
              </div>
            </div>

            {/* 卡片测试 */}
            <div className="card-grid card-grid-3">
              <div className="card-electric interactive-hover">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">标准卡片</h4>
                  <p className="text-electric-gray">这是一个标准的电力主题卡片</p>
                </div>
              </div>
              <div className="card-electric-dark interactive-hover">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">深色卡片</h4>
                  <p className="text-electric-gray">这是一个深色的电力主题卡片</p>
                </div>
              </div>
              <div className="card-electric-glass interactive-hover">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">玻璃卡片</h4>
                  <p className="text-electric-gray">这是一个玻璃效果的电力主题卡片</p>
                </div>
              </div>
            </div>

            {/* 表单测试 */}
            <div className="card-electric">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-electric-blue mb-4">表单组件</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-electric-blue mb-2">
                      输入框
                    </label>
                    <input
                      type="text"
                      placeholder="请输入内容"
                      className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-electric-blue mb-2">
                      选择框
                    </label>
                    <select className="w-full px-3 py-2 border border-electric-blue/30 rounded-md bg-electric-dark/10 text-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-cyan">
                      <option>选项1</option>
                      <option>选项2</option>
                      <option>选项3</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 颜色系统测试 */}
        {activeTab === 'colors' && (
          <div className="space-y-6 fade-in-up" style={{animationDelay: '0.2s'}}>
            <div className="card-electric">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-electric-blue mb-4">电力主题颜色</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-blue rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-blue</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-cyan rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-cyan</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-green rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-green</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-yellow rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-yellow</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-red rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-red</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-purple rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-purple</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-gray rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-gray</span>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-electric-dark rounded-lg mx-auto mb-2"></div>
                    <span className="text-sm text-electric-gray">electric-dark</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 动画效果测试 */}
        {activeTab === 'animations' && (
          <div className="space-y-6 fade-in-up" style={{animationDelay: '0.2s'}}>
            <div className="card-grid card-grid-2">
              <div className="card-electric electric-pulse">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">电力脉冲</h4>
                  <p className="text-electric-gray">electric-pulse 动画效果</p>
                </div>
              </div>
              <div className="card-electric shimmer-effect">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">闪烁效果</h4>
                  <p className="text-electric-gray">shimmer-effect 动画效果</p>
                </div>
              </div>
              <div className="card-electric float-animation">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">浮动动画</h4>
                  <p className="text-electric-gray">float-animation 动画效果</p>
                </div>
              </div>
              <div className="card-electric interactive-hover">
                <div className="p-6">
                  <h4 className="text-lg font-semibold text-electric-blue mb-2">悬浮交互</h4>
                  <p className="text-electric-gray">interactive-hover 悬浮效果</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 响应式设计测试 */}
        {activeTab === 'responsive' && (
          <div className="space-y-6 fade-in-up" style={{animationDelay: '0.2s'}}>
            <div className="card-electric">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-electric-blue mb-4">响应式栅格系统</h3>
                <div className="space-y-6">
                  <div>
                    <h4 className="text-md font-medium text-electric-blue mb-2">2列栅格</h4>
                    <div className="card-grid card-grid-2">
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 1</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 2</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-md font-medium text-electric-blue mb-2">3列栅格</h4>
                    <div className="card-grid card-grid-3">
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 1</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 2</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 3</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-md font-medium text-electric-blue mb-2">4列栅格</h4>
                    <div className="card-grid card-grid-4">
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 1</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 2</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 3</span>
                      </div>
                      <div className="card-electric p-4">
                        <span className="text-electric-blue">列 4</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
