from fastapi import APIRouter, HTTPException, Request, Response
from starlette.concurrency import run_in_threadpool
from routes.auth_throttle import throttle
from routes.legal_documents import acceptance
from pydantic import StrictBool
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, timezone, timedelta
import bcrypt
import uuid
import jwt
import os

router = APIRouter()

db = None

# JWT Configuration. A chave de desenvolvimento existe somente para ambientes
# explicitamente locais/de teste; produção nunca recebe fallback.
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 30

def get_jwt_secret() -> str:
    secret = os.environ.get("JWT_SECRET")
    environment = os.environ.get("ENVIRONMENT", "").strip().lower()
    if secret:
        return secret
    if environment in {"local", "development", "dev", "test", "testing"}:
        return "local-only-insecure-secret-do-not-use-in-production"
    raise RuntimeError("Configuração ausente: defina JWT_SECRET no ambiente de produção.")

def validate_jwt_configuration() -> None:
    """Falha no startup se produção não tiver segredo JWT configurado."""
    get_jwt_secret()

# Password hashing with bcrypt


def set_db(database):
    global db
    db = database

class UserRegister(BaseModel):
    email: EmailStr
    senha: str = Field(min_length=8)
    nome: Optional[str] = None
    legal_document_id: Optional[str] = Field(default=None, max_length=64)
    legal_accepted: StrictBool = False

class UserLogin(BaseModel):
    email: EmailStr
    senha: str = Field(max_length=256)

def hash_senha(senha: str) -> str:
    """Hash password with bcrypt"""
    raw = senha.encode("utf-8")
    if len(raw) > 72:
        raise HTTPException(status_code=400, detail="Senha longa demais")
    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode("ascii")

def verify_senha(plain: str, hashed: str) -> bool:
    """Verify password against hash"""
    # Support legacy SHA256 hashes for migration
    import hashlib
    legacy_hash = hashlib.sha256(plain.encode()).hexdigest()
    if hashed == legacy_hash:
        return True
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("ascii"))
    except Exception:
        return False

def create_jwt_token(user_id: str, email: str, session_id=None) -> str:
    """Cria um token JWT com expiração de 30 dias"""
    payload = {
        "sid": session_id or str(uuid.uuid4()),
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def verify_jwt_token(token: str) -> dict:
    """Verifica e decodifica um token JWT"""
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM], options={"require": ["exp", "user_id", "iat"]})
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

# ============== ENDPOINTS ==============

