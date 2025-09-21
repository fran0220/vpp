"""
浙江省电力交易辅助系统 - 结算中心 API 端点
"""

from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import Response
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import random
import uuid
import math

from app.core.database import get_db, redis_client
from sqlalchemy.orm import Session

router = APIRouter()

@router.get("/reports/{report_id}")
async def get_settlement_report(report_id: str):
    """
    获取结算报告详情
    
    Args:
        report_id: 结算报告ID
    
    Returns:
        详细的结算报告数据
    """
    try:
        # 先尝试从缓存获取
        cache_key = f"settlement:report:{report_id}"
        cached_data = redis_client.get(cache_key)
        
        if cached_data:
            import json
            return json.loads(cached_data)
        
        # 生成模拟结算报告
        current_date = datetime.now()
        
        # 解析报告期间
        if "2025" in report_id:
            period = report_id.split("-")[-1]
            if len(period) == 2:  # 月度报告
                period_type = "monthly"
                period_name = f"2025年{period}月"
            else:  # 年度报告
                period_type = "yearly"
                period_name = "2025年"
        else:
            period_type = "monthly"
            period_name = current_date.strftime("%Y年%m月")
        
        # 生成收入数据
        base_revenue = 5600000 if period_type == "monthly" else 67200000
        revenue_variance = random.uniform(0.9, 1.1)
        total_revenue = round(base_revenue * revenue_variance, 2)
        
        # 生成偏差惩罚
        deviation_penalty = round(total_revenue * random.uniform(-0.005, -0.001), 2)
        
        # 生成辅助服务费用
        ancillary_service_fee = round(total_revenue * random.uniform(0.01, 0.02), 2)
        
        # 计算净收入
        net_income = total_revenue + deviation_penalty + ancillary_service_fee
        
        # 生成风险指标
        risk_metrics = {
            "var95": round(total_revenue * random.uniform(0.02, 0.05), 2),  # 95% VaR
            "maxDrawdown": round(total_revenue * random.uniform(0.01, 0.03), 2),
            "sharpeRatio": round(random.uniform(1.0, 2.0), 2),
            "volatility": round(random.uniform(0.08, 0.15), 3)
        }
        
        # 生成绩效分析
        performance_analysis = {
            "successRate": round(random.uniform(0.75, 0.85), 2),
            "avgProfitMargin": round(random.uniform(0.10, 0.15), 2),
            "bestStrategy": random.choice(["conservative", "balanced", "aggressive"]),
            "worstStrategy": random.choice(["conservative", "balanced", "aggressive"]),
            "totalTrades": random.randint(150, 300),
            "profitableTrades": random.randint(120, 250)
        }
        
        # 生成详细交易记录（示例）
        details = []
        for i in range(10):  # 显示最近10笔交易
            detail = {
                "date": (current_date - timedelta(days=i)).strftime("%Y-%m-%d"),
                "unitId": f"UNIT-{random.randint(1, 5):03d}",
                "quantity": round(random.uniform(100, 500), 1),
                "price": round(random.uniform(480, 580), 2),
                "revenue": round(random.uniform(50000, 250000), 2),
                "status": random.choice(["settled", "pending", "disputed"])
            }
            details.append(detail)
        
        report_data = {
            "reportId": report_id,
            "period": period_name,
            "periodType": period_type,
            "totalRevenue": total_revenue,
            "deviationPenalty": deviation_penalty,
            "ancillaryServiceFee": ancillary_service_fee,
            "netIncome": round(net_income, 2),
            "riskMetrics": risk_metrics,
            "performanceAnalysis": performance_analysis,
            "details": details,
            "exportFormats": ["pdf", "excel", "csv"],
            "generatedAt": current_date.isoformat(),
            "summary": {
                "profitMargin": round((net_income / total_revenue) * 100, 2),
                "riskAdjustedReturn": round(net_income / risk_metrics["var95"], 2),
                "complianceScore": round(random.uniform(0.9, 1.0), 3),
                "recommendations": [
                    "建议优化报价策略以减少偏差惩罚",
                    "增加辅助服务参与度以提高收益",
                    "关注风险控制，保持稳定收益"
                ]
            }
        }
        
        # 缓存报告数据
        import json
        redis_client.set(cache_key, json.dumps(report_data, ensure_ascii=False), ex=3600)
        
        return report_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取结算报告失败: {str(e)}")

