'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import PageHeader from '@/components/shared/PageHeader';
// 移除shadcn/ui组件导入，使用标准CSS类
import { MetricCard, StatusBadge, EmptyState, LoadingState } from '@/components/shared';
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Zap,
  MapPin,
  Users,
  Power,
  Gauge
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatPower } from '@/lib/utils';
// getStatusBadgeVariant unused import

interface VirtualPowerPlant {
  id: number;
  name: string;
  code: string;
  description: string;
  region: string;
  operator: string;
  totalCapacity: number;
  availableCapacity: number;
  currentOutput: number;
  status: string;
  isCertified: boolean;
  certificationLevel: string;
  overallRating: number;
  stationCount: number;
  createdAt: string;
  updatedAt: string;
}

const VirtualPowerPlantPage = () => {
  const router = useRouter();
  const [vpps, setVpps] = useState<VirtualPowerPlant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { toast } = useToast();

  const fetchVirtualPowerPlants = useCallback(async () => {
    try {
      setLoading(true);
      const { apiFetch } = await import('@/utils/api-helper');
      const response = await apiFetch('/api/vpp/virtual-power-plants');

      if (!response.ok) {
        throw new Error('获取虚拟电厂列表失败');
      }

      const data = await response.json();
      setVpps(data.data || []);
    } catch (_error) {
      console.error('获取虚拟电厂列表失败:', _error);
      toast({
        title: "错误",
        description: "获取虚拟电厂列表失败",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchVirtualPowerPlants();
  }, [fetchVirtualPowerPlants]);

  // 状态徽章和认证徽章现在使用共享的StatusBadge组件

  const filteredVpps = vpps.filter(vpp => {
    const matchesSearch = vpp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vpp.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vpp.region.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || vpp.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const totalCapacity = vpps.reduce((sum, vpp) => sum + vpp.totalCapacity, 0);
  const totalOutput = vpps.reduce((sum, vpp) => sum + vpp.currentOutput, 0);
  const activeVpps = vpps.filter(vpp => vpp.status === 'active').length;

  if (loading) {
    return (
      <LoadingState
        message="正在加载虚拟电厂数据..."
        size="lg"
        variant="dots"
        fullPage
      />
    );
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <PageHeader 
            title="虚拟电厂管理"
            subtitle="智能电力资源聚合与优化调度平台"
            icon={Zap}
            actions={
              <button className="btn-electric">
                <Plus className="w-4 h-4 mr-2" />
                新建虚拟电厂
              </button>
            }
          />

          {/* 统计卡片 */}
          <div className="page-section">
            <div className="card-grid card-grid-4 fade-in-up" style={{animationDelay: '0.1s'}}>
            {/* 虚拟电厂总数 */}
          <MetricCard
            title="虚拟电厂总数"
            value={vpps.length}
            icon={Zap}
            color="cyan"
            description="系统总览"
          />

          {/* 运行中电厂 */}
          <MetricCard
            title="运行中"
            value={activeVpps}
            icon={Power}
            color="green"
            description="在线状态"
          />

          {/* 总装机容量 */}
          <MetricCard
            title="总装机容量"
            value={formatPower(totalCapacity)}
            icon={Gauge}
            color="purple"
            description="装机规模"
          />

          {/* 当前出力 */}
          <MetricCard
            title="当前出力"
            value={formatPower(totalOutput)}
            icon={Zap}
            color="orange"
            description="实时功率"
          />
            </div>
          </div>

          {/* 搜索和筛选 */}
          <div className="page-section">
            <div className="card-electric p-spacing-lg fade-in-up" style={{animationDelay: '0.2s'}}>
              <div className="responsive-flex-col gap-4">
              <div className="flex-1">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-foreground-muted w-5 h-5 group-focus-within:text-electric-cyan transition-colors duration-300" />
                  <input
                    placeholder="搜索虚拟电厂名称、编码或区域..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="form-input pl-12 input-lg text-lg"
                  />
                  <div className="absolute inset-0 rounded-md electric-gradient opacity-0 group-focus-within:opacity-10 transition-opacity duration-300 pointer-events-none"></div>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="select-base button-lg pr-10"
                  >
                    <option value="all">所有状态</option>
                    <option value="active">运行中</option>
                    <option value="inactive">停用</option>
                    <option value="maintenance">维护中</option>
                    <option value="suspended">暂停</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex-center px-2 pointer-events-none">
                    <Filter className="w-4 h-4 text-foreground-muted" />
                  </div>
                </div>
                <button className="btn-ghost-electric button-lg">
                  <Filter className="w-4 h-4 mr-2" />
                  高级筛选
                </button>
                </div>
              </div>
            </div>
          </div>

          {/* 虚拟电厂列表 */}
          <div className="page-section">
            <div className="card-grid card-grid-3 fade-in-up" style={{animationDelay: '0.3s'}}>
            {filteredVpps.map((vpp) => (
            <div
              key={vpp.id}
              className="data-center-card interactive-hover transition-slow overflow-hidden relative"
            >
              {/* 卡片背景光效 */}
              <div className="absolute inset-0 electric-gradient opacity-0 hover:opacity-5 transition-opacity duration-500"></div>

              <div className="card-content-standard pb-4 relative z-10">
                <div className="flex-between">
                  <div className="flex-1">
                    <div className="flex-start gap-3 mb-3">
                      <div className="p-2 electric-gradient rounded-lg electric-glow">
                        <Zap className="w-5 h-5 text-background" />
                      </div>
                      <div>
                        <h3 className="text-heading-4 text-foreground hover:text-electric-cyan transition-colors duration-300">
                          {vpp.name}
                        </h3>
                        <p className="text-body-small text-foreground-muted font-mono">{vpp.code}</p>
                      </div>
                    </div>
                    <div className="nav-item-content flex-wrap">
                      <StatusBadge status={vpp.status} />
                      <StatusBadge 
                        status={vpp.isCertified ? vpp.certificationLevel : 'uncertified'}
                        customConfig={{
                          A: { label: 'A级认证', className: 'badge-electric' },
                          B: { label: 'B级认证', className: 'badge-success' },
                          C: { label: 'C级认证', className: 'badge-warning' },
                          uncertified: { label: '未认证', className: 'badge-neutral' }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="card-content-standard pt-0 relative z-10">
                <div className="page-section">
                  {/* 位置和运营商信息 */}
                  <div className="flex-start text-body-small text-foreground-secondary bg-background-tertiary rounded-lg p-spacing-md">
                    <MapPin className="w-4 h-4 mr-2 text-electric-cyan" />
                    <span className="font-medium">{vpp.region}</span>
                    <span className="mx-2 text-foreground-muted">|</span>
                    <span>{vpp.operator}</span>
                  </div>

                  {/* 电站数量 */}
                  <div className="flex-start text-body-small text-foreground-secondary bg-background-tertiary rounded-lg p-spacing-md">
                    <Users className="w-4 h-4 mr-2 text-status-success" />
                    <span className="font-medium">{vpp.stationCount} 个电站</span>
                    <span className="ml-auto text-caption text-foreground-muted">已接入</span>
                  </div>

                  {/* 功率数据网格 */}
                  <div className="card-grid card-grid-2">
                    <div className="bg-background-tertiary rounded-lg p-spacing-md border border-border">
                      <p className="text-caption text-foreground-muted mb-1">装机容量</p>
                      <p className="text-heading-4 text-electric-purple">{formatPower(vpp.totalCapacity)}</p>
                    </div>
                    <div className="bg-background-tertiary rounded-lg p-spacing-md border border-border">
                      <p className="text-caption text-foreground-muted mb-1">当前出力</p>
                      <p className="text-heading-4 text-electric-orange">{formatPower(vpp.currentOutput)}</p>
                    </div>
                  </div>

                  {/* 综合评级 - 科技感进度条 */}
                  <div className="page-section">
                    <div className="flex-between">
                      <p className="text-body-small text-foreground-muted">综合评级</p>
                      <span className="text-body font-bold text-electric-cyan">{vpp.overallRating.toFixed(1)}</span>
                    </div>
                    <div className="relative">
                      <div className="progress-container bg-background-tertiary">
                        <div
                          className="progress-bar progress-electric electric-glow transition-slow"
                          style={{ width: `${vpp.overallRating}%` }}
                        ></div>
                      </div>
                      <div className="absolute inset-0 electric-gradient opacity-20 rounded-full animate-pulse"></div>
                    </div>
                  </div>

                  {/* 操作按钮 */}
                  <div className="form-actions">
                    <button
                      className="btn-electric button-sm flex-1"
                      onClick={() => router.push(`/virtual-power-plant/${vpp.id}`)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      查看详情
                    </button>
                    <button className="btn-ghost-electric button-sm flex-1">
                      <Edit className="w-4 h-4 mr-1" />
                      编辑
                    </button>
                    <button className="btn-ghost-electric button-sm text-status-error hover:text-electric-red border-status-error/30 hover:border-electric-red">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            ))}
            </div>
          </div>

          {/* 空状态 */}
          {filteredVpps.length === 0 && (
            <div className="page-section">
              <div className="card-electric fade-in-up" style={{animationDelay: '0.4s'}}>
              <EmptyState
              icon={Zap}
              title={searchTerm || statusFilter !== 'all' ? '未找到匹配的虚拟电厂' : '暂无虚拟电厂'}
              description={searchTerm || statusFilter !== 'all'
                ? '请尝试调整搜索条件或筛选器，或者创建新的虚拟电厂'
                : '开始创建您的第一个虚拟电厂，构建智能电力管理系统'
              }
              action={{
                label: '创建虚拟电厂',
                onClick: () => console.log('创建虚拟电厂')
              }}
              size="lg"
              />
              </div>
            </div>
          )}
        </div>
      </Layout>
    </ProtectedRoute>
  );
};

export default VirtualPowerPlantPage;