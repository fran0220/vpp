'use client';

import React, { useState, useEffect } from 'react';
import Layout from '@/components/layout/Layout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Building2, Shield, Star, Zap, TrendingUp, Users, CheckCircle, AlertTriangle } from 'lucide-react';

import ThirdPartyRegistration from '@/components/vpp/ThirdPartyRegistration';
import ResourceCertification from '@/components/vpp/ResourceCertification';
import DynamicRating from '@/components/vpp/DynamicRating';

interface ComplianceDashboard {
  third_party_entities: {
    total: number;
    approved: number;
    approval_rate: number;
    by_type: { [key: string]: number };
  };
  resource_certifications: {
    total: number;
    approved: number;
    approval_rate: number;
    by_capability: { [key: string]: number };
  };
  dynamic_ratings: {
    current_period: string;
    total_rated: number;
    qualified: number;
    qualification_rate: number;
    by_level: { [key: string]: number };
  };
  auxiliary_services: {
    total_applications: number;
    successful: number;
    success_rate: number;
    by_service_type: { [key: string]: number };
  };
  compliance_summary: {
    rpd_compliance_rate: number;
    areas_needing_improvement: string[];
  };
}

const entityTypeLabels: { [key: string]: string } = {
  storage_operator: '储能运营商',
  load_aggregator: '负荷聚合商',
  distributed_energy: '分布式能源',
  demand_response: '需求响应',
  energy_service: '综合能源服务商'
};

const capabilityLabels: { [key: string]: string } = {
  observable: '可观',
  measurable: '可测',
  adjustable: '可调',
  controllable: '可控'
};

const ratingLabels: { [key: string]: string } = {
  'A+': 'A+级',
  'A': 'A级',
  'B+': 'B+级',
  'B': 'B级',
  'C': 'C级',
  'D': 'D级'
};

