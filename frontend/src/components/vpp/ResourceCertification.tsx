'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Eye, Activity, Settings, Shield, CheckCircle, Clock, XCircle } from 'lucide-react';

interface ResourceCertificationProps {
  onCertificationSuccess?: (data: { certificationId: number; status: string; capabilities: string[] }) => void;
}

interface CertificationForm {
  third_party_id: number;
  station_id: number;
  capability_type: string;
  technical_parameters: string;
  test_results: string;
  monitoring_data: string;
}

interface ThirdPartyEntity {
  id: number;
  name: string;
  code: string;
  entity_type: string;
}

interface PowerStation {
  id: number;
  name: string;
  station_type: string;
  capacity: number;
}

interface Certification {
  id: number;
  capability_type: string;
  certification_status: string;
  certification_date: string | null;
  expiry_date: string | null;
  station_id: number;
}

const capabilityTypes = [
  { 
    value: 'observable', 
    label: '可观 (Observable)', 
    icon: Eye,
    description: '资源监测能力认证，确保能够实时观测资源状态'
  },
  { 
    value: 'measurable', 
    label: '可测 (Measurable)', 
    icon: Activity,
    description: '资源计量能力认证，确保能够准确计量资源输出'
  },
  { 
    value: 'adjustable', 
    label: '可调 (Adjustable)', 
    icon: Settings,
    description: '资源调节能力认证，确保能够按需调节资源输出'
  },
  { 
    value: 'controllable', 
    label: '可控 (Controllable)', 
    icon: Shield,
    description: '资源控制能力认证，确保能够远程控制资源运行'
  }
];

const statusConfig = {
  pending: { label: '待认证', color: 'bg-electric-yellow/20 text-electric-yellow border-electric-yellow/30', icon: Clock },
  in_progress: { label: '认证中', color: 'bg-electric-blue/20 text-electric-blue border-electric-blue/30', icon: Activity },
  approved: { label: '已通过', color: 'bg-electric-green/20 text-electric-green border-electric-green/30', icon: CheckCircle },
  rejected: { label: '已拒绝', color: 'bg-electric-red/20 text-electric-red border-electric-red/30', icon: XCircle },
  expired: { label: '已过期', color: 'bg-electric-gray/20 text-electric-gray border-electric-gray/30', icon: Clock }
};

