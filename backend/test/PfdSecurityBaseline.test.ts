// SPDX-FileCopyrightText: 2024-2026 PhoenixWing contributors
// SPDX-License-Identifier: Apache-2.0

import 'reflect-metadata';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ActionController } from '../src/action/action.controller';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { PERMISSIONS_KEY } from '../src/auth/decorators/permissions.decorator';
import { AuthGuard } from '../src/auth/guards/auth.guard';
import { PermissionGuard } from '../src/auth/guards/permission.guard';
import { UserEntity } from '../src/database/entities/user.entity';
import { EvaluationController } from '../src/evaluation/evaluation.controller';
import { FunctionController } from '../src/function/function.controller';
import { PlanController } from '../src/plan/plan.controller';

const PFD_TEST_TOKEN_SECRET = 'pfd-test-token-secret-with-at-least-32-bytes';

function pfdCreateUser(overrides: Partial<UserEntity> = {}): UserEntity {
  return Object.assign(new UserEntity(), {
    id: 7,
    username: 'editor1',
    realName: '编辑用户1',
    role: 'editor',
    status: 'active',
    ...overrides,
  });
}

function pfdCreateAuthService(
  config: Record<string, string> = {},
): AuthService {
  return new AuthService(
    new ConfigService({
      AUTH_TOKEN_SECRET: PFD_TEST_TOKEN_SECRET,
      AUTH_TOKEN_EXPIRES_IN_HOURS: '24',
      NODE_ENV: 'test',
      ...config,
    }),
    {} as never,
    {} as never,
  );
}

function pfdCreateExecutionContext(authorization?: string): {
  context: any;
  request: { headers: { authorization?: string }; user?: UserEntity };
} {
  const request: {
    headers: { authorization?: string };
    user?: UserEntity;
  } = {
    headers: authorization ? { authorization } : {},
  };

  return {
    request,
    context: {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    },
  };
}

test('PfdToken：签名令牌可解析且只信任用户 ID', () => {
  const authService = pfdCreateAuthService();
  const token = authService.generateToken(pfdCreateUser());
  const parsed = authService.parseToken(token);

  assert.equal(token.split('.').length, 3);
  assert.equal(parsed?.userId, 7);
  assert.equal(typeof parsed?.issuedAt, 'number');
  assert.equal(typeof parsed?.expiresAt, 'number');
  assert.ok((parsed?.expiresAt ?? 0) > (parsed?.issuedAt ?? 0));
  assert.equal('username' in (parsed ?? {}), false);
  assert.equal('role' in (parsed ?? {}), false);
});

test('PfdToken：篡改载荷或沿用旧 Base64 令牌都会被拒绝', () => {
  const authService = pfdCreateAuthService();
  const token = authService.generateToken(pfdCreateUser());
  const [header, payload, signature] = token.split('.');
  const decodedPayload = JSON.parse(
    Buffer.from(payload, 'base64url').toString('utf8'),
  );
  const forgedPayload = Buffer.from(
    JSON.stringify({ ...decodedPayload, sub: 1 }),
  ).toString('base64url');
  const forgedToken = `${header}.${forgedPayload}.${signature}`;
  const legacyToken = Buffer.from(
    '0-x-1:attacker:admin:active',
  ).toString('base64');

  assert.equal(authService.parseToken(forgedToken), null);
  assert.equal(authService.parseToken(legacyToken), null);
});

test('PfdToken：不同签名密钥不能互相验证令牌', () => {
  const issuer = pfdCreateAuthService();
  const otherService = pfdCreateAuthService({
    AUTH_TOKEN_SECRET: 'another-pfd-test-secret-with-at-least-32-bytes',
  });
  const token = issuer.generateToken(pfdCreateUser());

  assert.equal(otherService.parseToken(token), null);
});

test(
  'PfdToken：过期令牌会被服务端拒绝',
  { concurrency: false },
  () => {
    const authService = pfdCreateAuthService({
      AUTH_TOKEN_EXPIRES_IN_HOURS: '1',
    });
    const originalNow = Date.now;

    try {
      Date.now = () => 1_700_000_000_000;
      const token = authService.generateToken(pfdCreateUser());
      Date.now = () => 1_700_000_000_000 + 2 * 60 * 60 * 1000;
      assert.equal(authService.parseToken(token), null);
    } finally {
      Date.now = originalNow;
    }
  },
);