export default function VPPRPDCompliancePage() {
  const [dashboardData, setDashboardData] = useState<ComplianceDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/dashboard/rpd-compliance');
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      }
    } catch (_error) {
      console.error('获取仪表盘数据失败:', _error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrationSuccess = () => {
    fetchDashboardData();
  };

  const handleCertificationSuccess = () => {
    fetchDashboardData();
  };

  const handleRatingSuccess = () => {
    fetchDashboardData();
  };

  if (loading) {
    return (
      <div className="page-container flex-center">
        <div className="text-center">
          <div className="loading-spinner mx-auto"></div>
          <p className="mt-spacing-md text-foreground-muted">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <Layout>
        <div className="page-content">
      {/* 页面标题 */}
      {/* <div className="page-header">
        <div>
          <h1 className="page-title text-gradient-electric">虚拟电厂RPD合规管理</h1>
          <p className="page-subtitle">
            符合《浙江省虚拟电厂运营管理细则》的合规管理系统
          </p>
        </div>
        
        {dashboardData && (
          <div className="text-right">
            <div className="power-metric-value text-electric-blue">
              {dashboardData.compliance_summary.rpd_compliance_rate}%
            </div>
            <div className="text-body-small text-foreground-muted">RPD合规率</div>
          </div>
        )}
      </div> */}

      {/* RPD合规率显示 */}
      {dashboardData && (
        <div className="flex justify-end mb-spacing-lg">
          <div className="text-right">
            <div className="power-metric-value text-electric-blue">
              {dashboardData.compliance_summary.rpd_compliance_rate}%
            </div>
            <div className="text-body-small text-foreground-muted">RPD合规率</div>
          </div>
        </div>
      )}

      {/* 概览仪表盘 */}
      {dashboardData && (
        <div className="card-grid card-grid-4">
          {/* 第三方主体 */}
          <Card className="card-electric">
            <CardHeader className="flex-between pb-2">
              <CardTitle className="text-body-small font-medium text-foreground-muted">第三方主体</CardTitle>
              <Building2 className="h-4 w-4 text-foreground-muted" />
            </CardHeader>
            <CardContent>
              <div className="power-metric-value text-electric-blue">{dashboardData.third_party_entities.total}</div>
              <div className="flex-start gap-2 mt-2">
                <Progress value={dashboardData.third_party_entities.approval_rate} className="flex-1 h-2" />
                <span className="text-caption text-foreground-muted">
                  {dashboardData.third_party_entities.approval_rate}%
                </span>
              </div>
              <p className="text-caption text-foreground-muted mt-1">
                {dashboardData.third_party_entities.approved}个已审核通过
              </p>
            </CardContent>
          </Card>

          {/* 资源认证 */}
          <Card className="card-electric">
            <CardHeader className="flex-between pb-2">
              <CardTitle className="text-body-small font-medium text-foreground-muted">资源&quot;四可&quot;认证</CardTitle>
              <Shield className="h-4 w-4 text-foreground-muted" />
            </CardHeader>
            <CardContent>
              <div className="power-metric-value text-status-success">{dashboardData.resource_certifications.total}</div>
              <div className="flex-start gap-2 mt-2">
                <Progress value={dashboardData.resource_certifications.approval_rate} className="flex-1 h-2" />
                <span className="text-caption text-foreground-muted">
                  {dashboardData.resource_certifications.approval_rate}%
                </span>
              </div>
              <p className="text-caption text-foreground-muted mt-1">
                {dashboardData.resource_certifications.approved}个认证通过
              </p>
            </CardContent>
          </Card>

          {/* 动态评级 */}
          <Card className="card-electric">
            <CardHeader className="flex-between pb-2">
              <CardTitle className="text-body-small font-medium text-foreground-muted">动态评级</CardTitle>
              <Star className="h-4 w-4 text-foreground-muted" />
            </CardHeader>
            <CardContent>
              <div className="power-metric-value text-electric-orange">{dashboardData.dynamic_ratings.total_rated}</div>
              <div className="flex-start gap-2 mt-2">
                <Progress value={dashboardData.dynamic_ratings.qualification_rate} className="flex-1 h-2" />
                <span className="text-caption text-foreground-muted">
                  {dashboardData.dynamic_ratings.qualification_rate}%
                </span>
              </div>
              <p className="text-caption text-foreground-muted mt-1">
                {dashboardData.dynamic_ratings.qualified}个B级以上
              </p>
            </CardContent>
          </Card>

          {/* 辅助服务 */}
          <Card className="card-electric">
            <CardHeader className="flex-between pb-2">
              <CardTitle className="text-body-small font-medium text-foreground-muted">辅助服务</CardTitle>
              <Zap className="h-4 w-4 text-foreground-muted" />
            </CardHeader>
            <CardContent>
              <div className="power-metric-value text-electric-purple">{dashboardData.auxiliary_services.total_applications}</div>
              <div className="flex-start gap-2 mt-2">
                <Progress value={dashboardData.auxiliary_services.success_rate} className="flex-1 h-2" />
                <span className="text-caption text-foreground-muted">
                  {dashboardData.auxiliary_services.success_rate}%
                </span>
              </div>
              <p className="text-caption text-foreground-muted mt-1">
                {dashboardData.auxiliary_services.successful}个申报成功
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 详细统计 */}
      {dashboardData && (
        <div className="card-grid card-grid-2">
          {/* 主体类型分布 */}
          <Card className="card-electric">
            <CardHeader>
              <CardTitle className="flex-start">
                <Users className="h-5 w-5" />
                第三方主体类型分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="page-section">
                {Object.entries(dashboardData.third_party_entities.by_type).map(([type, count]) => (
                  <div key={type} className="flex-between">
                    <span className="text-body-small text-foreground">{entityTypeLabels[type] || type}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 认证能力分布 */}
          <Card className="card-electric">
            <CardHeader>
              <CardTitle className="flex-start">
                <Shield className="h-5 w-5" />
&quot;四可&quot;认证分布
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="page-section">
                {Object.entries(dashboardData.resource_certifications.by_capability).map(([capability, count]) => (
                  <div key={capability} className="flex-between">
                    <span className="text-body-small text-foreground">{capabilityLabels[capability] || capability}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 评级等级分布 */}
          <Card className="card-electric">
            <CardHeader>
              <CardTitle className="flex-start">
                <Star className="h-5 w-5" />
                动态评级分布 ({dashboardData.dynamic_ratings.current_period})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="page-section">
                {Object.entries(dashboardData.dynamic_ratings.by_level).map(([level, count]) => (
                  <div key={level} className="flex-between">
                    <span className="text-body-small text-foreground">{ratingLabels[level] || level}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 合规改进建议 */}
          <Card className="card-electric">
            <CardHeader>
              <CardTitle className="flex-start">
                <TrendingUp className="h-5 w-5" />
                合规改进建议
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dashboardData.compliance_summary.areas_needing_improvement.length > 0 ? (
                <div className="page-section">
                  {dashboardData.compliance_summary.areas_needing_improvement.map((area, _index) => (
                    <div key={_index} className="flex-start">
                      <AlertTriangle className="h-4 w-4 text-status-warning" />
                      <span className="text-body-small text-foreground">{area}需要改进</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-start text-status-success">
                  <CheckCircle className="h-4 w-4" />
                  <span className="text-body-small">所有合规指标表现良好</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 功能标签页 */}
      <Tabs defaultValue="registration" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="registration" className="flex-start">
            <Building2 className="h-4 w-4" />
            主体注册
          </TabsTrigger>
          <TabsTrigger value="certification" className="flex-start">
            <Shield className="h-4 w-4" />
            资源认证
          </TabsTrigger>
          <TabsTrigger value="rating" className="flex-start">
            <Star className="h-4 w-4" />
            动态评级
          </TabsTrigger>
          <TabsTrigger value="auxiliary" className="flex-start">
            <Zap className="h-4 w-4" />
            辅助服务
          </TabsTrigger>
        </TabsList>

        <TabsContent value="registration" className="mt-6">
          <ThirdPartyRegistration onRegistrationSuccess={handleRegistrationSuccess} />
        </TabsContent>

        <TabsContent value="certification" className="mt-6">
          <ResourceCertification onCertificationSuccess={handleCertificationSuccess} />
        </TabsContent>

        <TabsContent value="rating" className="mt-6">
          <DynamicRating onRatingSuccess={handleRatingSuccess} />
        </TabsContent>

        <TabsContent value="auxiliary" className="mt-spacing-lg">
          <Card className="card-electric">
            <CardHeader>
              <CardTitle className="flex-start">
                <Zap className="h-5 w-5" />
                辅助服务申报
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-spacing-3xl">
                <Zap className="h-12 w-12 text-foreground-muted mx-auto mb-spacing-md" />
                <h3 className="text-heading-3 text-foreground mb-spacing-sm">辅助服务申报</h3>
                <p className="text-body text-foreground-secondary mb-spacing-md">
                  支持旋转备用、填谷调峰、调频服务等辅助服务申报
                </p>
                <p className="text-body-small text-foreground-muted">
                  功能开发中，敬请期待...
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
