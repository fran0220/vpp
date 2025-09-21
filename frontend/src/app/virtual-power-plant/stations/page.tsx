'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Factory,
  Zap,
  Activity,
  Wifi,
  WifiOff,
  MapPin,
  Settings,
  TrendingUp,
  Gauge,
  // BarChart3, // Unused import
  Database,
  Layers,
  Cpu,
  // Power, // Unused import
  Monitor,
  Shield
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn, formatPower } from '@/lib/utils';
// getStatusBadgeVariant unused import

interface PowerStation {
  id: number;
  name: string;
  code: string;
  type: string;
  location: string;
  owner: string;
  operator: string;
  installedCapacity: number;
  currentOutput: number;
  status: string;
  efficiency: number;
  availability: number;
  isControllable: boolean;
  isObservable: boolean;
  isMeasurable: boolean;
  isAdjustable: boolean;
  variableCost: number;
  isInVPP: boolean;
  vppId: number | null;
  createdAt: string;
}

const PowerStationsPage = () => {
  const [stations, setStations] = useState<PowerStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const { toast } = useToast();

  const fetchPowerStations = useCallback(async () => {
    try {
      setLoading(true);
      const { apiFetch } = await import('@/utils/api-helper');
      const response = await apiFetch('/api/vpp/power-stations');

      if (!response.ok) {
        throw new Error('获取电站列表失败');
      }

      const data = await response.json();
      setStations(data.data || []);
    } catch (_error) {
      console.error('获取电站列表失败:', _error);
      toast({
        title: "错误",
        description: "获取电站列表失败",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPowerStations();
  }, [fetchPowerStations]);

  const getStationTypeConfig = (type: string) => {
    const typeConfig = {
      thermal: { label: '火电', icon: Factory, color: 'text-status-error', bgColor: 'bg-status-error/20', borderColor: 'border-status-error/30' },
      hydro: { label: '水电', icon: Activity, color: 'text-electric-blue', bgColor: 'bg-electric-blue/20', borderColor: 'border-electric-blue/30' },
      wind: { label: '风电', icon: Wifi, color: 'text-status-success', bgColor: 'bg-status-success/20', borderColor: 'border-status-success/30' },
      solar: { label: '光伏', icon: Zap, color: 'text-electric-orange', bgColor: 'bg-electric-orange/20', borderColor: 'border-electric-orange/30' },
      nuclear: { label: '核电', icon: Gauge, color: 'text-electric-purple', bgColor: 'bg-electric-purple/20', borderColor: 'border-electric-purple/30' },
      storage: { label: '储能', icon: Database, color: 'text-electric-cyan', bgColor: 'bg-electric-cyan/20', borderColor: 'border-electric-cyan/30' },
      biomass: { label: '生物质', icon: Layers, color: 'text-status-warning', bgColor: 'bg-status-warning/20', borderColor: 'border-status-warning/30' },
      load: { label: '负荷', icon: Cpu, color: 'text-electric-cyan', bgColor: 'bg-electric-cyan/20', borderColor: 'border-electric-cyan/30' }
    };

    return typeConfig[type as keyof typeof typeConfig] || typeConfig.thermal;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      online: { label: '在线', variant: 'success' as const, icon: Wifi, glow: 'shadow-green-500/30' },
      offline: { label: '离线', variant: 'secondary' as const, icon: WifiOff, glow: 'shadow-slate-500/20' },
      maintenance: { label: '维护', variant: 'warning' as const, icon: Settings, glow: 'shadow-yellow-500/30' },
      standby: { label: '待机', variant: 'outline' as const, icon: Activity, glow: 'shadow-blue-500/20' },
      fault: { label: '故障', variant: 'destructive' as const, icon: Trash2, glow: 'shadow-red-500/30' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.offline;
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

  const getCapabilitiesBadges = (station: PowerStation) => {
    const capabilities = [
      { key: 'isObservable', label: '可观', enabled: station.isObservable, color: 'text-electric-cyan' },
      { key: 'isMeasurable', label: '可测', enabled: station.isMeasurable, color: 'text-status-success' },
      { key: 'isAdjustable', label: '可调', enabled: station.isAdjustable, color: 'text-electric-orange' },
      { key: 'isControllable', label: '可控', enabled: station.isControllable, color: 'text-electric-purple' }
    ];

    return capabilities.map(cap => (
      <Badge
        key={cap.key}
        variant={cap.enabled ? "electric" : "outline"}
        className={cn(
          "text-xs transition-all duration-300",
          cap.enabled ? "shadow-lg" : "border-slate-600 text-slate-500"
        )}
      >
        {cap.label}
      </Badge>
    ));
  };

  const filteredStations = stations.filter(station => {
    const matchesSearch = station.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         station.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         station.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'all' || station.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || station.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const totalCapacity = stations.reduce((sum, station) => sum + station.installedCapacity, 0);
  // const _totalOutput = stations.reduce((sum, station) => sum + station.currentOutput, 0); // Unused variable
  const onlineStations = stations.filter(station => station.status === 'online').length;
  const stationsInVPP = stations.filter(station => station.isInVPP).length;

  if (loading) {
    return (
      <div className="page-container flex-center">
        <div className="text-center">
          <div className="relative mb-spacing-lg">
            <div className="loading-spinner mx-auto scale-150"></div>
            <div className="absolute inset-0 rounded-full bg-electric-cyan/20 animate-pulse"></div>
          </div>
          <p className="text-foreground font-medium text-heading-4">正在加载电站数据...</p>
          <div className="loading-dots mt-spacing-md">
            <div className="loading-dot"></div>
            <div className="loading-dot" style={{ animationDelay: '0.1s' }}></div>
            <div className="loading-dot" style={{ animationDelay: '0.2s' }}></div>
          </div>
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
              title="电站管理"
              subtitle="智能管理和监控所有电站的运行状态，实现电力资源统一调度"
              icon={Factory}
              actions={
                <Button variant="electric">
                  <Plus className="w-4 h-4 mr-2" />
                  新建电站
                </Button>
              }
            />
          </div>

          <div className="page-section">

          {/* 统计卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* 电站总数 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-cyan-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-400">电站总数</p>
                  <p className="text-3xl font-bold text-cyan-400">{stations.length}</p>
                  <div className="flex items-center text-xs text-slate-500">
                    <Factory className="w-3 h-3 mr-1" />
                    系统总览
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl shadow-lg shadow-cyan-500/25">
                    <Factory className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 在线电站 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-green-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-400">在线电站</p>
                  <p className="text-3xl font-bold text-green-400">{onlineStations}</p>
                  <div className="flex items-center text-xs text-slate-500">
                    <Wifi className="w-3 h-3 mr-1" />
                    在线状态
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-green-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg shadow-green-500/25">
                    <Monitor className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 总装机容量 */}
          <Card className="group hover:scale-105 transition-all duration-300 hover:shadow-purple-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-400">总装机容量</p>
                  <p className="text-3xl font-bold text-purple-400">{formatPower(totalCapacity)}</p>
                  <div className="flex items-center text-xs text-slate-500">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    装机规模
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/25">
                    <Gauge className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 已加入VPP */}
          <Card className="hover:scale-105 transition-all duration-300 hover:shadow-orange-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground-muted">已加入VPP</p>
                  <p className="text-3xl font-bold text-electric-orange">{stationsInVPP}</p>
                  <div className="flex items-center text-xs text-foreground-muted">
                    <Zap className="w-3 h-3 mr-1" />
                    聚合资源
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute inset-0 bg-orange-500/20 rounded-full blur-lg hover:blur-xl transition-all duration-300"></div>
                  <div className="relative p-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg shadow-orange-500/25">
                    <Shield className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 搜索和筛选 - 科技感控制面板 */}
        <Card className="border-border bg-background-tertiary backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-foreground-muted w-5 h-5 transition-colors duration-300" />
                  <Input
                    placeholder="搜索电站名称、编码或位置..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 h-12 text-lg bg-background-tertiary border-border focus-ring"
                  />
                  <div className="absolute inset-0 rounded-md bg-gradient-to-r from-cyan-500/10 to-blue-500/10 opacity-0 focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                </div>
              </div>
              <div className="flex gap-3 flex-wrap">
                <div className="relative">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="appearance-none bg-background-tertiary border border-border text-foreground px-4 py-3 pr-10 rounded-md focus-ring transition-all duration-300 hover:border-electric-blue/40"
                  >
                    <option value="all">所有类型</option>
                    <option value="thermal">火电</option>
                    <option value="hydro">水电</option>
                    <option value="wind">风电</option>
                    <option value="solar">光伏</option>
                    <option value="nuclear">核电</option>
                    <option value="storage">储能</option>
                    <option value="biomass">生物质</option>
                    <option value="load">负荷</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                    <Factory className="w-4 h-4 text-foreground-muted" />
                  </div>
                </div>
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="appearance-none bg-background-tertiary border border-border text-foreground px-4 py-3 pr-10 rounded-md focus-ring transition-all duration-300 hover:border-electric-blue/40"
                  >
                    <option value="all">所有状态</option>
                    <option value="online">在线</option>
                    <option value="offline">离线</option>
                    <option value="maintenance">维护</option>
                    <option value="standby">待机</option>
                    <option value="fault">故障</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                    <Monitor className="w-4 h-4 text-foreground-muted" />
                  </div>
                </div>
                <Button variant="outline" size="lg" className="px-6">
                  <Filter className="w-4 h-4 mr-2" />
                  高级筛选
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 电站列表 - 科技感卡片网格 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredStations.map((station) => {
            const typeConfig = getStationTypeConfig(station.type);
            const Icon = typeConfig.icon;

            return (
              <Card
                key={station.id}
                className="hover:scale-105 transition-all duration-500 hover:shadow-2xl hover:shadow-cyan-500/20 border-slate-600 bg-slate-900/40 backdrop-blur-sm overflow-hidden relative"
              >
                {/* 卡片背景光效 */}
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-blue-500/5 opacity-0 hover:opacity-100 transition-opacity duration-500"></div>

                <CardHeader className="pb-4 relative z-10">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-4">
                      <div className={cn("p-3 rounded-xl border", typeConfig.bgColor, typeConfig.borderColor)}>
                        <Icon className={cn("w-6 h-6", typeConfig.color)} />
                      </div>
                      <div>
                        <CardTitle className="text-xl font-bold text-slate-100 hover:text-cyan-400 transition-colors duration-300">
                          {station.name}
                        </CardTitle>
                        <p className="text-sm text-slate-400 font-mono">{station.code}</p>
                        <Badge variant="outline" className="mt-1 text-xs border-slate-600 text-slate-400">
                          {typeConfig.label}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {getStatusBadge(station.status)}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 relative z-10">
                  <div className="space-y-4">
                    {/* 位置和运营商信息 */}
                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-slate-300 bg-slate-800/30 rounded-lg p-3">
                        <MapPin className="w-4 h-4 mr-2 text-cyan-400" />
                        <span className="font-medium">{station.location}</span>
                      </div>

                      <div className="flex items-center text-sm text-slate-300 bg-slate-800/30 rounded-lg p-3">
                        <Factory className="w-4 h-4 mr-2 text-green-400" />
                        <span className="font-medium">{station.operator}</span>
                      </div>
                    </div>

                    {/* 功率数据网格 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-background-tertiary rounded-lg p-3 border border-border">
                        <p className="text-xs text-foreground-muted mb-1">装机容量</p>
                        <p className="font-bold text-lg text-electric-purple">{formatPower(station.installedCapacity)}</p>
                      </div>
                      <div className="bg-background-tertiary rounded-lg p-3 border border-border">
                        <p className="text-xs text-foreground-muted mb-1">当前出力</p>
                        <p className="font-bold text-lg text-electric-orange">{formatPower(station.currentOutput)}</p>
                      </div>
                    </div>

                    {/* 运行效率 - 科技感进度条 */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-foreground-muted">运行效率</p>
                        <span className="font-bold text-electric-cyan">{(station.efficiency * 100).toFixed(1)}%</span>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-background-tertiary rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-1000 ease-out shadow-lg shadow-cyan-500/30"
                            style={{ width: `${station.efficiency * 100}%` }}
                          ></div>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 rounded-full animate-pulse"></div>
                      </div>
                    </div>

                    {/* 四可能力徽章 */}
                    <div className="space-y-2">
                      <p className="text-sm text-foreground-muted">资源&quot;四可&quot;能力</p>
                      <div className="flex flex-wrap gap-2">
                        {getCapabilitiesBadges(station)}
                      </div>
                    </div>

                    {/* VPP状态 */}
                    {station.isInVPP && (
                      <div className="bg-electric-cyan/10 border border-electric-cyan/30 rounded-lg p-3">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-electric-cyan" />
                          <span className="text-sm font-medium text-electric-cyan">已加入虚拟电厂</span>
                        </div>
                      </div>
                    )}

                    {/* 操作按钮 */}
                    <div className="flex gap-2 pt-3">
                      <Button variant="electric" size="sm" className="flex-1">
                        <Eye className="w-4 h-4 mr-1" />
                        查看详情
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        <Edit className="w-4 h-4 mr-1" />
                        编辑
                      </Button>
                      <Button variant="outline" size="sm" className="text-status-error hover:text-status-error/80 border-status-error/30 hover:border-status-error">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 空状态 - 科技感设计 */}
        {filteredStations.length === 0 && (
          <Card className="border-slate-600 bg-slate-900/30 backdrop-blur-sm">
            <CardContent className="p-16 text-center">
              <div className="relative mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-full blur-2xl"></div>
                <div className="relative p-6 bg-slate-800/50 rounded-full inline-block">
                  <Factory className="w-16 h-16 text-green-400" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-200 mb-3">
                {searchTerm || typeFilter !== 'all' || statusFilter !== 'all'
                  ? '未找到匹配的电站'
                  : '暂无电站数据'
                }
              </h3>
              <p className="text-slate-400 mb-8 max-w-md mx-auto">
                {searchTerm || typeFilter !== 'all' || statusFilter !== 'all'
                  ? '请尝试调整搜索条件或筛选器，或者创建新的电站'
                  : '开始创建您的第一个电站，构建智能电力管理网络'
                }
              </p>
              <Button variant="electric" size="lg" className="px-8 py-3">
                <Plus className="w-5 h-5 mr-2" />
                创建电站
              </Button>
            </CardContent>
          </Card>
        )}
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
};

export default PowerStationsPage;