test('PfdToken：生产环境缺少足够强的密钥时拒绝签发', () => {
  const missingSecretService = pfdCreateAuthService({
    AUTH_TOKEN_SECRET: '',
    NODE_ENV: 'production',
  });
  const shortSecretService = pfdCreateAuthService({
    AUTH_TOKEN_SECRET: 'too-short',
    NODE_ENV: 'production',
  });

  assert.throws(
    () => missingSecretService.onModuleInit(),
    /AUTH_TOKEN_SECRET/,
  );
  assert.throws(
    () => shortSecretService.generateToken(pfdCreateUser()),
    /32/,
  );
});

test('PfdAuthGuard：仅接受有效签名令牌并装载数据库用户', async () => {
  const authService = pfdCreateAuthService();
  const signedUser = pfdCreateUser({ role: 'editor' });
  const databaseUser = pfdCreateUser({ role: 'viewer' });
  const guard = new AuthGuard(
    authService,
    {
      findById: async (id: number) => (
        id === databaseUser.id ? databaseUser : null
      ),
    } as never,
  );
  const token = authService.generateToken(signedUser);
  const { context, request } = pfdCreateExecutionContext(`Bearer ${token}`);

  assert.equal(await guard.canActivate(context), true);
  assert.equal(request.user, databaseUser);
  assert.equal(request.user?.role, 'viewer');
});

test('PfdAuthGuard：伪造令牌、停用/删除/不存在用户均返回未认证', async () => {
  const authService = pfdCreateAuthService();
  const forgedToken = Buffer.from(
    '0-x-1:attacker:admin:active',
  ).toString('base64');
  const forgedGuard = new AuthGuard(
    authService,
    { findById: async () => pfdCreateUser({ id: 1, role: 'admin' }) } as never,
  );
  const forgedContext = pfdCreateExecutionContext(
    `Bearer ${forgedToken}`,
  ).context;

  await assert.rejects(
    () => forgedGuard.canActivate(forgedContext),
    UnauthorizedException,
  );

  const disabledUser = pfdCreateUser({ status: 'disabled' });
  const disabledToken = authService.generateToken(disabledUser);
  const disabledGuard = new AuthGuard(
    authService,
    { findById: async () => disabledUser } as never,
  );
  const disabledContext = pfdCreateExecutionContext(
    `Bearer ${disabledToken}`,
  ).context;

  await assert.rejects(
    () => disabledGuard.canActivate(disabledContext),
    UnauthorizedException,
  );

  const deletedUser = pfdCreateUser({ status: 'deleted' });
  const deletedToken = authService.generateToken(deletedUser);
  const deletedGuard = new AuthGuard(
    authService,
    { findById: async () => deletedUser } as never,
  );
  await assert.rejects(
    () => deletedGuard.canActivate(
      pfdCreateExecutionContext(`Bearer ${deletedToken}`).context,
    ),
    UnauthorizedException,
  );

  const missingUserToken = authService.generateToken(pfdCreateUser());
  const missingUserGuard = new AuthGuard(
    authService,
    { findById: async () => null } as never,
  );
  await assert.rejects(
    () => missingUserGuard.canActivate(
      pfdCreateExecutionContext(`Bearer ${missingUserToken}`).context,
    ),
    UnauthorizedException,
  );
});

test('PfdAuthVerify：无效令牌不再走旧令牌兼容成功分支', async () => {
  const authService = pfdCreateAuthService();
  const controller = new AuthController(
    authService,
    { findById: async () => null } as never,
  );
  const responseState: {
    status?: number;
    body?: any;
  } = {};
  const response = {
    status(status: number) {
      responseState.status = status;
      return this;
    },
    json(body: any) {
      responseState.body = body;
      return body;
    },
  };

  await controller.verify(
    { token: 'invalid-token' },
    response as never,
  );

  assert.equal(responseState.status, 401);
  assert.equal(responseState.body?.data?.valid, false);
});

test('PfdAction：路由默认认证，并按读写操作声明权限', () => {
  const guards = Reflect.getMetadata(GUARDS_METADATA, ActionController) ?? [];
  const createPermissions = Reflect.getMetadata(
    PERMISSIONS_KEY,
    ActionController.prototype.createAction,
  );
  const listPermissions = Reflect.getMetadata(
    PERMISSIONS_KEY,
    ActionController.prototype.getActions,
  );
  const detailPermissions = Reflect.getMetadata(
    PERMISSIONS_KEY,
    ActionController.prototype.getActionById,
  );

  assert.ok(guards.includes(AuthGuard));
  assert.ok(guards.includes(PermissionGuard));
  assert.deepEqual(createPermissions, ['actions.create']);
  assert.deepEqual(listPermissions, ['actions.view']);
  assert.deepEqual(detailPermissions, ['actions.view']);
});

