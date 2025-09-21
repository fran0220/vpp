'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Zap,
  MapPin,
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Settings,
  BarChart3,
  Activity,
  // DollarSign, // Unused import
  Gauge,
  Factory,
  Wifi,
  WifiOff,
  Power,
  Database,
  Shield,
  Cpu,
  Monitor,
  Layers
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn, formatPower } from '@/lib/utils';
// getStatusBadgeVariant unused import

interface VirtualPowerPlant {
  id: number;
  name: string;
  code: string;
  description: string;
  region: string;
  operator: string;
  contactPerson: string;
  contactPhone: string;
  totalCapacity: number;
  availableCapacity: number;
  currentOutput: number;
  status: string;
  isCertified: boolean;
  certificationLevel: string;
  capabilityScore: number;
  responseScore: number;
  overallRating: number;
  lastRatingDate: string;
  stations: Station[];
  aggregationData: AggregationData;
  createdAt: string;
  updatedAt: string;
}

interface Station {
  id: number;
  name: string;
  code: string;
  type: string;
  installedCapacity: number;
  currentOutput: number;
  status: string;
  efficiency: number;
  joinDate: string;
  weight: number;
  priority: number;
  revenueShare: number;
}

interface AggregationData {
  totalActivePower: number;
  totalCapacity: number;
  availableCapacity: number;
  onlineStations: number;
  totalStations: number;
  avgEfficiency: number;
  totalRevenue: number;
  netProfit: number;
  upwardRegulation: number;
  downwardRegulation: number;
  timestamp: string;
}

const VirtualPowerPlantDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [vpp, setVpp] = useState<VirtualPowerPlant | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchVirtualPowerPlant = useCallback(async (id: number) => {
    try {
      setLoading(true);
      const { apiFetch } = await import('@/utils/api-helper');
      const response = await apiFetch(`/api/vpp/virtual-power-plants/${id}`);

      if (!response.ok) {
        throw new Error('获取虚拟电厂详情失败');
      }

      const data = await response.json();
      setVpp(data);
    } catch (_error) {
      console.error('获取虚拟电厂详情失败:', _error);
      toast({
        title: "错误",
        description: "获取虚拟电厂详情失败",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (params.id) {
      fetchVirtualPowerPlant(Number(params.id));
    }
  }, [params.id, fetchVirtualPowerPlant]);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: '运行中', variant: 'success' as const, icon: CheckCircle, glow: 'shadow-green-500/30' },
      inactive: { label: '停用', variant: 'secondary' as const, icon: Clock, glow: 'shadow-slate-500/20' },
      maintenance: { label: '维护中', variant: 'warning' as const, icon: AlertCircle, glow: 'shadow-yellow-500/30' },
      suspended: { label: '暂停', variant: 'destructive' as const, icon: AlertCircle, glow: 'shadow-red-500/30' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    const Icon = config.icon;

    return (
      <Badge
        variant={config.variant}
        className={cn(
          "flex items-center gap-1 shadow-lg transition-all duration-300 hover:scale-105",
          config.glow
        )}
      >
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const getCertificationBadge = (isCertified: boolean, level: string) => {
    if (!isCertified) {
      return (
        <Badge variant="outline" className="border-slate-600 text-slate-400">
          未认证
        </Badge>
      );
    }

    const levelConfig = {
      A: { label: 'A级认证', variant: 'electric' as const, glow: 'shadow-cyan-400/30' },
      B: { label: 'B级认证', variant: 'power' as const, glow: 'shadow-green-400/30' },
      C: { label: 'C级认证', variant: 'outline' as const, glow: 'shadow-slate-500/20' }
    };

    const config = levelConfig[level as keyof typeof levelConfig] || levelConfig.C;

    return (
      <Badge
        variant={config.variant}
        className={cn("shadow-lg transition-all duration-300 hover:scale-105", config.glow)}
      >
        {config.label}
      </Badge>
    );
  };

  const getStationTypeIcon = (type: string) => {
    const typeConfig = {
      thermal: { icon: Factory, color: 'text-red-400', bg: 'bg-red-500/20' },
      hydro: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-500/20' },
      wind: { icon: Wifi, color: 'text-green-400', bg: 'bg-green-500/20' },
      solar: { icon: Zap, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
      nuclear: { icon: Gauge, color: 'text-purple-400', bg: 'bg-purple-500/20' },
      storage: { icon: Database, color: 'text-indigo-400', bg: 'bg-indigo-500/20' },
      biomass: { icon: Layers, color: 'text-orange-400', bg: 'bg-orange-500/20' },
      load: { icon: Cpu, color: 'text-cyan-400', bg: 'bg-cyan-500/20' }
    };

    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.thermal;
    const Icon = config.icon;
    return (
      <div className={cn("p-2 rounded-lg", config.bg)}>
        <Icon className={cn("w-5 h-5", config.color)} />
      </div>
    );
  };

  const getStationStatusIcon = (status: string) => {
    return status === 'online' ?
      <div className="flex-start text-status-success">
        <div className="w-2 h-2 bg-status-success rounded-full animate-pulse"></div>
        <Wifi className="w-4 h-4" />
      </div> :
      <div className="flex-start text-foreground-muted">
        <div className="w-2 h-2 bg-foreground-muted rounded-full"></div>
        <WifiOff className="w-4 h-4" />
      </div>;
  };

  if (loading) {
    return (
      <div className="page-container flex-center">
        <div className="text-center">
          <div className="relative mb-spacing-lg">
            <div className="loading-spinner mx-auto scale-150"></div>
            <div className="absolute inset-0 rounded-full bg-electric-cyan/20 animate-pulse"></div>
          </div>
          <p className="text-foreground font-medium text-heading-4">正在加载虚拟电厂详情...</p>
          <div className="loading-dots mt-spacing-md">
            <div className="loading-dot"></div>
            <div className="loading-dot" style={{ animationDelay: '0.1s' }}></div>
            <div className="loading-dot" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!vpp) {
    return (
      <div className="page-container flex-center">
        <div className="text-center">
          <div className="relative mb-spacing-xl">
            <div className="absolute inset-0 danger-gradient opacity-20 rounded-full blur-2xl"></div>
            <div className="relative p-spacing-lg bg-background-tertiary/50 rounded-full inline-block">
              <AlertCircle className="w-16 h-16 text-status-error" />
            </div>
          </div>
          <h3 className="text-heading-2 text-foreground mb-spacing-md">虚拟电厂不存在</h3>
          <p className="text-foreground-muted mb-spacing-xl container-narrow">
            请检查虚拟电厂ID是否正确，或者该虚拟电厂可能已被删除
          </p>
          <Button variant="electric" size="lg" onClick={() => router.back()}>
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
          <div className="page-section">
            <PageHeader 
              title={vpp?.name || '虚拟电厂详情'}
              subtitle={vpp ? `${vpp.code} | ${vpp.region}` : '虚拟电厂详细信息管理'}
              icon={Zap}
              actions={
                <div className="flex items-center space-x-2">
                  <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    返回
                  </Button>
                  {vpp && (
                    <>
                      {getStatusBadge(vpp.status)}
                      {getCertificationBadge(vpp.isCertified, vpp.certificationLevel)}
                      <Button variant="outline">
                        <Settings className="w-4 h-4 mr-2" />
                        设置
                      </Button>
                    </>
                  )}
                </div>
              }
            />
          </div>

          <div className="page-section">

          {/* 关键指标卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 装机容量 */}
          <Card className="card-electric interactive-hover electric-glow-hover">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground-muted">装机容量</p>
                  <p className="text-3xl font-bold text-electric-cyan">{formatPower(vpp.totalCapacity)}</p>
                  <div className="flex items-center text-xs text-foreground-muted">
                    <Gauge className="w-3 h-3 mr-1" />
                    总装机规模
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl shadow-lg shadow-cyan-500/25">
                    <Zap className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 当前出力 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-green-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground-muted">当前出力</p>
                  <p className="text-3xl font-bold text-status-success">{formatPower(vpp.currentOutput)}</p>
                  <div className="flex items-center text-xs text-foreground-muted">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    实时功率输出
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-green-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg shadow-green-500/25">
                    <Power className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 在线电站 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-purple-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground-muted">在线电站</p>
                  <p className="text-3xl font-bold text-purple-400">
                    {vpp.aggregationData?.onlineStations || 0}/{vpp.stations?.length || 0}
                  </p>
                  <div className="flex items-center text-xs text-foreground-muted">
                    <Users className="w-3 h-3 mr-1" />
                    接入电站状态
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/25">
                    <Monitor className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 综合评级 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-orange-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-400">综合评级</p>
                  <p className="text-3xl font-bold text-orange-400">{vpp.overallRating.toFixed(1)}</p>
                  <div className="flex items-center text-xs text-slate-500">
                    <BarChart3 className="w-3 h-3 mr-1" />
                    系统评估分数
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-orange-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg shadow-orange-500/25">
                    <Shield className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 详细信息标签页 - 科技感设计 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid grid-cols-4 w-full max-w-2xl">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                概览
              </TabsTrigger>
              <TabsTrigger value="stations" className="flex items-center gap-2">
                <Factory className="w-4 h-4" />
                电站管理
              </TabsTrigger>
              <TabsTrigger value="monitoring" className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                实时监控
              </TabsTrigger>
              <TabsTrigger value="analytics" className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                数据分析
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-8">
            {/* 基本信息 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="border-slate-600 bg-slate-900/40 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-slate-200">
                    <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-lg">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    基本信息
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <p className="text-sm text-slate-400">运营商</p>
                      <p className="font-medium text-slate-200 text-lg">{vpp.operator}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-slate-400">联系人</p>
                      <p className="font-medium text-slate-200 text-lg">{vpp.contactPerson}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-slate-400">联系电话</p>
                      <p className="font-medium text-slate-200 text-lg font-mono">{vpp.contactPhone}</p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-slate-400">创建时间</p>
                      <p className="font-medium text-slate-200 text-lg">
                        {vpp.createdAt ? new Date(vpp.createdAt).toLocaleDateString('zh-CN') : '-'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-4 border-t border-slate-700">
                    <p className="text-sm text-slate-400">系统描述</p>
                    <p className="font-medium text-slate-200 leading-relaxed">
                      {vpp.description || '暂无系统描述信息'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-slate-600 bg-slate-900/40 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-slate-200">
                    <div className="p-2 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg">
                      <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    评级信息
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-6">
                    {/* 能力建设评分 */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-400">能力建设评分 (30%权重)</span>
                        <span className="font-bold text-cyan-400 text-lg">{vpp.capabilityScore.toFixed(1)}</span>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-1000 ease-out shadow-lg shadow-cyan-500/30"
                            style={{ width: `${vpp.capabilityScore}%` }}
                          ></div>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-full animate-pulse"></div>
                      </div>
                    </div>

                    {/* 响应执行评分 */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-400">响应执行评分 (70%权重)</span>
                        <span className="font-bold text-green-400 text-lg">{vpp.responseScore.toFixed(1)}</span>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-1000 ease-out shadow-lg shadow-green-500/30"
                            style={{ width: `${vpp.responseScore}%` }}
                          ></div>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-full animate-pulse"></div>
                      </div>
                    </div>

                    {/* 综合评级 */}
                    <div className="space-y-3 p-4 bg-slate-800/50 rounded-xl border border-slate-600">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-slate-400">综合评级</span>
                        <span className="font-bold text-orange-400 text-xl">{vpp.overallRating.toFixed(1)}</span>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-slate-700 rounded-full h-4 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full transition-all duration-1000 ease-out shadow-lg shadow-orange-500/30"
                            style={{ width: `${vpp.overallRating}%` }}
                          ></div>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 to-red-500/20 rounded-full animate-pulse"></div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-700 space-y-2">
                    <p className="text-sm text-slate-400">最后评级时间</p>
                    <p className="font-medium text-slate-200 text-lg">
                      {vpp.lastRatingDate ? new Date(vpp.lastRatingDate).toLocaleDateString('zh-CN') : '未进行评级'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="stations" className="space-y-8">
            <Card className="border-slate-600 bg-slate-900/40 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-3 text-slate-200">
                    <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg">
                      <Factory className="w-5 h-5 text-white" />
                    </div>
                    关联电站 ({vpp.stations?.length || 0})
                  </span>
                  <Button variant="electric">
                    <Users className="w-4 h-4 mr-2" />
                    添加电站
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {vpp.stations?.map((station) => (
                    <div
                      key={station.id}
                      className="group border border-slate-600 rounded-xl p-6 bg-slate-800/30 hover:bg-slate-800/50 transition-all duration-300 hover:border-cyan-500/50"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4">
                          {getStationTypeIcon(station.type)}
                          <div>
                            <h4 className="font-semibold text-slate-200 text-lg">{station.name}</h4>
                            <p className="text-sm text-slate-400 font-mono">{station.code}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-6">
                          {getStationStatusIcon(station.status)}
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-400">{formatPower(station.currentOutput)}</p>
                            <p className="text-xs text-slate-500">
                              {formatPower(station.installedCapacity)} 装机
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
                          <p className="text-xs text-slate-400 mb-1">运行效率</p>
                          <p className="font-bold text-cyan-400">{(station.efficiency * 100).toFixed(1)}%</p>
                        </div>
                        <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
                          <p className="text-xs text-slate-400 mb-1">调度权重</p>
                          <p className="font-bold text-purple-400">{station.weight}</p>
                        </div>
                        <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
                          <p className="text-xs text-slate-400 mb-1">优先级</p>
                          <p className="font-bold text-orange-400">{station.priority}</p>
                        </div>
                        <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
                          <p className="text-xs text-slate-400 mb-1">收益分成</p>
                          <p className="font-bold text-green-400">{station.revenueShare.toFixed(1)}%</p>
                        </div>
                      </div>

                      <div className="mt-4 flex justify-end space-x-2">
                        <Button variant="outline" size="sm">
                          <Settings className="w-4 h-4 mr-1" />
                          配置
                        </Button>
                        <Button variant="outline" size="sm">
                          <BarChart3 className="w-4 h-4 mr-1" />
                          详情
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="monitoring">
            <Card className="border-slate-600 bg-slate-900/40 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-slate-200">
                  <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg">
                    <Activity className="w-5 h-5 text-white" />
                  </div>
                  实时监控
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-16">
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-full blur-2xl"></div>
                    <div className="relative p-8 bg-slate-800/50 rounded-full inline-block">
                      <Activity className="w-16 h-16 text-blue-400 animate-pulse" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-200 mb-4">实时监控系统</h3>
                  <p className="text-slate-400 mb-8 max-w-md mx-auto">
                    实时数据图表、设备状态监控和告警系统正在开发中，将提供全面的虚拟电厂运行监控能力
                  </p>
                  <div className="flex justify-center space-x-4">
                    <Button variant="electric">
                      <Monitor className="w-4 h-4 mr-2" />
                      启动监控
                    </Button>
                    <Button variant="outline">
                      <Settings className="w-4 h-4 mr-2" />
                      监控配置
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <Card className="border-slate-600 bg-slate-900/40 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-slate-200">
                  <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-white" />
                  </div>
                  数据分析
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-16">
                  <div className="relative mb-8">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full blur-2xl"></div>
                    <div className="relative p-8 bg-slate-800/50 rounded-full inline-block">
                      <BarChart3 className="w-16 h-16 text-purple-400 animate-pulse" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-200 mb-4">智能数据分析</h3>
                  <p className="text-slate-400 mb-8 max-w-md mx-auto">
                    历史数据分析、趋势预测、收益分析和性能评估功能正在开发中，将提供深度的数据洞察
                  </p>
                  <div className="flex justify-center space-x-4">
                    <Button variant="electric">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      生成报告
                    </Button>
                    <Button variant="outline">
                      <Database className="w-4 h-4 mr-2" />
                      数据导出
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
};

export default VirtualPowerPlantDetailPage;
