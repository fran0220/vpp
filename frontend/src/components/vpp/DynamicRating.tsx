'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Star, TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle } from 'lucide-react';

interface DynamicRatingProps {
  onRatingSuccess?: (data: { ratingId: number; score: number; level: string }) => void;
}

interface RatingForm {
  vpp_id: number;
  third_party_id: number;
  rating_period: string;
  capability_score: number;
  response_score: number;
  infrastructure_score: number;
  technology_score: number;
  management_score: number;
  response_accuracy: number;
  response_speed: number;
  execution_reliability: number;
  improvement_plan: string;
}

interface VPP {
  id: number;
  name: string;
  total_capacity: number;
}

interface RatingHistory {
  id: number;
  rating_period: string;
  rating_level: string;
  overall_score: number;
  capability_score: number;
  response_score: number;
  is_qualified: boolean;
  needs_improvement: boolean;
  rating_date: string;
  improvement_deadline: string | null;
}

const ratingLevels = {
  'A+': { label: 'A+级', color: 'bg-electric-green text-white', score: 95 },
  'A': { label: 'A级', color: 'bg-electric-green/80 text-white', score: 90 },
  'B+': { label: 'B+级', color: 'bg-electric-blue text-white', score: 85 },
  'B': { label: 'B级', color: 'bg-electric-blue/80 text-white', score: 80 },
  'C': { label: 'C级', color: 'bg-electric-yellow text-white', score: 70 },
  'D': { label: 'D级', color: 'bg-electric-red text-white', score: 0 }
};