test('PfdAction：客户端 author 不能覆盖认证用户', async () => {
  let loggedAction: any;
  const controller = new ActionController({
    logAction: async (params: any) => {
      loggedAction = params;
      return params;
    },
  } as never);
  const body = {
    module: 'function',
    targetId: 12,
    actionType: 'edit',
    changes: {},
    author: 'attacker',
    description: '测试',
  };

  await (controller.createAction as any)(body, pfdCreateUser());

  assert.equal(loggedAction.author, 'editor1');
  assert.equal(loggedAction.description, '测试');
});

test('PfdAction：viewer 可查看但不能创建 Action', () => {
  const guard = new PermissionGuard(new Reflector());
  const viewer = pfdCreateUser({ role: 'viewer' });
  const pfdCreateContext = (
    handler: (...args: any[]) => any,
    user: UserEntity = viewer,
  ) => ({
    getHandler: () => handler,
    getClass: () => ActionController,
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  });

  assert.throws(
    () => guard.canActivate(
      pfdCreateContext(ActionController.prototype.createAction) as never,
    ),
    ForbiddenException,
  );
  assert.equal(
    guard.canActivate(
      pfdCreateContext(ActionController.prototype.getActions) as never,
    ),
    true,
  );
  assert.equal(
    guard.canActivate(
      pfdCreateContext(
        ActionController.prototype.createAction,
        pfdCreateUser({ role: 'editor' }),
      ) as never,
    ),
    true,
  );
});

test('PfdActor：Function、Evaluation、Plan 写入统一使用认证用户', async () => {
  const captured: Record<string, any> = {};
  const user = pfdCreateUser();

  const functionController = new FunctionController(
    {
      deleteFunction: async (_id: number, author: string) => {
        captured.deleteAuthor = author;
      },
      deleteFunctions: async (_ids: number[], author: string) => {
        captured.batchDeleteAuthor = author;
      },
      createFunction: async (_data: any, author: string) => {
        captured.createAuthor = author;
        return { id: 1 };
      },
      updateFunction: async (_id: number, _data: any, author: string) => {
        captured.updateAuthor = author;
        return { id: 1 };
      },
    } as never,
    {} as never,
    {} as never,
    {} as never,
  );
  await (functionController.createFunction as any)(
    { data: { function: '测试功能' }, author: 'attacker' },
    user,
  );
  await (functionController.updateFunction as any)(
    { id: 1, data: { function: '更新功能' }, author: 'attacker' },
    user,
  );
  await (functionController.deleteFunction as any)(
    { id: 1, author: 'attacker' },
    user,
  );
  await (functionController.batchDeleteFunctions as any)(
    { ids: [1, 2], author: 'attacker' },
    user,
  );

  const evaluationController = new EvaluationController({
    createEvaluation: async (data: any) => {
      captured.evaluator = data.evaluator;
      return data;
    },
    updateEvaluation: async (_id: number, data: any) => {
      captured.evaluationUpdate = data;
      return data;
    },
  } as never);
  await (evaluationController.createEvaluation as any)(
    {
      functionId: 1,
      evaluator: 'attacker',
      reason: '测试',
    },
    user,
  );
  await (evaluationController.updateEvaluation as any)(
    1,
    { evaluator: 'attacker', reason: '更新' },
    user,
  );

  const planController = new PlanController({
    saveChangeLogs: async (_logs: any[], author: string) => {
      captured.planAuthor = author;
      return { count: 1 };
    },
  } as never);
  await (planController.saveChangeLogs as any)(
    {
      logs: [{ planId: 1 }],
      changeUser: 'attacker',
    },
    user,
  );

  assert.equal(captured.createAuthor, 'editor1');
  assert.equal(captured.updateAuthor, 'editor1');
  assert.equal(captured.deleteAuthor, 'editor1');
  assert.equal(captured.batchDeleteAuthor, 'editor1');
  assert.equal(captured.evaluator, 'editor1');
  assert.equal('evaluator' in captured.evaluationUpdate, false);
  assert.equal(captured.planAuthor, 'editor1');
});
