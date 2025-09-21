"""
浙江省电力交易辅助系统 - 认证 API 端点
"""

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from datetime import datetime, timedelta
from pydantic import BaseModel
from jose import jwt
import hashlib
import random

from app.core.config import settings
from app.core.database import redis_client

router = APIRouter()
security = HTTPBearer()

# 请求模型
class LoginRequest(BaseModel):
    username: str
    password: str
    remember_me: bool = False

class RegisterRequest(BaseModel):
    username: str
    password: str
    email: str
    full_name: str
    role: str = "trader"  # trader | admin | viewer

class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str

# 模拟用户数据库
MOCK_USERS = {
    "admin": {
        "id": "user-001",
        "username": "admin",
        "password_hash": "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",  # "password"
        "email": "admin@powertrading.com",
        "full_name": "系统管理员",
        "role": "admin",
        "permissions": ["read", "write", "admin"],
        "created_at": "2024-01-01T00:00:00Z",
        "last_login": None,
        "is_active": True
    },
    "trader": {
        "id": "user-002", 
        "username": "trader",
        "password_hash": "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",  # "password"
        "email": "trader@powertrading.com",
        "full_name": "交易员",
        "role": "trader",
        "permissions": ["read", "write"],
        "created_at": "2024-01-01T00:00:00Z",
        "last_login": None,
        "is_active": True
    },
    "viewer": {
        "id": "user-003",
        "username": "viewer", 
        "password_hash": "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8",  # "password"
        "email": "viewer@powertrading.com",
        "full_name": "观察员",
        "role": "viewer",
        "permissions": ["read"],
        "created_at": "2024-01-01T00:00:00Z",
        "last_login": None,
        "is_active": True
    }
}

def hash_password(password: str) -> str:
    """密码哈希"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, password_hash: str) -> bool:
    """验证密码"""
    return hash_password(password) == password_hash

def create_access_token(user_id: str, username: str, role: str) -> str:
    """创建访问令牌"""
    payload = {
        "user_id": user_id,
        "username": username,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "iat": datetime.utcnow(),
        "type": "access"
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    """创建刷新令牌"""
    payload = {
        "user_id": user_id,
        "exp": datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        "iat": datetime.utcnow(),
        "type": "refresh"
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    """验证令牌"""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="令牌已过期")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="无效令牌")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """获取当前用户"""
    token = credentials.credentials
    payload = verify_token(token)
    
    user_id = payload.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="无效令牌")
    
    # 从模拟数据库获取用户信息
    user = None
    for mock_user in MOCK_USERS.values():
        if mock_user["id"] == user_id:
            user = mock_user
            break
    
    if not user or not user["is_active"]:
        raise HTTPException(status_code=401, detail="用户不存在或已禁用")
    
    return user

@router.post("/login")
async def login(request: LoginRequest):
    """
    用户登录
    
    Args:
        request: 登录请求数据
    
    Returns:
        包含访问令牌和用户信息的响应
    """
    try:
        # 查找用户
        user = MOCK_USERS.get(request.username)
        if not user:
            raise HTTPException(status_code=401, detail="用户名或密码错误")
        
        # 验证密码
        if not verify_password(request.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="用户名或密码错误")
        
        # 检查用户状态
        if not user["is_active"]:
            raise HTTPException(status_code=401, detail="用户账户已被禁用")
        
        # 创建令牌
        access_token = create_access_token(user["id"], user["username"], user["role"])
        refresh_token = create_refresh_token(user["id"])
        
        # 更新最后登录时间
        user["last_login"] = datetime.now().isoformat()
        
        # 保存会话信息到 Redis
        session_data = {
            "user_id": user["id"],
            "username": user["username"],
            "role": user["role"],
            "login_time": datetime.now().isoformat(),
            "ip_address": "127.0.0.1",  # 实际应用中从请求获取
            "user_agent": "PowerTrading Client"
        }
        
        import json
        redis_client.set(
            f"session:{user['id']}", 
            json.dumps(session_data, ensure_ascii=False),
            ex=settings.CACHE_TTL_SESSION
        )
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": {
                "id": user["id"],
                "username": user["username"],
                "email": user["email"],
                "full_name": user["full_name"],
                "role": user["role"],
                "permissions": user["permissions"],
                "last_login": user["last_login"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"登录失败: {str(e)}")

@router.post("/refresh")
async def refresh_token(refresh_token: str):
    """
    刷新访问令牌
    
    Args:
        refresh_token: 刷新令牌
    
    Returns:
        新的访问令牌
    """
    try:
        # 验证刷新令牌
        payload = verify_token(refresh_token)
        
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="无效的刷新令牌")
        
        user_id = payload.get("user_id")
        
        # 查找用户
        user = None
        for mock_user in MOCK_USERS.values():
            if mock_user["id"] == user_id:
                user = mock_user
                break
        
        if not user or not user["is_active"]:
            raise HTTPException(status_code=401, detail="用户不存在或已禁用")
        
        # 创建新的访问令牌
        new_access_token = create_access_token(user["id"], user["username"], user["role"])
        
        return {
            "access_token": new_access_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"刷新令牌失败: {str(e)}")

@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """
    用户登出
    
    Args:
        current_user: 当前用户信息
    
    Returns:
        登出成功消息
    """
    try:
        # 删除会话信息
        redis_client.delete(f"session:{current_user['id']}")
        
        return {
            "message": "登出成功",
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"登出失败: {str(e)}")

@router.get("/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """
    获取当前用户信息
    
    Args:
        current_user: 当前用户信息
    
    Returns:
        用户详细信息
    """
    try:
        # 获取会话信息
        session_key = f"session:{current_user['id']}"
        session_data = redis_client.get(session_key)
        
        session_info = {}
        if session_data:
            import json
            session_info = json.loads(session_data)
        
        return {
            "user": {
                "id": current_user["id"],
                "username": current_user["username"],
                "email": current_user["email"],
                "full_name": current_user["full_name"],
                "role": current_user["role"],
                "permissions": current_user["permissions"],
                "created_at": current_user["created_at"],
                "last_login": current_user["last_login"],
                "is_active": current_user["is_active"]
            },
            "session": session_info,
            "preferences": {
                "language": "zh-CN",
                "timezone": "Asia/Shanghai",
                "theme": "light",
                "notifications": True
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取用户信息失败: {str(e)}")

@router.post("/change-password")
async def change_password(
    request: PasswordChangeRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    修改密码
    
    Args:
        request: 密码修改请求
        current_user: 当前用户信息
    
    Returns:
        修改成功消息
    """
    try:
        # 验证当前密码
        if not verify_password(request.current_password, current_user["password_hash"]):
            raise HTTPException(status_code=400, detail="当前密码错误")
        
        # 验证新密码强度
        if len(request.new_password) < 8:
            raise HTTPException(status_code=400, detail="新密码长度至少8位")
        
        # 更新密码（在实际应用中应该更新数据库）
        new_password_hash = hash_password(request.new_password)
        current_user["password_hash"] = new_password_hash
        
        return {
            "message": "密码修改成功",
            "timestamp": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"修改密码失败: {str(e)}")