@router.get("/reports")
async def list_settlement_reports(
    page: int = 1,
    limit: int = 10,
    period_type: Optional[str] = None  # monthly | yearly
):
    """
    获取结算报告列表
    
    Args:
        page: 页码
        limit: 每页数量
        period_type: 报告类型筛选
    """
    try:
        reports = []
        current_date = datetime.now()
        
        # 生成最近的报告列表
        for i in range(limit):
            if period_type == "yearly" or (not period_type and i % 12 == 0):
                # 年度报告
                year = current_date.year - (i // 12)
                report_id = f"rep-{year}"
                period = f"{year}年"
                revenue = round(random.uniform(60000000, 80000000), 2)
            else:
                # 月度报告
                months_ago = i if period_type == "monthly" else i
                report_date = current_date - timedelta(days=months_ago * 30)
                report_id = f"rep-{report_date.strftime('%Y-%m')}"
                period = report_date.strftime("%Y年%m月")
                revenue = round(random.uniform(5000000, 7000000), 2)
            
            report = {
                "reportId": report_id,
                "period": period,
                "periodType": "yearly" if "年" in period and "月" not in period else "monthly",
                "totalRevenue": revenue,
                "netIncome": round(revenue * random.uniform(0.95, 1.02), 2),
                "status": random.choice(["completed", "pending", "draft"]),
                "generatedAt": (current_date - timedelta(days=i*7)).isoformat(),
                "summary": {
                    "profitMargin": round(random.uniform(10, 15), 2),
                    "riskScore": round(random.uniform(20, 80), 1),
                    "complianceScore": round(random.uniform(0.9, 1.0), 3)
                }
            }
            reports.append(report)
        
        return {
            "data": reports,
            "pagination": {
                "total": 100,  # 模拟总数
                "page": page,
                "limit": limit,
                "totalPages": 10
            },
            "statistics": {
                "totalReports": 100,
                "completedReports": 95,
                "pendingReports": 3,
                "draftReports": 2
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取报告列表失败: {str(e)}")

@router.post("/calculate")
async def calculate_settlement(
    start_date: str,
    end_date: str,
    unit_ids: Optional[List[str]] = None
):
    """
    计算结算数据
    
    Args:
        start_date: 开始日期 (YYYY-MM-DD)
        end_date: 结束日期 (YYYY-MM-DD)
        unit_ids: 机组ID列表，为空则计算所有机组
    """
    try:
        # 解析日期
        start = datetime.strptime(start_date, "%Y-%m-%d")
        end = datetime.strptime(end_date, "%Y-%m-%d")
        days = (end - start).days + 1
        
        if days <= 0:
            raise HTTPException(status_code=400, detail="结束日期必须大于开始日期")
        
        # 生成计算ID
        calculation_id = f"calc-{uuid.uuid4().hex[:8]}"
        
        # 模拟计算过程
        units = unit_ids or [f"UNIT-{i:03d}" for i in range(1, 6)]
        
        unit_results = []
        total_revenue = 0
        total_penalty = 0
        total_ancillary = 0
        
        for unit_id in units:
            # 为每个机组生成结算数据
            daily_revenue = random.uniform(10000, 30000)
            unit_revenue = daily_revenue * days
            unit_penalty = unit_revenue * random.uniform(-0.01, 0)
            unit_ancillary = unit_revenue * random.uniform(0.005, 0.02)
            
            unit_result = {
                "unitId": unit_id,
                "totalRevenue": round(unit_revenue, 2),
                "deviationPenalty": round(unit_penalty, 2),
                "ancillaryServiceFee": round(unit_ancillary, 2),
                "netIncome": round(unit_revenue + unit_penalty + unit_ancillary, 2),
                "avgDailyRevenue": round(daily_revenue, 2),
                "operatingDays": days,
                "efficiency": round(random.uniform(0.9, 0.98), 3)
            }
            
            unit_results.append(unit_result)
            total_revenue += unit_revenue
            total_penalty += unit_penalty
            total_ancillary += unit_ancillary
        
        calculation_result = {
            "calculationId": calculation_id,
            "period": {
                "startDate": start_date,
                "endDate": end_date,
                "days": days
            },
            "summary": {
                "totalRevenue": round(total_revenue, 2),
                "totalPenalty": round(total_penalty, 2),
                "totalAncillary": round(total_ancillary, 2),
                "netIncome": round(total_revenue + total_penalty + total_ancillary, 2),
                "avgDailyRevenue": round(total_revenue / days, 2),
                "profitMargin": round(((total_revenue + total_penalty + total_ancillary) / total_revenue) * 100, 2)
            },
            "unitResults": unit_results,
            "calculatedAt": datetime.now().isoformat(),
            "status": "completed"
        }
        
        # 缓存计算结果
        import json
        cache_key = f"calculation:{calculation_id}"
        redis_client.set(cache_key, json.dumps(calculation_result, ensure_ascii=False), ex=1800)
        
        return calculation_result
        
    except ValueError:
        raise HTTPException(status_code=400, detail="日期格式错误，请使用 YYYY-MM-DD 格式")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"计算结算数据失败: {str(e)}")

@router.get("/financial-summary")
async def get_financial_summary(period: str = "current_month"):
    """
    获取财务汇总数据
    
    Args:
        period: 统计周期 (current_month | last_month | current_year | last_year)
    """
    try:
        current_date = datetime.now()
        
        # 根据周期生成数据
        if period == "current_month":
            base_revenue = 5600000
            period_name = current_date.strftime("%Y年%m月")
        elif period == "last_month":
            base_revenue = 5200000
            last_month = current_date.replace(day=1) - timedelta(days=1)
            period_name = last_month.strftime("%Y年%m月")
        elif period == "current_year":
            base_revenue = 67200000
            period_name = f"{current_date.year}年"
        else:  # last_year
            base_revenue = 64800000
            period_name = f"{current_date.year - 1}年"
        
        revenue = round(base_revenue * random.uniform(0.95, 1.05), 2)
        costs = round(revenue * random.uniform(0.75, 0.85), 2)
        profit = revenue - costs
        
        summary = {
            "period": period_name,
            "revenue": {
                "total": revenue,
                "energy": round(revenue * 0.85, 2),
                "ancillary": round(revenue * 0.15, 2),
                "growth": round(random.uniform(-5, 15), 2)  # 同比增长率%
            },
            "costs": {
                "total": costs,
                "fuel": round(costs * 0.6, 2),
                "operation": round(costs * 0.25, 2),
                "maintenance": round(costs * 0.15, 2)
            },
            "profit": {
                "gross": profit,
                "margin": round((profit / revenue) * 100, 2),
                "target": round(revenue * 0.2, 2),
                "achievement": round((profit / (revenue * 0.2)) * 100, 2)
            },
            "kpis": {
                "roi": round(random.uniform(12, 18), 2),
                "ebitda": round(profit * 1.2, 2),
                "cashFlow": round(profit * random.uniform(0.9, 1.1), 2),
                "debtRatio": round(random.uniform(0.3, 0.5), 3)
            },
            "trends": {
                "revenueGrowth": [
                    round(random.uniform(-5, 15), 2) for _ in range(12)
                ],
                "profitMargin": [
                    round(random.uniform(10, 20), 2) for _ in range(12)
                ]
            }
        }
        
        return summary
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取财务汇总失败: {str(e)}")


# 前端需要但缺失的结算API端点

@router.get("/deviation-analysis")
async def get_deviation_analysis(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    severity: Optional[str] = None
):
    """
    获取偏差分析数据
    """
    try:
        # 解析日期参数
        if start_date:
            start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        else:
            start_dt = datetime.now() - timedelta(days=30)
            
        if end_date:
            end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        else:
            end_dt = datetime.now()
        
        # 生成偏差分析数据
        severity_levels = ["low", "medium", "high"] if not severity else [severity]
        analysis_data = []
        
        # 生成每日偏差数据
        current_date = start_dt
        while current_date <= end_dt:
            for unit_id in ["UNIT-001", "UNIT-002", "UNIT-003", "UNIT-004"]:
                deviation_severity = random.choice(severity_levels)
                
                # 根据严重程度生成偏差率
                if deviation_severity == "low":
                    deviation_rate = random.uniform(-2, 2)
                elif deviation_severity == "medium":
                    deviation_rate = random.uniform(-5, 5)
                else:  # high
                    deviation_rate = random.uniform(-10, 10)
                
                planned_energy = random.uniform(500, 1500)  # MWh
                actual_energy = planned_energy * (1 + deviation_rate / 100)
                deviation_energy = actual_energy - planned_energy
                
                # 计算偏差成本
                if abs(deviation_rate) <= 2:
                    penalty_rate = 0
                elif abs(deviation_rate) <= 5:
                    penalty_rate = 0.1
                else:
                    penalty_rate = 0.2
                
                penalty_cost = abs(deviation_energy) * penalty_rate * 450  # 450元/MWh基准价格
                
                deviation_record = {
                    "id": f"DEV-{uuid.uuid4().hex[:8]}",
                    "date": current_date.strftime("%Y-%m-%d"),
                    "unit_id": unit_id,
                    "unit_name": f"机组{unit_id[-3:]}",
                    "planned_energy": round(planned_energy, 2),
                    "actual_energy": round(actual_energy, 2),
                    "deviation_energy": round(deviation_energy, 2),
                    "deviation_rate": round(deviation_rate, 2),
                    "severity": deviation_severity,
                    "penalty_cost": round(penalty_cost, 2),
                    "cause": random.choice([
                        "计划停机", "负荷预测偏差", "设备故障", "市场需求变化", 
                        "燃料供应问题", "天气影响", "调度指令调整"
                    ]),
                    "mitigation_action": random.choice([
                        "加强负荷预测", "设备维护优化", "备用容量准备", 
                        "调度沟通改进", "实时监控强化"
                    ])
                }
                analysis_data.append(deviation_record)
                
            current_date += timedelta(days=1)
        
        # 生成统计摘要
        total_records = len(analysis_data)
        total_penalty = sum(record["penalty_cost"] for record in analysis_data)
        avg_deviation_rate = sum(abs(record["deviation_rate"]) for record in analysis_data) / total_records if total_records > 0 else 0
        
        severity_stats = {}
        for level in ["low", "medium", "high"]:
            level_records = [r for r in analysis_data if r["severity"] == level]
            severity_stats[level] = {
                "count": len(level_records),
                "percentage": round(len(level_records) / total_records * 100, 1) if total_records > 0 else 0,
                "avg_penalty": round(sum(r["penalty_cost"] for r in level_records) / len(level_records), 2) if level_records else 0
            }
        
        summary = {
            "period": f"{start_dt.strftime('%Y-%m-%d')} 至 {end_dt.strftime('%Y-%m-%d')}",
            "total_records": total_records,
            "total_penalty_cost": round(total_penalty, 2),
            "avg_deviation_rate": round(avg_deviation_rate, 2),
            "severity_distribution": severity_stats,
            "improvement_suggestions": [
                "建议加强负荷预测模型的准确性",
                "优化设备维护计划以减少意外停机",
                "建立更完善的风险预警机制",
                "加强与调度中心的实时沟通"
            ]
        }
        
        return {
            "summary": summary,
            "details": analysis_data[:100],  # 限制返回数量
            "pagination": {
                "total": total_records,
                "page": 1,
                "size": 100,
                "pages": math.ceil(total_records / 100)
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取偏差分析数据失败: {str(e)}")


@router.post("/export-financial")
async def export_financial_data(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    format: str = "excel"
):
    """
    导出财务数据
    """
    try:
        # 生成导出任务ID
        export_task_id = f"financial_export_{uuid.uuid4().hex[:8]}"
        
        export_data = {
            "task_id": export_task_id,
            "status": "completed",
            "type": "financial",
            "format": format,
            "start_date": start_date or (datetime.now() - timedelta(days=30)).isoformat(),
            "end_date": end_date or datetime.now().isoformat(),
            "record_count": random.randint(100, 500),
            "file_size": f"{random.randint(1, 5)}MB",
            "download_url": f"/api/settlement/download/{export_task_id}",
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(hours=24)).isoformat()
        }
        
        return {
            "success": True,
            "message": "财务数据导出任务创建成功",
            "data": export_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出财务数据失败: {str(e)}")


@router.post("/export-deviation")
async def export_deviation_data(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    severity: Optional[str] = None,
    format: str = "excel"
):
    """
    导出偏差分析数据
    """
    try:
        # 生成导出任务ID
        export_task_id = f"deviation_export_{uuid.uuid4().hex[:8]}"
        
        export_data = {
            "task_id": export_task_id,
            "status": "completed",
            "type": "deviation",
            "format": format,
            "start_date": start_date or (datetime.now() - timedelta(days=30)).isoformat(),
            "end_date": end_date or datetime.now().isoformat(),
            "severity": severity,
            "record_count": random.randint(50, 300),
            "file_size": f"{random.randint(500, 3000)}KB",
            "download_url": f"/api/settlement/download/{export_task_id}",
            "created_at": datetime.now().isoformat(),
            "expires_at": (datetime.now() + timedelta(hours=24)).isoformat()
        }
        
        return {
            "success": True,
            "message": "偏差分析数据导出任务创建成功",
            "data": export_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出偏差分析数据失败: {str(e)}")


@router.get("/download/{task_id}")
async def download_settlement_export(task_id: str):
    """
    下载结算导出文件
    """
    try:
        # 生成模拟CSV内容
        if "financial" in task_id:
            csv_content = "日期,收入(万元),成本(万元),利润(万元),利润率(%),现金流(万元),ROI(%)\n"
            for i in range(30):
                date = (datetime.now() - timedelta(days=i)).strftime("%Y-%m-%d")
                revenue = random.randint(150, 250)
                cost = random.randint(120, 200)
                profit = revenue - cost
                margin = round((profit / revenue) * 100, 2)
                cash_flow = profit + random.randint(-10, 20)
                roi = round(random.uniform(10, 20), 2)
                csv_content += f"{date},{revenue},{cost},{profit},{margin},{cash_flow},{roi}\n"
                
        elif "deviation" in task_id:
            csv_content = "日期,机组ID,计划电量(MWh),实际电量(MWh),偏差率(%),偏差等级,罚款(元),原因\n"
            for i in range(50):
                date = (datetime.now() - timedelta(days=random.randint(1, 30))).strftime("%Y-%m-%d")
                unit_id = f"UNIT-{random.randint(1, 5):03d}"
                planned = random.randint(800, 1200)
                deviation_rate = round(random.uniform(-8, 8), 2)
                actual = round(planned * (1 + deviation_rate / 100), 2)
                severity = "high" if abs(deviation_rate) > 5 else "medium" if abs(deviation_rate) > 2 else "low"
                penalty = abs(actual - planned) * random.randint(50, 200)
                cause = random.choice(["设备故障", "负荷变化", "调度调整", "燃料问题"])
                csv_content += f"{date},{unit_id},{planned},{actual},{deviation_rate},{severity},{penalty},{cause}\n"
        else:
            csv_content = "结算ID,日期,类型,金额(元),状态\n"
            for i in range(100):
                settlement_id = f"STL-{i+1:04d}"
                date = (datetime.now() - timedelta(days=random.randint(1, 30))).strftime("%Y-%m-%d")
                stype = random.choice(["电量结算", "偏差结算", "辅助服务"])
                amount = random.randint(10000, 100000)
                status = random.choice(["已结算", "待结算", "争议中"])
                csv_content += f"{settlement_id},{date},{stype},{amount},{status}\n"
        
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=settlement_export_{task_id}.csv"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"下载文件失败: {str(e)}")
