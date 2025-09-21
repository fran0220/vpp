'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Building2, FileText, Phone, Mail, MapPin, DollarSign } from 'lucide-react';

interface ThirdPartyRegistrationProps {
  onRegistrationSuccess?: (data: { registrationId: number; name: string; status: string }) => void;
}

interface RegistrationForm {
  name: string;
  entity_type: string;
  legal_name: string;
  unified_credit_code: string;
  business_license: string;
  legal_representative: string;
  contact_person: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  business_scope: string;
  registered_capital: number;
}

const entityTypes = [
  { value: 'storage_operator', label: '储能运营商' },
  { value: 'load_aggregator', label: '负荷聚合商' },
  { value: 'distributed_energy', label: '分布式能源' },
  { value: 'demand_response', label: '需求响应' },
  { value: 'energy_service', label: '综合能源服务商' }
];

export default function ThirdPartyRegistration({ onRegistrationSuccess }: ThirdPartyRegistrationProps) {
  const [form, setForm] = useState<RegistrationForm>({
    name: '',
    entity_type: '',
    legal_name: '',
    unified_credit_code: '',
    business_license: '',
    legal_representative: '',
    contact_person: '',
    contact_phone: '',
    contact_email: '',
    address: '',
    business_scope: '',
    registered_capital: 0
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleInputChange = (field: keyof RegistrationForm, value: string | number) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = (): boolean => {
    const required = ['name', 'entity_type', 'legal_name', 'unified_credit_code', 'business_license', 
                     'legal_representative', 'contact_person', 'contact_phone', 'contact_email'];
    
    for (const field of required) {
      if (!form[field as keyof RegistrationForm]) {
        setMessage({ type: 'error', text: `请填写${getFieldLabel(field)}` });
        return false;
      }
    }

    // 验证统一社会信用代码格式
    if (!/^[0-9A-HJ-NPQRTUWXY]{2}\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/.test(form.unified_credit_code)) {
      setMessage({ type: 'error', text: '统一社会信用代码格式不正确' });
      return false;
    }

    // 验证邮箱格式
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email)) {
      setMessage({ type: 'error', text: '邮箱格式不正确' });
      return false;
    }

    return true;
  };

  const getFieldLabel = (field: string): string => {
    const labels: { [key: string]: string } = {
      name: '主体名称',
      entity_type: '主体类型',
      legal_name: '法定名称',
      unified_credit_code: '统一社会信用代码',
      business_license: '营业执照号',
      legal_representative: '法定代表人',
      contact_person: '联系人',
      contact_phone: '联系电话',
      contact_email: '联系邮箱'
    };
    return labels[field] || field;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/third-party/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ 
          type: 'success', 
          text: `注册成功！主体编码：${data.entity_code}，等待审核中...` 
        });
        
        // 重置表单
        setForm({
          name: '',
          entity_type: '',
          legal_name: '',
          unified_credit_code: '',
          business_license: '',
          legal_representative: '',
          contact_person: '',
          contact_phone: '',
          contact_email: '',
          address: '',
          business_scope: '',
          registered_capital: 0
        });

        if (onRegistrationSuccess) {
          onRegistrationSuccess(data);
        }
      } else {
        setMessage({ type: 'error', text: data.detail || '注册失败' });
      }
    } catch (_error) {
      setMessage({ type: 'error', text: '网络错误，请重试' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="card-electric w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-electric-blue">
          <Building2 className="h-5 w-5" />
          第三方主体注册
        </CardTitle>
        <p className="text-sm text-electric-gray">
          符合《浙江省虚拟电厂运营管理细则》的第三方主体注册流程
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 基本信息 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">主体名称 *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="请输入主体名称"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="entity_type">主体类型 *</Label>
              <Select value={form.entity_type} onValueChange={(value) => handleInputChange('entity_type', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择主体类型" />
                </SelectTrigger>
                <SelectContent>
                  {entityTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="legal_name">法定名称 *</Label>
              <Input
                id="legal_name"
                value={form.legal_name}
                onChange={(e) => handleInputChange('legal_name', e.target.value)}
                placeholder="请输入法定名称"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unified_credit_code">统一社会信用代码 *</Label>
              <Input
                id="unified_credit_code"
                value={form.unified_credit_code}
                onChange={(e) => handleInputChange('unified_credit_code', e.target.value)}
                placeholder="18位统一社会信用代码"
                maxLength={18}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_license">营业执照号 *</Label>
              <Input
                id="business_license"
                value={form.business_license}
                onChange={(e) => handleInputChange('business_license', e.target.value)}
                placeholder="请输入营业执照号"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="legal_representative">法定代表人 *</Label>
              <Input
                id="legal_representative"
                value={form.legal_representative}
                onChange={(e) => handleInputChange('legal_representative', e.target.value)}
                placeholder="请输入法定代表人姓名"
              />
            </div>
          </div>

          {/* 联系信息 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contact_person" className="flex items-center gap-1">
                <Phone className="h-4 w-4" />
                联系人 *
              </Label>
              <Input
                id="contact_person"
                value={form.contact_person}
                onChange={(e) => handleInputChange('contact_person', e.target.value)}
                placeholder="请输入联系人姓名"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_phone">联系电话 *</Label>
              <Input
                id="contact_phone"
                value={form.contact_phone}
                onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                placeholder="请输入联系电话"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_email" className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                联系邮箱 *
              </Label>
              <Input
                id="contact_email"
                type="email"
                value={form.contact_email}
                onChange={(e) => handleInputChange('contact_email', e.target.value)}
                placeholder="请输入联系邮箱"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="registered_capital" className="flex items-center gap-1">
                <DollarSign className="h-4 w-4" />
                注册资本 (万元)
              </Label>
              <Input
                id="registered_capital"
                type="number"
                value={form.registered_capital}
                onChange={(e) => handleInputChange('registered_capital', parseFloat(e.target.value) || 0)}
                placeholder="请输入注册资本"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          {/* 地址和经营范围 */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                地址
              </Label>
              <Input
                id="address"
                value={form.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                placeholder="请输入详细地址"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_scope" className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                经营范围
              </Label>
              <Textarea
                id="business_scope"
                value={form.business_scope}
                onChange={(e) => handleInputChange('business_scope', e.target.value)}
                placeholder="请输入经营范围"
                rows={3}
              />
            </div>
          </div>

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
              {loading ? '提交中...' : '提交注册'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
