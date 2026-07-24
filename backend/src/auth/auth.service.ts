import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { FunctionEntity } from '../database/entities/function.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UserService } from '../user/user.service';
import { ALL_PERMISSIONS, PERMISSIONS } from './permissions.registry';
import axios from 'axios';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export interface PfdTokenIdentity {
  userId: number;
  issuedAt: number;
  expiresAt: number;
}

interface PfdTokenPayload {
  v: 1;
  sub: number;
  iat: number;
  exp: number;
}

const PFD_TOKEN_HEADER = Object.freeze({
  alg: 'HS256',
  typ: 'JWT',
});
const PFD_MIN_TOKEN_SECRET_BYTES = 32;
const PFD_MAX_TOKEN_LENGTH = 4096;
const PFD_MAX_TOKEN_TTL_HOURS = 720;

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly pfdEphemeralTokenSecret = randomBytes(48).toString('base64url');
  private pfdHasWarnedAboutEphemeralSecret = false;

  constructor(
    private configService: ConfigService,
    @InjectRepository(FunctionEntity)
    private readonly functionRepository: Repository<FunctionEntity>,
    private readonly userService: UserService,
  ) {}

  onModuleInit(): void {
    // 生产环境在启动阶段即校验签名配置，避免到首次登录才暴露错误。
    this.getPfdTokenSecret();
    this.getPfdTokenTtlSeconds();
  }

  /**
   * 获取允许的登录方式
   */
  getAllowedLoginMethods(): string[] {
    const methods = this.configService.get<string>('ALLOWED_LOGIN_METHODS', 'normal');
    return methods.split(',').map(m => m.trim()).filter(m => m);
  }

  /**
   * 验证用户登录（普通登录）
   */
  async validateUserLogin(username: string, password: string): Promise<{ user: UserEntity | null; error?: string }> {
    const user = await this.userService.findByUsername(username);
    if (!user) {
      return { user: null, error: '用户名或密码错误' };
    }

    // 检查用户状态
    if (user.status === 'disabled') {
      return { user: null, error: '账号已被禁用' };
    }

    if (user.status === 'deleted') {
      return { user: null, error: '账号已被删除' };
    }

    // 待审批用户可以登录，但是不能进行数据操作(user.status === 'pending')

    // 验证密码
    const isValid = await this.userService.validatePassword(user, password);
    if (!isValid) {
      return { user: null, error: '用户名或密码错误' };
    }

    return { user };
  }


  /**
   * 检查是否允许导入数据
   * 条件：
   * 1. CAN_IMPORT_DATA 环境变量必须为 'true'
   * 2. 数据库中不能有数据（防止意外覆盖）
   */
  async canImportData(): Promise<boolean> {
    // 检查环境变量
    const canImport = this.configService.get<string>('CAN_IMPORT_DATA');
    if (canImport !== 'true') {
      return false;
    }

    // 检查数据库中是否已有数据
    try {
      const count = await this.functionRepository.count();
      if (count > 0) {
        console.log(`[canImportData] 数据库已有 ${count} 条数据，不允许导入`);
        return false;
      }
      return true;
    } catch (error) {
      // 如果数据库连接失败，也不允许导入
      console.error('[canImportData] 检查数据库数据失败:', error);
      return false;
    }
  }

  /**
   * 签发服务端可验证的短期登录令牌。
   *
   * 令牌只携带用户 ID 和时间信息；用户名、角色与状态始终由 AuthGuard
   * 从数据库重新读取，避免把客户端可修改的声明当作授权依据。
   */
  generateToken(user: UserEntity): string {
    if (!Number.isSafeInteger(user?.id) || user.id <= 0) {
      throw new Error('无法为无效用户签发认证令牌');
    }

    const issuedAt = Math.floor(Date.now() / 1000);
    const payload: PfdTokenPayload = {
      v: 1,
      sub: user.id,
      iat: issuedAt,
      exp: issuedAt + this.getPfdTokenTtlSeconds(),
    };
    const headerSegment = this.encodePfdTokenSegment(PFD_TOKEN_HEADER);
    const payloadSegment = this.encodePfdTokenSegment(payload);
    const unsignedToken = `${headerSegment}.${payloadSegment}`;
    const signature = this.signPfdToken(unsignedToken);

    return `${unsignedToken}.${signature}`;
  }

  /**
   * 校验令牌签名和服务端过期时间，只返回可信的用户标识。
   */
  parseToken(token: string): PfdTokenIdentity | null {
    if (
      typeof token !== 'string'
      || token.length === 0
      || token.length > PFD_MAX_TOKEN_LENGTH
    ) {
      return null;
    }

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      const [headerSegment, payloadSegment, providedSignature] = parts;
      if (!headerSegment || !payloadSegment || !providedSignature) {
        return null;
      }

      const unsignedToken = `${headerSegment}.${payloadSegment}`;
      const expectedSignature = this.signPfdToken(unsignedToken);
      const expectedBuffer = Buffer.from(expectedSignature, 'ascii');
      const providedBuffer = Buffer.from(providedSignature, 'ascii');
      if (
        expectedBuffer.length !== providedBuffer.length
        || !timingSafeEqual(expectedBuffer, providedBuffer)
      ) {
        return null;
      }

      const header = this.decodePfdTokenSegment(headerSegment);
      if (
        header?.alg !== PFD_TOKEN_HEADER.alg
        || header?.typ !== PFD_TOKEN_HEADER.typ
      ) {
        return null;
      }

      const payload = this.decodePfdTokenSegment(payloadSegment) as
        | Partial<PfdTokenPayload>
        | null;
      if (
        payload?.v !== 1
        || !Number.isSafeInteger(payload.sub)
        || (payload.sub ?? 0) <= 0
        || !Number.isSafeInteger(payload.iat)
        || !Number.isSafeInteger(payload.exp)
      ) {
        return null;
      }

      const now = Math.floor(Date.now() / 1000);
      const issuedAt = payload.iat as number;
      const expiresAt = payload.exp as number;
      if (
        issuedAt > now + 60
        || expiresAt <= now
        || expiresAt <= issuedAt
      ) {
        return null;
      }

      return {
        userId: payload.sub as number,
        issuedAt: issuedAt * 1000,
        expiresAt: expiresAt * 1000,
      };
    } catch {
      return null;
    }
  }

  private encodePfdTokenSegment(value: object): string {
    return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
  }

  private decodePfdTokenSegment(segment: string): Record<string, unknown> | null {
    const parsed = JSON.parse(
      Buffer.from(segment, 'base64url').toString('utf8'),
    );
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : null;
  }

  private signPfdToken(unsignedToken: string): string {
    return createHmac('sha256', this.getPfdTokenSecret())
      .update(unsignedToken)
      .digest('base64url');
  }

  private getPfdTokenSecret(): string {
    const configuredSecret = this.configService
      .get<string>('AUTH_TOKEN_SECRET')
      ?.trim();

    if (configuredSecret) {
      if (
        Buffer.byteLength(configuredSecret, 'utf8')
        < PFD_MIN_TOKEN_SECRET_BYTES
      ) {
        throw new Error('AUTH_TOKEN_SECRET 至少需要 32 字节');
      }
      return configuredSecret;
    }

    const environment = this.configService.get<string>(
      'NODE_ENV',
      process.env.NODE_ENV || 'development',
    );
    if (environment === 'production') {
      throw new Error('生产环境必须配置 AUTH_TOKEN_SECRET');
    }

    if (!this.pfdHasWarnedAboutEphemeralSecret) {
      console.warn(
        '[认证安全] 未配置 AUTH_TOKEN_SECRET，当前使用进程级临时密钥；服务重启后需重新登录',
      );
      this.pfdHasWarnedAboutEphemeralSecret = true;
    }
    return this.pfdEphemeralTokenSecret;
  }

  private getPfdTokenTtlSeconds(): number {
    const configuredHours = this.configService.get<string | number>(
      'AUTH_TOKEN_EXPIRES_IN_HOURS',
      24,
    );
    const hours = Number(configuredHours);
    if (
      !Number.isFinite(hours)
      || hours <= 0
      || hours > PFD_MAX_TOKEN_TTL_HOURS
    ) {
      throw new Error(
        `AUTH_TOKEN_EXPIRES_IN_HOURS 必须大于 0 且不超过 ${PFD_MAX_TOKEN_TTL_HOURS}`,
      );
    }
    return Math.max(1, Math.floor(hours * 60 * 60));
  }

  /**
   * 使用授权码换取飞书 access_token（带重试机制）
   * 飞书 OAuth 2.0 API 文档：https://open.feishu.cn/document/ukTMukTMukTM/ukzN4UjL5cDO14SO3gTN
   */
  async getFeishuAccessToken(code: string, retryCount: number = 0): Promise<{ access_token: string; token_type: string; expires_in: number }> {
    const appId = this.configService.get<string>('FEISHU_APP_ID');
    const appSecret = this.configService.get<string>('FEISHU_APP_SECRET');

    // 检查环境变量是否存在且不为空（包括去除空格后）
    const trimmedAppId = appId?.trim();
    const trimmedAppSecret = appSecret?.trim();

    if (!trimmedAppId || !trimmedAppSecret) {
      const missingVars: string[] = [];
      if (!trimmedAppId) missingVars.push('FEISHU_APP_ID');
      if (!trimmedAppSecret) missingVars.push('FEISHU_APP_SECRET');
      throw new Error(`飞书应用配置不完整，缺少环境变量: ${missingVars.join(', ')}。请在 backend/.env 文件中配置这些变量。`);
    }

    // 调试日志：检查环境变量是否正确加载（不输出敏感信息）
    console.log('[飞书登录] 环境变量检查:', {
      hasAppId: !!trimmedAppId,
      hasAppSecret: !!trimmedAppSecret,
      appIdLength: trimmedAppId.length,
      appSecretLength: trimmedAppSecret.length,
    });

    try {
      // 飞书 OAuth 2.0 获取 access_token 的 API
      // 根据飞书文档，需要在请求体中传递 app_id 和 app_secret
      const requestBody = {
        grant_type: 'authorization_code',
        code: code,
        app_id: trimmedAppId,
        app_secret: trimmedAppSecret,
      };
      
      console.log('[飞书登录] 请求参数:', {
        grant_type: requestBody.grant_type,
        code: code.substring(0, 10) + '...',
        hasAppId: !!requestBody.app_id,
        hasAppSecret: !!requestBody.app_secret,
        retryCount,
      });

      const response = await axios.post('https://open.feishu.cn/open-apis/authen/v1/access_token', requestBody, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 15000, // 设置15秒超时
      });

      // 飞书 API 返回格式：{ code: 0, msg: 'success', data: { ... } }
      if (response.data.code !== 0) {
        const errorMsg = response.data.msg || '未知错误';
        const errorCode = response.data.code;
        
        // 识别授权码过期的错误（飞书API通常返回 code: 40001 或包含 "invalid"、"expired" 等关键词）
        if (errorCode === 40001 || 
            errorMsg.toLowerCase().includes('invalid') || 
            errorMsg.toLowerCase().includes('expired') ||
            errorMsg.toLowerCase().includes('过期') ||
            errorMsg.toLowerCase().includes('无效') ||
            errorMsg.includes('code') && (errorMsg.includes('invalid') || errorMsg.includes('expired'))) {
          throw new Error(`授权码已过期或无效，请重新授权登录`);
        }
        
        throw new Error(`飞书获取 access_token 失败: ${errorMsg}`);
      }

      return {
        access_token: response.data.data.access_token,
        token_type: response.data.data.token_type || 'Bearer',
        expires_in: response.data.data.expires_in || 7200,
      };
    } catch (error: any) {
      // 详细的错误日志 - 记录所有可能的错误属性
      const errorInfo: any = {
        message: error.message,
        code: error.code,
        errno: error.errno,
        syscall: error.syscall,
        hostname: error.hostname,
        address: error.address,
        port: error.port,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
        retryCount,
        // 记录完整的错误对象（用于调试）
        errorType: error.constructor?.name,
        stack: error.stack?.split('\n').slice(0, 3).join('\n'), // 只记录前3行堆栈
      };
      console.error('[飞书登录] 获取 access_token 失败:', JSON.stringify(errorInfo, null, 2));

      // 判断是否为网络错误或超时错误，可以重试
      // 如果 error.response 不存在，说明请求没有到达服务器，可能是网络问题
      const hasNoResponse = !error.response;
      const isTimeout = error.code === 'ECONNABORTED' || 
                       error.code === 'ETIMEDOUT' ||
                       error.message?.toLowerCase().includes('timeout') ||
                       error.message === 'Error'; // 某些情况下超时错误只返回 'Error'
      
      const isNetworkError = hasNoResponse && (
        error.code === 'ECONNABORTED' || // 超时
        error.code === 'ENOTFOUND' || // DNS解析失败
        error.code === 'ECONNREFUSED' || // 连接被拒绝
        error.code === 'ETIMEDOUT' || // 连接超时
        error.code === 'EAI_AGAIN' || // DNS查询超时
        error.code === 'ENETUNREACH' || // 网络不可达
        error.message?.toLowerCase().includes('timeout') ||
        error.message?.toLowerCase().includes('network error') ||
        error.message?.toLowerCase().includes('econnrefused') ||
        error.message?.toLowerCase().includes('enotfound') ||
        (error.message === 'Error' && hasNoResponse) // 如果只有 'Error' 且没有响应，很可能是网络问题
      );

      // 如果是网络错误且未达到最大重试次数，进行重试
      const maxRetries = 2; // 最多重试2次
      if (isNetworkError && retryCount < maxRetries) {
        const delay = (retryCount + 1) * 1000; // 递增延迟：1秒、2秒
        console.log(`[飞书登录] 网络错误，${delay}ms 后重试 (${retryCount + 1}/${maxRetries})...`, {
          errorCode: error.code,
          errorMessage: error.message,
          hasResponse: !!error.response,
        });
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.getFeishuAccessToken(code, retryCount + 1);
      }

      // 处理有响应的错误（API返回的错误）
      if (error.response) {
        const errorData = error.response.data;
        const errorMsg = errorData?.msg || errorData?.message || error.response.statusText;
        const errorCode = errorData?.code;
        
        // 识别授权码过期的错误
        if (errorCode === 40001 || 
            (errorMsg && (
              errorMsg.toLowerCase().includes('invalid') || 
              errorMsg.toLowerCase().includes('expired') ||
              errorMsg.toLowerCase().includes('过期') ||
              errorMsg.toLowerCase().includes('无效') ||
              (errorMsg.includes('code') && (errorMsg.includes('invalid') || errorMsg.includes('expired')))
            ))) {
          throw new Error(`授权码已过期或无效，请重新授权登录`);
        }
        
        // 如果是缺少 app_id 或 app_secret 的错误，提供更详细的提示
        if (errorMsg && (errorMsg.includes('app id') || errorMsg.includes('app secret') || errorMsg.includes('app_id') || errorMsg.includes('app_secret'))) {
          throw new Error(`飞书获取 access_token 失败: ${errorMsg}。请检查 backend/.env 文件中的 FEISHU_APP_ID 和 FEISHU_APP_SECRET 是否正确配置。`);
        }
        
        throw new Error(`飞书获取 access_token 失败: ${errorMsg}`);
      }

      // 处理网络错误（无响应）
      if (isNetworkError) {
        const errorDetails = error.code || error.message || '未知错误';
        throw new Error(`飞书获取 access_token 失败: 网络连接异常，请检查网络连接或稍后重试。错误代码: ${errorDetails}`);
      }

      // 其他未知错误
      const errorDetails = error.code ? `${error.code}: ${error.message}` : error.message || '未知错误';
      throw new Error(`飞书获取 access_token 失败: ${errorDetails}`);
    }
  }

  /**
   * 使用 access_token 获取飞书用户信息（带重试机制）
   * 飞书 OAuth 2.0 API 文档：https://open.feishu.cn/document/ukTMukTMukTM/ukzN4UjL5cDO14SO3gTN
   */
  async getFeishuUserInfo(accessToken: string, retryCount: number = 0): Promise<{
    open_id: string;
    union_id?: string;
    user_id?: string;
    name?: string;
    avatar_url?: string;
    email?: string;
  }> {
    try {
      // 飞书 OAuth 2.0 获取用户信息的 API
      const response = await axios.get('https://open.feishu.cn/open-apis/authen/v1/user_info', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000, // 设置15秒超时
      });

      // 飞书 API 返回格式：{ code: 0, msg: 'success', data: { ... } }
      if (response.data.code !== 0) {
        throw new Error(`飞书获取用户信息失败: ${response.data.msg || '未知错误'}`);
      }

      const userInfo = response.data.data;
      return {
        open_id: userInfo.open_id,
        union_id: userInfo.union_id,
        user_id: userInfo.user_id,
        name: userInfo.name,
        avatar_url: userInfo.avatar_url,
        email: userInfo.email,
      };
    } catch (error: any) {
      // 详细的错误日志 - 记录所有可能的错误属性
      const errorInfo: any = {
        message: error.message,
        code: error.code,
        errno: error.errno,
        syscall: error.syscall,
        hostname: error.hostname,
        address: error.address,
        port: error.port,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
        retryCount,
        errorType: error.constructor?.name,
      };
      console.error('[飞书登录] 获取用户信息失败:', JSON.stringify(errorInfo, null, 2));

      // 判断是否为网络错误或超时错误，可以重试
      const hasNoResponse = !error.response;
      const isNetworkError = hasNoResponse && (
        error.code === 'ECONNABORTED' || // 超时
        error.code === 'ENOTFOUND' || // DNS解析失败
        error.code === 'ECONNREFUSED' || // 连接被拒绝
        error.code === 'ETIMEDOUT' || // 连接超时
        error.code === 'EAI_AGAIN' || // DNS查询超时
        error.code === 'ENETUNREACH' || // 网络不可达
        error.message?.toLowerCase().includes('timeout') ||
        error.message?.toLowerCase().includes('network error') ||
        error.message?.toLowerCase().includes('econnrefused') ||
        error.message?.toLowerCase().includes('enotfound') ||
        (error.message === 'Error' && hasNoResponse) // 如果只有 'Error' 且没有响应，很可能是网络问题
      );

      // 如果是网络错误且未达到最大重试次数，进行重试
      const maxRetries = 2; // 最多重试2次
      if (isNetworkError && retryCount < maxRetries) {
        const delay = (retryCount + 1) * 1000; // 递增延迟：1秒、2秒
        console.log(`[飞书登录] 获取用户信息网络错误，${delay}ms 后重试 (${retryCount + 1}/${maxRetries})...`, {
          errorCode: error.code,
          errorMessage: error.message,
          hasResponse: !!error.response,
        });
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.getFeishuUserInfo(accessToken, retryCount + 1);
      }

      if (error.response) {
        const errorData = error.response.data;
        const errorMsg = errorData?.msg || errorData?.message || error.response.statusText;
        throw new Error(`飞书获取用户信息失败: ${errorMsg}`);
      }

      // 处理网络错误（无响应）
      if (isNetworkError) {
        const errorDetails = error.code || error.message || '未知错误';
        throw new Error(`飞书获取用户信息失败: 网络连接异常，请检查网络连接或稍后重试。错误代码: ${errorDetails}`);
      }

      // 其他未知错误
      const errorDetails = error.code ? `${error.code}: ${error.message}` : error.message || '未知错误';
      throw new Error(`飞书获取用户信息失败: ${errorDetails}`);
    }
  }

  /**
   * 验证飞书登录并返回用户
   */
  async validateFeishuLogin(code: string): Promise<{ user: UserEntity | null; error?: string }> {
    try {
      // 1. 使用 code 换取 access_token
      const tokenInfo = await this.getFeishuAccessToken(code);

      // 2. 使用 access_token 获取用户信息
      const feishuUserInfo = await this.getFeishuUserInfo(tokenInfo.access_token);

      if (!feishuUserInfo.open_id) {
        return { user: null, error: '无法获取飞书用户信息' };
      }

      // 3. 检查数据库中是否存在该飞书用户
      let user = await this.userService.findByFeishuOpenId(feishuUserInfo.open_id);
      
      if (!user) {
        // 如果不存在，创建新用户
        const feishuUserId = feishuUserInfo.user_id || feishuUserInfo.open_id;
        const realName = feishuUserInfo.name || `飞书用户_${feishuUserInfo.open_id.substring(0, 8)}`;
        
        user = await this.userService.createFeishuUser(
          feishuUserId,
          feishuUserInfo.open_id,
          realName,
        );
      } else {
        // 如果存在，检查用户状态
        if (user.status === 'disabled') {
          return { user: null, error: '账号已被禁用' };
        }

        if (user.status === 'deleted') {
          return { user: null, error: '账号已被删除' };
        }

        // 如果状态为 pending，允许登录但会跳转到待审批页面
        // 这里不返回错误，让前端根据状态处理
      }

      return { user };
    } catch (error: any) {
      return { user: null, error: error.message || '飞书登录失败' };
    }
  }

  /**
   * 获取用户权限列表
   * 与 PermissionGuard 中的逻辑保持一致
   */
  getUserPermissions(user: UserEntity): string[] {
    // 如果 user.permissions 已经存在（如后续从权限组展开），优先使用
    const runtimePermissions = (user as any).permissions as string[] | undefined;
    if (Array.isArray(runtimePermissions) && runtimePermissions.length > 0) {
      return runtimePermissions;
    }

    const allCodes = ALL_PERMISSIONS.map((p) => p.code);

    // admin 拥有所有权限点
    if (user.role === 'admin') {
      return allCodes;
    }

    // editor：可编辑功能/计划/评估，但不能做高危操作（如 DB 初始化）
    if (user.role === 'editor') {
      return [
        // 功能数据
        PERMISSIONS.FUNCTION_VIEW.code,
        PERMISSIONS.FUNCTION_CREATE.code,
        PERMISSIONS.FUNCTION_UPDATE.code,
        PERMISSIONS.FUNCTION_DELETE.code,
        PERMISSIONS.FUNCTION_IMPORT.code,

        // 计划排期
        PERMISSIONS.PLAN_VIEW.code,
        PERMISSIONS.PLAN_SAVE.code,
        PERMISSIONS.PLAN_SAVE_CHANGES.code,

        // 配置（只读 + 修改）
        PERMISSIONS.CONFIG_VIEW.code,
        PERMISSIONS.CONFIG_UPDATE.code,

        // Excel 导入导出
        PERMISSIONS.EXCEL_IMPORT.code,
        PERMISSIONS.EXCEL_EXPORT.code,

        // 评估
        PERMISSIONS.EVALUATION_VIEW.code,
        PERMISSIONS.EVALUATION_STATS.code,
        PERMISSIONS.EVALUATION_CREATE.code,
        PERMISSIONS.EVALUATION_UPDATE.code,
        PERMISSIONS.EVALUATION_DELETE.code,

        // 用户：只能查看自己
        PERMISSIONS.USERS_ME.code,

        // 变更记录：允许业务编辑流程写入和查看
        PERMISSIONS.ACTIONS_VIEW.code,
        PERMISSIONS.ACTIONS_CREATE.code,

        // 数据库状态可见，但不可初始化
        PERMISSIONS.DATA_DB_STATUS.code,

        // 工时分析
        PERMISSIONS.WORK_HOURS_VIEW.code,
      ];
    }

    // viewer：只读权限
    if (user.role === 'viewer') {
      return [
        PERMISSIONS.FUNCTION_VIEW.code,
        PERMISSIONS.PLAN_VIEW.code,
        PERMISSIONS.CONFIG_VIEW.code,
        PERMISSIONS.EXCEL_EXPORT.code,
        PERMISSIONS.EVALUATION_VIEW.code,
        PERMISSIONS.EVALUATION_STATS.code,
        PERMISSIONS.USERS_ME.code,
        PERMISSIONS.ACTIONS_VIEW.code,
        PERMISSIONS.DATA_DB_STATUS.code,
        // 工时分析
        PERMISSIONS.WORK_HOURS_VIEW.code,
      ];
    }

    // pending 或其他未知角色：仅允许最小只读权限
    return [PERMISSIONS.USERS_ME.code];
  }
}