export default function ResourceCertification({ onCertificationSuccess }: ResourceCertificationProps) {
  const [form, setForm] = useState<CertificationForm>({
    third_party_id: 0,
    station_id: 0,
    capability_type: '',
    technical_parameters: '',
    test_results: '',
    monitoring_data: ''
  });

  const [entities, setEntities] = useState<ThirdPartyEntity[]>([]);
  const [stations, setStations] = useState<PowerStation[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchEntities();
    fetchStations();
  }, []);

  useEffect(() => {
    if (form.third_party_id) {
      fetchCertifications(form.third_party_id);
    }
  }, [form.third_party_id]);

  const fetchEntities = async () => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/third-party/list?status=approved');
      if (response.ok) {
        const data = await response.json();
        setEntities(data.entities || []);
      }
    } catch (_error) {
      console.error('获取第三方主体列表失败:', _error);
    }
  };

  const fetchStations = async () => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp/stations');
      if (response.ok) {
        const data = await response.json();
        setStations(data.data || []);
      }
    } catch (_error) {
      console.error('获取电站列表失败:', _error);
    }
  };

  const fetchCertifications = async (entityId: number) => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch(`/api/vpp-rpd/resource/certifications/${entityId}`);
      if (response.ok) {
        const data = await response.json();
        setCertifications(data.certifications || []);
      }
    } catch (_error) {
      console.error('获取认证记录失败:', _error);
    }
  };

  const handleInputChange = (field: keyof CertificationForm, value: string | number) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = (): boolean => {
    if (!form.third_party_id) {
      setMessage({ type: 'error', text: '请选择第三方主体' });
      return false;
    }
    if (!form.station_id) {
      setMessage({ type: 'error', text: '请选择电站' });
      return false;
    }
    if (!form.capability_type) {
      setMessage({ type: 'error', text: '请选择认证能力类型' });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const requestData = {
        ...form,
        technical_parameters: form.technical_parameters ? JSON.parse(form.technical_parameters) : {},
        test_results: form.test_results ? JSON.parse(form.test_results) : {},
        monitoring_data: form.monitoring_data ? JSON.parse(form.monitoring_data) : {}
      };

      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/resource/certify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ 
          type: 'success', 
          text: `认证申请提交成功！认证ID：${data.certification_id}，预计审核时间：${data.estimated_review_time}` 
        });
        
        // 重置表单
        setForm({
          third_party_id: form.third_party_id,
          station_id: 0,
          capability_type: '',
          technical_parameters: '',
          test_results: '',
          monitoring_data: ''
        });

        // 刷新认证列表
        fetchCertifications(form.third_party_id);

        if (onCertificationSuccess) {
          onCertificationSuccess(data);
        }
      } else {
        setMessage({ type: 'error', text: data.detail || '认证申请失败' });
      }
    } catch (_error) {
      setMessage({ type: 'error', text: '网络错误，请重试' });
    } finally {
      setLoading(false);
    }
  };

  const selectedEntity = entities.find(e => e.id === form.third_party_id);
  const selectedCapability = capabilityTypes.find(c => c.value === form.capability_type);

  return (
    <div className="space-y-6">
      {/* 认证申请表单 */}
      <Card className="card-electric">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-electric-blue">
            <Shield className="h-5 w-5" />
            资源&ldquo;四可&rdquo;认证申请
          </CardTitle>
          <p className="text-sm text-electric-gray">
            对虚拟电厂资源进行可观、可测、可调、可控能力认证
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 基本选择 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="third_party_id">第三方主体 *</Label>
                <Select 
                  value={form.third_party_id.toString()} 
                  onValueChange={(value) => handleInputChange('third_party_id', parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择第三方主体" />
                  </SelectTrigger>
                  <SelectContent>
                    {entities.map((entity) => (
                      <SelectItem key={entity.id} value={entity.id.toString()}>
                        {entity.name} ({entity.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="station_id">电站 *</Label>
                <Select 
                  value={form.station_id.toString()} 
                  onValueChange={(value) => handleInputChange('station_id', parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择电站" />
                  </SelectTrigger>
                  <SelectContent>
                    {stations.map((station) => (
                      <SelectItem key={station.id} value={station.id.toString()}>
                        {station.name} ({station.capacity}MW)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 能力类型选择 */}
            <div className="space-y-2">
              <Label>认证能力类型 *</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {capabilityTypes.map((capability) => {
                  const Icon = capability.icon;
                  const isSelected = form.capability_type === capability.value;
                  
                  return (
                    <div
                      key={capability.value}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors interactive-hover ${
                        isSelected
                          ? 'border-electric-cyan bg-electric-cyan/10'
                          : 'border-electric-blue/30 hover:border-electric-blue'
                      }`}
                      onClick={() => handleInputChange('capability_type', capability.value)}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className={`h-5 w-5 mt-0.5 ${isSelected ? 'text-electric-cyan' : 'text-electric-gray'}`} />
                        <div>
                          <div className={`font-medium ${isSelected ? 'text-electric-blue' : 'text-electric-blue'}`}>
                            {capability.label}
                          </div>
                          <div className="text-sm text-electric-gray mt-1">
                            {capability.description}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 技术参数 */}
            {selectedCapability && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="technical_parameters">技术参数 (JSON格式)</Label>
                  <Textarea
                    id="technical_parameters"
                    value={form.technical_parameters}
                    onChange={(e) => handleInputChange('technical_parameters', e.target.value)}
                    placeholder='{"capacity": 100, "response_time": 5, "accuracy": 0.95}'
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="test_results">测试结果 (JSON格式)</Label>
                  <Textarea
                    id="test_results"
                    value={form.test_results}
                    onChange={(e) => handleInputChange('test_results', e.target.value)}
                    placeholder='{"test_date": "2024-01-01", "result": "passed", "score": 95}'
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="monitoring_data">监测数据 (JSON格式)</Label>
                  <Textarea
                    id="monitoring_data"
                    value={form.monitoring_data}
                    onChange={(e) => handleInputChange('monitoring_data', e.target.value)}
                    placeholder='{"monitoring_period": "30days", "availability": 0.99, "reliability": 0.98}'
                    rows={3}
                  />
                </div>
              </div>
            )}

            {/* 消息提示 */}
            {message && (
              <Alert className={message.type === 'error' ? 'border-electric-red bg-electric-red/10' : 'border-electric-green bg-electric-green/10'}>
                <AlertDescription className={message.type === 'error' ? 'text-electric-red' : 'text-electric-green'}>
                  {message.text}
                </AlertDescription>
              </Alert>
            )}

            {/* 提交按钮 */}
            <div className="flex justify-end">
              <Button type="submit" disabled={loading} className="btn-electric btn-electric-blue min-w-32">
                {loading ? '提交中...' : '提交认证申请'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 认证记录列表 */}
      {selectedEntity && certifications.length > 0 && (
        <Card className="card-electric">
          <CardHeader>
            <CardTitle className="text-electric-blue">
              {selectedEntity.name} - 认证记录
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {certifications.map((cert) => {
                const capability = capabilityTypes.find(c => c.value === cert.capability_type);
                const status = statusConfig[cert.certification_status as keyof typeof statusConfig];
                const StatusIcon = status?.icon || Clock;

                return (
                  <div key={cert.id} className="flex items-center justify-between p-4 border border-electric-blue/30 rounded-lg interactive-hover">
                    <div className="flex items-center gap-3">
                      {capability && <capability.icon className="h-5 w-5 text-electric-gray" />}
                      <div>
                        <div className="font-medium text-electric-blue">
                          {capability?.label || cert.capability_type}
                        </div>
                        <div className="text-sm text-electric-gray">
                          电站ID: {cert.station_id}
                          {cert.certification_date && (
                            <span className="ml-2">
                              认证日期: {new Date(cert.certification_date).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Badge className={status?.color}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {status?.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