@router.get("/permissions")
async def get_user_permissions(current_user: dict = Depends(get_current_user)):
    """
    获取用户权限
    
    Args:
        current_user: 当前用户信息
    
    Returns:
        用户权限列表和角色信息
    """
    try:
        # 角色权限映射
        role_permissions = {
            "admin": {
                "permissions": ["read", "write", "admin", "delete", "export"],
                "description": "系统管理员，拥有所有权限",
                "modules": ["dashboard", "trading", "settlement", "data", "admin"]
            },
            "trader": {
                "permissions": ["read", "write", "export"],
                "description": "交易员，可以查看和操作交易相关功能",
                "modules": ["dashboard", "trading", "settlement", "data"]
            },
            "viewer": {
                "permissions": ["read"],
                "description": "观察员，只能查看数据",
                "modules": ["dashboard", "data"]
            }
        }
        
        user_role = current_user["role"]
        role_info = role_permissions.get(user_role, role_permissions["viewer"])
        
        return {
            "user": {
                "id": current_user["id"],
                "username": current_user["username"],
                "role": user_role
            },
            "permissions": role_info["permissions"],
            "roleDescription": role_info["description"],
            "accessibleModules": role_info["modules"],
            "restrictions": {
                "maxExportSize": "100MB" if user_role != "admin" else "unlimited",
                "maxQueryRange": "1年" if user_role != "admin" else "unlimited",
                "canModifySettings": user_role == "admin"
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取权限信息失败: {str(e)}")


# 前端兼容性API别名

@router.get("/profile")
async def get_user_profile(current_user: dict = Depends(get_current_user)):
    """
    获取用户资料 - /me 端点的别名，为前端兼容性添加
    """
    return await get_current_user_info(current_user)