@router.post("/registrar")
async def registrar_usuario(dados: UserRegister, response: Response, request: Request):
    """Registra novo usuário"""
    await throttle(db, request, "register", dados.email)
    legal_record = acceptance(dados.legal_document_id, dados.legal_accepted)
    try:
        # Verificar se email já existe
        usuario_existente = await db.users.find_one({"email": dados.email})
        if usuario_existente:
            raise HTTPException(status_code=400, detail="Email já cadastrado")
        
        # Criar novo usuário
        user_id = str(uuid.uuid4())
        senha_hash = await run_in_threadpool(hash_senha, dados.senha)
        
        novo_usuario = {
            "user_id": user_id,
            "email": dados.email,
            "senha_hash": senha_hash,
            "name": dados.nome or dados.email.split('@')[0],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "configuracao_inicial": {
                "config_complete": False,
                "etapa_atual": 1,
                "etapas_completas": []
            }
        }
        
        if legal_record is not None:
            novo_usuario["legal_acceptances"] = [legal_record]
        await db.users.insert_one(novo_usuario)
        
        # Criar token JWT
        token = create_jwt_token(user_id, dados.email)
        
        return {
            "success": True,
            "message": "Usuário registrado com sucesso",
            "user_id": user_id,
            "email": dados.email,
            "name": novo_usuario["name"],
            "token": token,
            "config_complete": False
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Não foi possível realizar o cadastro.")

@router.post("/login")
async def login_usuario(dados: UserLogin, response: Response, request: Request):
    """Faz login do usuário"""
    await throttle(db, request, "login", dados.email)
    try:
        usuario = await db.users.find_one({"email": dados.email}, {"_id": 0})
        
        if not usuario or not await run_in_threadpool(verify_senha, dados.senha, usuario.get("senha_hash", "")):
            raise HTTPException(status_code=401, detail="Email ou senha incorretos")
        
        # Migrate legacy hash to bcrypt if needed
        import hashlib
        legacy_hash = hashlib.sha256(dados.senha.encode()).hexdigest()
        if usuario.get("senha_hash") == legacy_hash:
            new_hash = await run_in_threadpool(hash_senha, dados.senha)
            await db.users.update_one({"email": dados.email}, {"$set": {"senha_hash": new_hash}})
        
        token = create_jwt_token(usuario["user_id"], usuario["email"])
        
        return {
            "success": True,
            "message": "Login realizado com sucesso",
            "user_id": usuario["user_id"],
            "email": usuario["email"],
            "name": usuario.get("name", ""),
            "token": token,
            "config_complete": usuario.get("configuracao_inicial", {}).get("config_complete", False)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Não foi possível entrar na conta.")

@router.get("/me")
async def get_current_user(request: Request):
    """Retorna usuário autenticado exclusivamente por JWT Bearer válido."""
    try:
        from routes.authz import authenticated_user_id
        user_id = authenticated_user_id(request)
        # Buscar usuário
        usuario = await db.users.find_one({"user_id": user_id}, {"_id": 0, "senha_hash": 0})
        
        if not usuario:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        
        from routes.commercial import status, access_required
        subscription = await status(db, user_id)
        from routes.freemium import enabled, PRODUCT_POLICY
        freemium = enabled()
        return {
            "subscription": {**subscription, "required": access_required() and not freemium,
                "freemium_staging": freemium,
                **({"tier": "premium" if subscription["active"] else "essencial", "policy": PRODUCT_POLICY} if freemium else {})},
            "success": True,
            "user_id": usuario["user_id"],
            "email": usuario.get("email", ""),
            "name": usuario.get("name", ""),
            "config_complete": usuario.get("configuracao_inicial", {}).get("config_complete", False)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Não foi possível verificar a autenticação.")

@router.post("/logout")
async def logout_usuario(response: Response, request: Request):
    session_id = request.state.session_id
    await db.revoked_sessions.update_one(
        {"_id": session_id},
        {"$set": {"expires": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS + 1)}},
        upsert=True,
    )
    response.delete_cookie("user_id")
    response.delete_cookie("__Host-rp_weekly", path="/", secure=True, httponly=True, samesite="strict")
    return {"success": True, "message": "Logout realizado"}

@router.get("/verificar/{user_id}")
async def verificar_usuario(user_id: str):
    """Verifica se usuário existe e retorna dados básicos"""
    try:
        usuario = await db.users.find_one({"user_id": user_id}, {"_id": 0, "senha_hash": 0})
        
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuário não encontrado")
        
        return {
            "success": True,
            "user_id": usuario["user_id"],
            "email": usuario.get("email", ""),
            "name": usuario.get("name", ""),
            "config_complete": usuario.get("configuracao_inicial", {}).get("config_complete", False)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Não foi possível verificar a conta.")

@router.post("/refresh-token")
async def refresh_token(request: Request):
    """Renova o token JWT"""
    try:
        auth_header = request.headers.get("Authorization")
        
        if not auth_header or not auth_header.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token não fornecido")
        
        token = auth_header.replace("Bearer ", "")
        
        payload = verify_jwt_token(token)
        user_id = payload.get("user_id")
        
        # Verificar se usuário ainda existe
        usuario = await db.users.find_one({"user_id": user_id}, {"_id": 0, "senha_hash": 0})
        if not usuario:
            raise HTTPException(status_code=401, detail="Usuário não encontrado")
        
        # Criar novo token
        new_token = create_jwt_token(user_id, usuario.get("email", ""), request.state.session_id)
        
        return {
            "success": True,
            "token": new_token,
            "user_id": user_id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Não foi possível renovar a sessão.")

class AlterarSenhaRequest(BaseModel):
    senha_atual: str
    nova_senha: str

async def atualizar_senha_usuario(user_id: str, senha_atual: str, nova_senha: str, mensagem: str = "Senha alterada com sucesso"):
    """Implementação canônica usada pelos endpoints de auth e perfil."""
    if len(nova_senha) < 8:
        raise HTTPException(status_code=400, detail="A nova senha deve ter pelo menos 8 caracteres")
    usuario = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    stored_hash = (usuario or {}).get("senha_hash") or (usuario or {}).get("password")
    if not usuario or not stored_hash or not verify_senha(senha_atual, stored_hash):
        raise HTTPException(status_code=401, detail="Senha atual incorreta")
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"senha_hash": hash_senha(nova_senha), "updated_at": datetime.now(timezone.utc).isoformat(), "password_reset_at": datetime.now(timezone.utc)},
         "$unset": {"password": "", "reset_digest": "", "reset_expiry": ""}},
    )
    return {"success": True, "message": mensagem}

@router.post("/alterar-senha/{user_id}")
async def alterar_senha(user_id: str, dados: AlterarSenhaRequest, request: Request):
    """Alias compatível; lógica canônica compartilhada com /perfil/alterar-senha."""
    try:
        from routes.authz import require_owner
        require_owner(request, user_id)
        return await atualizar_senha_usuario(user_id, dados.senha_atual, dados.nova_senha)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Não foi possível alterar a senha")

# Recuperação: token aleatório de uso único, armazenado apenas como hash.
class ResetRequest(BaseModel):
    email: EmailStr

class ResetConfirm(BaseModel):
    token: str = Field(min_length=32, max_length=200)
    senha: str = Field(min_length=8)

@router.post('/password-reset')
async def password_reset(data: ResetRequest, request: Request):
    await throttle(db, request, "reset", data.email)
    import secrets, hashlib, asyncio, smtplib, ssl
    from email.message import EmailMessage
    host=os.getenv('SMTP_HOST'); sender=os.getenv('SMTP_FROM'); origin=os.getenv('PUBLIC_APP_URL','').rstrip('/')
    if not host or not sender or not origin.startswith('https://'):
        raise HTTPException(503,'Recuperação temporariamente indisponível.')
    user=await db.users.find_one({'email':data.email})
    if user:
        # Throttle requests per account for five minutes; no token returned to browser.
        current=datetime.now(timezone.utc)
        token=secrets.token_urlsafe(32); digest=hashlib.sha256(token.encode()).hexdigest()
        result=await db.users.update_one({'user_id':user['user_id'],'$or':[{'reset_requested_at':{'$exists':False}},{'reset_requested_at':{'$lt':current-timedelta(minutes=5)}}]}, {'$set':{'reset_digest':digest,'reset_expiry':current+timedelta(minutes=30),'reset_requested_at':current}})
        if result.modified_count:
            msg=EmailMessage(); msg['From']=sender; msg['To']=user['email']; msg['Subject']='Recupere seu acesso ao ReprogrAme-se'
            msg.set_content('Para definir uma nova senha, acesse: '+origin+'/nova-senha#'+token+'\nO link expira em 30 minutos. Se não solicitou, ignore esta mensagem.')
            def send():
                with smtplib.SMTP(host,int(os.getenv('SMTP_PORT','587')),timeout=10) as client:
                    client.starttls(context=ssl.create_default_context())
                    if os.getenv('SMTP_USER'): client.login(os.environ['SMTP_USER'],os.environ['SMTP_PASSWORD'])
                    client.send_message(msg)
            try: await asyncio.to_thread(send)
            except Exception:
                await db.users.update_one({'user_id':user['user_id'],'reset_digest':digest},{'$unset':{'reset_digest':'','reset_expiry':'','reset_requested_at':''}})
                import logging
                logging.getLogger(__name__).exception('Falha no envio de recuperação')
    return {'success':True,'message':'Se houver uma conta, enviaremos instruções.'}

@router.post('/password-reset/confirm')
async def password_reset_confirm(data: ResetConfirm, request: Request):
    await throttle(db, request, "reset-confirm", data.token)
    import hashlib
    digest=hashlib.sha256(data.token.encode()).hexdigest()
    current=datetime.now(timezone.utc)
    result=await db.users.update_one({'reset_digest':digest,'reset_expiry':{'$gt':current}}, {'$set':{'senha_hash':await run_in_threadpool(hash_senha, data.senha),'password_reset_at':current},'$unset':{'reset_digest':'','reset_expiry':''}})
    if not result.modified_count: raise HTTPException(400,'Link inválido ou expirado.')
    return {'success':True}