export default function DynamicRating({ onRatingSuccess }: DynamicRatingProps) {
  const [form, setForm] = useState<RatingForm>({
    vpp_id: 0,
    third_party_id: 0,
    rating_period: new Date().toISOString().slice(0, 7), // YYYY-MM
    capability_score: 0,
    response_score: 0,
    infrastructure_score: 0,
    technology_score: 0,
    management_score: 0,
    response_accuracy: 0,
    response_speed: 0,
    execution_reliability: 0,
    improvement_plan: ''
  });

  const [vpps, setVpps] = useState<VPP[]>([]);
  const [ratingHistory, setRatingHistory] = useState<RatingHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchVPPs();
  }, []);

  useEffect(() => {
    if (form.vpp_id) {
      fetchRatingHistory(form.vpp_id);
    }
  }, [form.vpp_id]);

  // 自动计算综合评分 - 使用 useMemo 避免无限循环
  const calculatedScores = useMemo(() => {
    const capabilityScore = (form.infrastructure_score + form.technology_score + form.management_score) / 3;
    const responseScore = (form.response_accuracy + form.response_speed + form.execution_reliability) / 3;

    return {
      capability_score: Math.round(capabilityScore * 10) / 10,
      response_score: Math.round(responseScore * 10) / 10
    };
  }, [form.infrastructure_score, form.technology_score, form.management_score,
      form.response_accuracy, form.response_speed, form.execution_reliability]);

  // 当计算结果变化时更新表单
  useEffect(() => {
    setForm(prev => ({
      ...prev,
      ...calculatedScores
    }));
  }, [calculatedScores]);

  const fetchVPPs = async () => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp/list');
      if (response.ok) {
        const data = await response.json();
        setVpps(data.data || []);
      }
    } catch (_error) {
      console.error('获取虚拟电厂列表失败:', _error);
    }
  };

  const fetchRatingHistory = async (vppId: number) => {
    try {
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch(`/api/vpp-rpd/rating/history/${vppId}`);
      if (response.ok) {
        const data = await response.json();
        setRatingHistory(data.rating_history || []);
      }
    } catch (_error) {
      console.error('获取评级历史失败:', _error);
    }
  };

  const handleInputChange = (field: keyof RatingForm, value: string | number) => {
    setForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const calculateOverallScore = (): number => {
    const _capabilityWeight = 0.3;
    const _responseWeight = 0.7;
    return Math.round((form.capability_score * _capabilityWeight + form.response_score * _responseWeight) * 10) / 10;
  };

  const getRatingLevel = (score: number): string => {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'B+';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    return 'D';
  };

  const validateForm = (): boolean => {
    if (!form.vpp_id) {
      setMessage({ type: 'error', text: '请选择虚拟电厂' });
      return false;
    }
    if (!form.rating_period) {
      setMessage({ type: 'error', text: '请选择评级周期' });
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
      const { apiAuthFetch } = await import('@/utils/api-helper');
      const response = await apiAuthFetch('/api/vpp-rpd/rating/evaluate', {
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
          text: `评级完成！等级：${data.rating_level}，综合评分：${data.overall_score}分` 
        });
        
        // 刷新评级历史
        fetchRatingHistory(form.vpp_id);

        if (onRatingSuccess) {
          onRatingSuccess(data);
        }
      } else {
        setMessage({ type: 'error', text: data.detail || '评级失败' });
      }
    } catch (_error) {
      setMessage({ type: 'error', text: '网络错误，请重试' });
    } finally {
      setLoading(false);
    }
  };

  const overallScore = calculateOverallScore();
  const ratingLevel = getRatingLevel(overallScore);
  const ratingConfig = ratingLevels[ratingLevel as keyof typeof ratingLevels];
  const isQualified = ['A+', 'A', 'B+', 'B'].includes(ratingLevel);

  return (
    <div className="space-y-6">
      {/* 评级表单 */}
      <Card className="card-electric">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-electric-blue">
            <Star className="h-5 w-5" />
            动态评级评估
          </CardTitle>
          <p className="text-sm text-electric-gray">
            月度动态评级：能力建设30% + 响应执行70%
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 基本信息 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vpp_id">虚拟电厂 *</Label>
                <Select 
                  value={form.vpp_id.toString()} 
                  onValueChange={(value) => handleInputChange('vpp_id', parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择虚拟电厂" />
                  </SelectTrigger>
                  <SelectContent>
                    {vpps.map((vpp) => (
                      <SelectItem key={vpp.id} value={vpp.id.toString()}>
                        {vpp.name} ({vpp.total_capacity}MW)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rating_period">评级周期 *</Label>
                <Input
                  id="rating_period"
                  type="month"
                  value={form.rating_period}
                  onChange={(e) => handleInputChange('rating_period', e.target.value)}
                />
              </div>
            </div>

            {/* 能力建设评分 (30%) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-electric-blue">能力建设评分 (30%权重)</h3>
                <Badge variant="outline" className="border-electric-blue/30 text-electric-blue">当前: {form.capability_score}分</Badge>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="infrastructure_score">基础设施 (10%)</Label>
                  <Input
                    id="infrastructure_score"
                    type="number"
                    min="0"
                    max="100"
                    value={form.infrastructure_score}
                    onChange={(e) => handleInputChange('infrastructure_score', parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="technology_score">技术能力 (10%)</Label>
                  <Input
                    id="technology_score"
                    type="number"
                    min="0"
                    max="100"
                    value={form.technology_score}
                    onChange={(e) => handleInputChange('technology_score', parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="management_score">管理能力 (10%)</Label>
                  <Input
                    id="management_score"
                    type="number"
                    min="0"
                    max="100"
                    value={form.management_score}
                    onChange={(e) => handleInputChange('management_score', parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>

            {/* 响应执行评分 (70%) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-electric-blue">响应执行评分 (70%权重)</h3>
                <Badge variant="outline" className="border-electric-blue/30 text-electric-blue">当前: {form.response_score}分</Badge>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="response_accuracy">响应准确性 (25%)</Label>
                  <Input
                    id="response_accuracy"
                    type="number"
                    min="0"
                    max="100"
                    value={form.response_accuracy}
                    onChange={(e) => handleInputChange('response_accuracy', parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="response_speed">响应速度 (20%)</Label>
                  <Input
                    id="response_speed"
                    type="number"
                    min="0"
                    max="100"
                    value={form.response_speed}
                    onChange={(e) => handleInputChange('response_speed', parseFloat(e.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="execution_reliability">执行可靠性 (25%)</Label>
                  <Input
                    id="execution_reliability"
                    type="number"
                    min="0"
                    max="100"
                    value={form.execution_reliability}
                    onChange={(e) => handleInputChange('execution_reliability', parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>

            {/* 评级预览 */}
            <div className="p-4 bg-electric-dark/10 border border-electric-blue/30 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-electric-blue">评级预览</h3>
                <Badge className={ratingConfig.color}>
                  {ratingConfig.label}
                </Badge>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-electric-blue">综合评分</span>
                  <span className="font-semibold text-electric-blue">{overallScore}分</span>
                </div>

                <Progress value={overallScore} className="h-2" />

                <div className="flex items-center gap-2 text-sm">
                  {isQualified ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-electric-green" />
                      <span className="text-electric-green">符合准入要求 (B级以上)</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-electric-red" />
                      <span className="text-electric-red">需要整改 (30天内)</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 整改计划 */}
            {!isQualified && (
              <div className="space-y-2">
                <Label htmlFor="improvement_plan">整改计划</Label>
                <Textarea
                  id="improvement_plan"
                  value={form.improvement_plan}
                  onChange={(e) => handleInputChange('improvement_plan', e.target.value)}
                  placeholder="请描述具体的整改措施和时间安排..."
                  rows={4}
                />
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
                {loading ? '评级中...' : '提交评级'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 评级历史 */}
      {ratingHistory.length > 0 && (
        <Card className="card-electric">
          <CardHeader>
            <CardTitle className="text-electric-blue">评级历史</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {ratingHistory.map((rating, index) => {
                const config = ratingLevels[rating.rating_level as keyof typeof ratingLevels];
                const prevRating = ratingHistory[index + 1];
                let trendIcon = Minus;
                let trendColor = 'text-electric-gray';

                if (prevRating) {
                  if (rating.overall_score > prevRating.overall_score) {
                    trendIcon = TrendingUp;
                    trendColor = 'text-electric-green';
                  } else if (rating.overall_score < prevRating.overall_score) {
                    trendIcon = TrendingDown;
                    trendColor = 'text-electric-red';
                  }
                }

                const TrendIcon = trendIcon;

                return (
                  <div key={rating.id} className="flex items-center justify-between p-4 border border-electric-blue/30 rounded-lg interactive-hover">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-sm text-electric-gray">{rating.rating_period}</div>
                        <Badge className={config.color} variant="secondary">
                          {config.label}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2">
                        <TrendIcon className={`h-4 w-4 ${trendColor}`} />
                        <span className="font-semibold text-electric-blue">{rating.overall_score}分</span>
                      </div>

                      <div className="text-sm text-electric-gray">
                        能力建设: {rating.capability_score}分 | 响应执行: {rating.response_score}分
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {rating.is_qualified ? (
                        <CheckCircle className="h-4 w-4 text-electric-green" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-electric-red" />
                      )}

                      {rating.improvement_deadline && (
                        <span className="text-xs text-electric-red">
                          整改期限: {new Date(rating.improvement_deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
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
